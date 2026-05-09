import Anthropic from '@anthropic-ai/sdk';
import { Injectable, Logger } from '@nestjs/common';

import env from '../env';

export interface ExtractInput {
  prompt: string;
  email: {
    subject: string;
    text: string;
    html?: string | null;
    fromAddr?: string;
  };
}

export interface ExtractResult {
  status: 'ok' | 'llm_error' | 'parse_error';
  output: unknown;
  rawText: string | null;
  model: string;
  tokensIn: number | null;
  tokensOut: number | null;
  costCents: number | null;
  durationMs: number;
  error: string | null;
}

const SYSTEM_PROMPT_PREFIX = `You are a structured-data extraction agent for the Emailoduct platform.

Your job is to read an email and apply the user's instructions below. You MUST return ONLY a single JSON object. No markdown code fences, no leading text, no commentary. Just the JSON.

If a field is not present in the email, use null. Never invent data.

User instructions:
`;

@Injectable()
export class ClaudeService {
  private readonly logger = new Logger(ClaudeService.name);
  private client: Anthropic | null = null;

  private getClient(): Anthropic | null {
    if (!env.ANTHROPIC_API_KEY) return null;
    if (!this.client) {
      this.client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
    }
    return this.client;
  }

  /**
   * Run a skill's prompt against an email. Returns parsed JSON when possible
   * and flags parse failures so the dashboard can surface them.
   *
   * In dev with no ANTHROPIC_API_KEY set, returns a deterministic stub so the
   * UI can be exercised end-to-end without spending tokens.
   */
  async extract(input: ExtractInput): Promise<ExtractResult> {
    const t0 = Date.now();
    const client = this.getClient();
    const model = env.CLAUDE_MODEL;

    if (!client) {
      this.logger.warn(
        'ANTHROPIC_API_KEY not set - returning stubbed extraction',
      );
      const stub = {
        _stub: true,
        _note:
          'No ANTHROPIC_API_KEY configured. Set one in apps/api/.env to enable real extraction.',
        subject: input.email.subject,
        from: input.email.fromAddr ?? null,
        text_preview: input.email.text.slice(0, 200),
      };
      return {
        status: 'ok',
        output: stub,
        rawText: JSON.stringify(stub),
        model: 'stub',
        tokensIn: 0,
        tokensOut: 0,
        costCents: 0,
        durationMs: Date.now() - t0,
        error: null,
      };
    }

    const userMessage = this.buildUserMessage(input);
    const systemPrompt = SYSTEM_PROMPT_PREFIX + input.prompt;

    try {
      const result = await client.messages.create({
        model,
        max_tokens: 2000,
        system: systemPrompt,
        messages: [{ role: 'user', content: userMessage }],
      });

      const rawText = result.content
        .filter((b): b is Anthropic.TextBlock => b.type === 'text')
        .map((b) => b.text)
        .join('');

      const tokensIn = result.usage.input_tokens;
      const tokensOut = result.usage.output_tokens;
      const costCents = this.estimateCostCents(model, tokensIn, tokensOut);

      const parsed = this.tryParseJson(rawText);
      if (parsed.ok) {
        return {
          status: 'ok',
          output: parsed.value,
          rawText,
          model,
          tokensIn,
          tokensOut,
          costCents,
          durationMs: Date.now() - t0,
          error: null,
        };
      }

      return {
        status: 'parse_error',
        output: { _raw: rawText },
        rawText,
        model,
        tokensIn,
        tokensOut,
        costCents,
        durationMs: Date.now() - t0,
        error: `Model returned non-JSON output: ${parsed.error}`,
      };
    } catch (e) {
      const message = e instanceof Error ? e.message : String(e);
      this.logger.error(`Claude API error: ${message}`);
      return {
        status: 'llm_error',
        output: null,
        rawText: null,
        model,
        tokensIn: null,
        tokensOut: null,
        costCents: null,
        durationMs: Date.now() - t0,
        error: message,
      };
    }
  }

  private buildUserMessage(input: ExtractInput): string {
    const parts = [
      input.email.fromAddr ? `From: ${input.email.fromAddr}` : null,
      `Subject: ${input.email.subject || '(no subject)'}`,
      '',
      'Body:',
      input.email.text || '(empty body)',
    ].filter((p): p is string => p !== null);
    return parts.join('\n');
  }

  private tryParseJson(
    text: string,
  ): { ok: true; value: unknown } | { ok: false; error: string } {
    const trimmed = text.trim();

    // Strip markdown code fences if the model added them despite instructions.
    const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
    const candidate = fenced ? fenced[1] : trimmed;

    try {
      return { ok: true, value: JSON.parse(candidate) };
    } catch (e) {
      // Try to extract the first JSON object/array from the text as a fallback.
      const match = candidate.match(/[{[][\s\S]*[}\]]/);
      if (match) {
        try {
          return { ok: true, value: JSON.parse(match[0]) };
        } catch {
          // fall through
        }
      }
      const msg = e instanceof Error ? e.message : String(e);
      return { ok: false, error: msg };
    }
  }

  // Pricing as of late 2025 for Claude Sonnet 4.x: $3/MTok input, $15/MTok output.
  // Stored in 1/100 of a cent (basis points of a cent) but rounded up to whole cents
  // so users see at least 1c on any real call.
  private estimateCostCents(
    model: string,
    tokensIn: number,
    tokensOut: number,
  ): number {
    const isSonnet = model.includes('sonnet');
    const isHaiku = model.includes('haiku');
    const inPerMil = isHaiku ? 0.8 : isSonnet ? 3 : 3;
    const outPerMil = isHaiku ? 4 : isSonnet ? 15 : 15;
    const dollars =
      (tokensIn / 1_000_000) * inPerMil + (tokensOut / 1_000_000) * outPerMil;
    return Math.max(1, Math.ceil(dollars * 100));
  }
}
