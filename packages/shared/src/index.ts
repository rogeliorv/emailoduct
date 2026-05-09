import { z } from 'zod/v4';

// API envelope
export interface ApiResponse<T = unknown> {
  data: T;
  message: string;
  success: boolean;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T> {
  success: true;
  message: string;
  data: T[];
  meta: PaginationMeta;
}

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
export type PaginationDto = z.infer<typeof paginationSchema>;

// Skills
export const createSkillSchema = z.object({
  name: z.string().min(1).max(120),
  description: z.string().max(500).optional().default(''),
  prompt: z.string().min(20).max(20000),
});
export const updateSkillSchema = createSkillSchema.partial();
export type CreateSkillDto = z.infer<typeof createSkillSchema>;
export type UpdateSkillDto = z.infer<typeof updateSkillSchema>;

export interface SkillResponse {
  id: string;
  name: string;
  description: string;
  prompt: string;
  isLibrary: boolean;
  librarySlug: string | null;
  createdAt: string;
  updatedAt: string;
}

// Webhooks
export const createWebhookSchema = z.object({
  name: z.string().min(1).max(120),
  url: z.string().url(),
});
export const updateWebhookSchema = createWebhookSchema.partial();
export type CreateWebhookDto = z.infer<typeof createWebhookSchema>;
export type UpdateWebhookDto = z.infer<typeof updateWebhookSchema>;

export interface WebhookResponse {
  id: string;
  name: string;
  url: string;
  // Secret is only returned on create (showSecret=true) so the user can copy it once.
  secret?: string;
  createdAt: string;
}

// Endpoints
export const createEndpointSchema = z.object({
  prefix: z
    .string()
    .min(2)
    .max(40)
    .regex(/^[a-z0-9][a-z0-9-]*[a-z0-9]$/, 'lowercase alphanumeric and dashes'),
  skillIds: z.array(z.string().uuid()).min(1),
  webhookId: z.string().uuid().nullable().optional(),
});
export const updateEndpointSchema = z.object({
  skillIds: z.array(z.string().uuid()).min(1).optional(),
  webhookId: z.string().uuid().nullable().optional(),
  active: z.boolean().optional(),
});
export type CreateEndpointDto = z.infer<typeof createEndpointSchema>;
export type UpdateEndpointDto = z.infer<typeof updateEndpointSchema>;

export interface EndpointResponse {
  id: string;
  prefix: string;
  address: string;
  active: boolean;
  webhookId: string | null;
  skillIds: string[];
  createdAt: string;
}

// Emails / extractions
export interface AttachmentMeta {
  filename: string;
  contentType: string;
  size: number;
}

export interface EmailResponse {
  id: string;
  endpointId: string;
  fromAddr: string;
  toAddr: string;
  subject: string;
  text: string;
  html: string | null;
  attachments: AttachmentMeta[];
  receivedAt: string;
  extractions: ExtractionResponse[];
}

export interface ExtractionResponse {
  id: string;
  skillId: string;
  skillName: string;
  status: 'ok' | 'llm_error' | 'parse_error';
  output: unknown;
  model: string | null;
  tokensIn: number | null;
  tokensOut: number | null;
  costCents: number | null;
  error: string | null;
  durationMs: number | null;
  createdAt: string;
}

export interface DeliveryResponse {
  id: string;
  webhookId: string;
  webhookUrl: string;
  extractionId: string;
  attempt: number;
  status: 'pending' | 'success' | 'failed' | 'dead_letter';
  statusCode: number | null;
  responseBody: string | null;
  sentAt: string | null;
  nextRetryAt: string | null;
  createdAt: string;
}

// Inbound (used by simulator + future MX worker)
export const inboundEmailSchema = z.object({
  from: z.string().min(1).max(320),
  to: z.string().min(1).max(320),
  subject: z.string().max(998).default(''),
  text: z.string().max(500_000).default(''),
  html: z.string().max(2_000_000).optional().nullable(),
  attachments: z
    .array(
      z.object({
        filename: z.string().max(500),
        contentType: z.string().max(200),
        size: z.number().int().min(0),
      }),
    )
    .optional()
    .default([]),
  messageId: z.string().max(998).optional().nullable(),
});
export type InboundEmailDto = z.infer<typeof inboundEmailSchema>;

// Sync test
export const syncExtractSchema = z.object({
  skillId: z.string().uuid(),
  email: z.object({
    subject: z.string().max(998).default(''),
    text: z.string().max(500_000).default(''),
    html: z.string().max(2_000_000).optional().nullable(),
  }),
});
export type SyncExtractDto = z.infer<typeof syncExtractSchema>;

export interface SyncExtractResponse {
  status: 'ok' | 'llm_error' | 'parse_error';
  output: unknown;
  model: string | null;
  tokensIn: number | null;
  tokensOut: number | null;
  costCents: number | null;
  durationMs: number;
  error: string | null;
}
