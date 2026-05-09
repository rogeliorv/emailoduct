# Emailoduct

**Email in. Structured JSON out. Delivered to your webhook.**

Emailoduct is a self-hostable SaaS that turns inbound email into structured data using Claude. Users get an inbound email address, configure one or more **skills** (prompts that say what to extract), and receive the structured output at a webhook of their choice.

This repository is the MVP. It runs on a single laptop with SQLite, no MX records required, and ships with a built-in inbound simulator so you can exercise the whole pipeline without setting up real email infrastructure.

![Landing](docs/screenshot-landing.png)

---

## What it does

1. You define a **skill** in the dashboard. A skill is a prompt (and an optional description). For example: "Extract invoice fields and return them as JSON."
2. You create a **webhook** (URL + auto-generated HMAC secret).
3. You create an **endpoint**: an inbound email address (`invoices@in.emailoduct.local` by default), bound to one or more skills and one webhook.
4. You forward an email to that address. (In MVP we provide a "Send test email" simulator instead of real MX records.)
5. Emailoduct runs every skill on the endpoint against the email body using Claude, persists each extraction, and POSTs the JSON to your webhook with an HMAC signature. Failures retry with exponential backoff.

### Architecture

```mermaid
flowchart LR
    Sender(["📧 Sender<br/>(any inbox)"]) -->|forwards email| MX["MX server /<br/>Cloudflare Email Worker"]
    MX -->|"POST /api/inbound<br/>Bearer INBOUND_SHARED_SECRET<br/>or Clerk session"| Inbound

    User(["👤 User"]) -->|browses| Web

    subgraph Web["Next.js dashboard (apps/web)"]
        direction TB
        Pages["Pages: skills, endpoints,<br/>webhooks, emails, test, simulate"]
        Proxy["/api/proxy/[...path]<br/>(attaches Clerk JWT)"]
        Pages --> Proxy
    end

    subgraph API["NestJS backend (apps/api)"]
        direction TB
        Inbound["POST /api/inbound"] --> Resolve["Resolve endpoint<br/>by `to` address"]
        Resolve --> StoreEmail["Persist Email<br/>(dedupe by Message-ID)"]
        StoreEmail --> Fanout["Fan out to skills<br/>(Promise.all)"]
        Fanout --> Claude["ClaudeService<br/>system: skill.prompt<br/>user: subject + body"]
        Claude --> StoreExt["Persist Extraction<br/>(JSON, tokens, cost, status)"]
        StoreExt --> Enqueue["DeliveriesService.enqueue"]
        Enqueue --> Attempt["Sign HMAC-SHA256<br/>POST to webhook"]
        Sweeper["Sweeper (10s)<br/>retries pending"] --> Attempt
        Attempt -->|success| Done[("✓")]
        Attempt -->|fail| Backoff["Schedule retry<br/>10s → 30s → 2m → ... 24h"]
        Backoff --> Sweeper
    end

    Proxy <-->|reads/writes| API
    Attempt -->|"X-Emailoduct-Signature<br/>X-Emailoduct-Delivery-Id<br/>X-Emailoduct-Event"| Customer(["🌐 Customer<br/>webhook URL"])

    DB[("SQLite (sqljs)<br/>or Postgres")]
    StoreEmail -.-> DB
    StoreExt -.-> DB
    Enqueue -.-> DB
    Sweeper -.-> DB
```

**The flow in one paragraph:** an email lands at `prefix@in.emailoduct.local`, the API resolves it to an Endpoint (which holds a list of Skills + an optional Webhook), persists the Email, runs every Skill in parallel through Claude, persists each Extraction, and queues one Delivery per Extraction. Deliveries POST a signed payload to the webhook. Failures retry with exponential backoff up to 8 attempts, then go to dead-letter with one-click replay in the UI.

---

## Quick start

```bash
git clone <this repo>
cd emailoduct
pnpm install
pnpm bootstrap   # copies .env files + seeds library skills
pnpm dev         # boots web on :7777 and api on :7778
```

Open http://localhost:7777. Sign in with Clerk if configured, otherwise the dashboard runs in single-user "demo" mode (auth bypass, intended for local dev only).

To enable real Claude extraction, set `ANTHROPIC_API_KEY` in `apps/api/.env`. Without a key the API runs in **stub mode** that returns deterministic placeholder JSON so the UI still works end-to-end.

```env
# apps/api/.env
ANTHROPIC_API_KEY=sk-ant-...
CLAUDE_MODEL=claude-sonnet-4-5
INBOUND_DOMAIN=in.emailoduct.local
# Optional: when set, the MX worker / external caller can hit /api/inbound
# with `Authorization: Bearer <INBOUND_SHARED_SECRET>` instead of a Clerk session.
INBOUND_SHARED_SECRET=
```

---

## Walkthrough

### 1. Overview

The dashboard summarises the resources in your workspace and shows recent emails.

![Overview](docs/screenshot-overview.png)

### 2. Skills

A skill is a prompt. Emailoduct ships with library skills (flight itinerary, hotel reservation, generic invoice, generic receipt, e-commerce order, calendar invite). You can also create your own custom skill: name + description + prompt.

The platform always prepends a system prompt that requires JSON output, so your prompt can be a focused field list ("extract A, B, C and return null for missing fields").

![Skills](docs/screenshot-skills.png)

### 3. Webhooks

A webhook is a URL plus an auto-generated HMAC-SHA256 signing secret. Emailoduct shows the secret once on creation. Every delivery POST includes:

```
X-Emailoduct-Signature: t=<unix_ts>,v1=<hex_hmac_sha256(secret, "${t}.${raw_body}")>
X-Emailoduct-Delivery-Id: del_...
X-Emailoduct-Event: extraction.delivered
```

For testing, https://webhook.site gives you a free temporary URL.

![Webhooks](docs/screenshot-webhooks.png)

Click any webhook to see its delivery log: status code per attempt, retry timing, dead-letter status, and one-click replay.

![Deliveries](docs/screenshot-deliveries.png)

### 4. Endpoints

An endpoint = `{inbound address, skills[], webhook}`. Pick a prefix, pick one or more skills, pick a webhook. The address is `${prefix}@${INBOUND_DOMAIN}`.

When an email arrives at this address, every skill on the endpoint runs in parallel against the email content. Each skill produces its own extraction and its own webhook delivery.

![Endpoints](docs/screenshot-endpoints.png)

### 5. Send test email

The MVP doesn't run real MX servers. Instead, the dashboard's simulator POSTs a JSON payload to `/api/inbound` that walks the same pipeline an MX worker would trigger. Pick an endpoint, paste an email, click send.

![Send test email](docs/screenshot-simulate.png)

### 6. Emails

Every email Emailoduct receives shows up here, alongside the extractions each skill produced for it. Click into one to see the body, the JSON outputs, and any errors. The "Reprocess" button re-runs the skills.

![Emails](docs/screenshot-emails.png)

### 7. Test extractor

Iterate on a prompt without sending email. Pick any skill, paste a sample subject/body, click Run. The same execution path runs (Claude API + JSON parsing) but nothing is persisted and no webhook fires.

![Test](docs/screenshot-test.png)

---

## How it works internally

### Data model (SQLite by default, Postgres-ready)

```
user                Demo user; or one record per Clerk subject when Clerk is configured.
skill               { name, description, prompt, isLibrary, version, userId? }
webhook             { name, url, secret, userId }
endpoint            { prefix, webhookId?, active, userId } + many-to-many skills
endpoint_skill      junction table
email               { endpointId, fromAddr, toAddr, subject, text, html, headers, attachments, messageId }
extraction          { emailId, skillId, status, output (jsonb), model, tokensIn, tokensOut, costCents, durationMs, error }
delivery            { extractionId, webhookId, attempt, status, statusCode, responseBody, sentAt, nextRetryAt }
```

### The inbound pipeline

````
POST /api/inbound (JSON: from, to, subject, text, html?, attachments[], messageId?)
    |
    v
Endpoint resolver       Looks up `to` against the unique (prefix) within INBOUND_DOMAIN.
    |
    v
Email persisted         Dedup by (endpointId, messageId) when present.
    |
    v
Skills fan out          Promise.all over endpoint.skills, calls ClaudeService.extract per skill.
    |
    v                   For each skill:
ClaudeService           Calls Anthropic Messages API with our system prefix + skill.prompt.
    |                   Strips ```json fences; tries JSON.parse; on parse failure tries to
    |                   match the first {...} or [...] in the response.
    |                   Stores tokens in/out, latency, estimated cost (cents).
    v
Extraction persisted    status: ok | parse_error | llm_error | pending
    |
    v
Webhook delivery        DeliveriesService.enqueue(extractionId, webhookId)
    - Tries once immediately
    - Persists Delivery row
    - On failure: schedules nextRetryAt with exponential backoff
    - Periodic sweeper (every 10s) picks up due retries
    - Stripe-style HMAC signature on every attempt
    - Hard-stop after 8 attempts -> status = dead_letter
    - Replay button on the dashboard re-attempts a delivery
````

### Authentication

The starter's Clerk auth guard is preserved. With no `CLERK_SECRET_KEY` set, the API runs in dev mode with the guard bypassed (it fails closed in production). The MVP UI is single-user; multi-tenancy is in the architecture but deferred for v1.

### LLM prompt shape

Every skill prompt is wrapped with this system prefix at runtime:

```
You are a structured-data extraction agent for the Emailoduct platform.

Your job is to read an email and apply the user's instructions below. You MUST return ONLY a single JSON object. No markdown code fences, no leading text, no commentary. Just the JSON.

If a field is not present in the email, use null. Never invent data.

User instructions:
<the skill's prompt>
```

The user message is built from `subject` + `from` + `text` (HTML is currently ignored in v1; PDF/image extraction is on the architecture roadmap as a premium add-on).

### Stub mode

If `ANTHROPIC_API_KEY` is not set, `ClaudeService` returns a deterministic placeholder JSON with a `_stub: true` flag. This lets you exercise the dashboard, webhook delivery, and retry flows without spending tokens. The "Test extractor" page makes the stub mode obvious.

---

## API surface

All routes are under `/api`. Auth is via Bearer token (Clerk session JWT) and proxied transparently from the Next.js frontend.

```
GET    /api/health                          Liveness + DB ping
GET    /api/skills                          Workspace + library
GET    /api/skills/library
GET    /api/skills/:id
POST   /api/skills                          Create custom
PATCH  /api/skills/:id                      Bumps version
DELETE /api/skills/:id

GET    /api/webhooks
POST   /api/webhooks                        Returns secret once
PATCH  /api/webhooks/:id
POST   /api/webhooks/:id/rotate-secret      Returns new secret
DELETE /api/webhooks/:id
GET    /api/webhooks/:id/deliveries

POST   /api/deliveries/:id/replay

GET    /api/endpoints
GET    /api/endpoints/:id
POST   /api/endpoints                       { prefix, skillIds[], webhookId? }
PATCH  /api/endpoints/:id
DELETE /api/endpoints/:id

GET    /api/emails                          Recent 100
GET    /api/emails/:id                      With extractions
POST   /api/emails/:id/reprocess

POST   /api/inbound                         The main entry point
                                            { from, to, subject, text, html?, attachments[], messageId? }
POST   /api/extract                         Sync test, no persistence
                                            { skillId, email: { subject, text, html? } }
```

OpenAPI/Swagger UI is mounted at http://localhost:7778/api/docs in development.

---

## Project structure

```
emailoduct/
  apps/
    api/                                NestJS 11 backend
      src/
        auth/                           Clerk auth guard (dev bypass)
        claude/                         ClaudeService (Anthropic SDK + JSON parsing)
        skills/                         CRUD + library
        webhooks/                       CRUD + rotate-secret
        endpoints/                      CRUD + address resolution
        inbox/                          POST /inbound, /emails, /extract, /reprocess
        deliveries/                     Webhook delivery + retry sweeper + replay
        entities/                       TypeORM entities
        migrations/                     Schema migration
        seed.ts                         Library skill seed
    web/                                Next.js 16 dashboard
      app/
        page.tsx                        Landing
        dashboard/
          layout.tsx                    Sidebar shell
          page.tsx                      Overview
          skills/                       Skills list + edit
          endpoints/                    Endpoints list + create
          webhooks/                     Webhooks list + deliveries
          emails/                       Emails list + detail
          test/                         Sync test extractor
          simulate/                     Inbound simulator
        api/proxy/[...path]/            Generic auth-attaching proxy to NestJS
      components/                       UI components
  packages/
    shared/                             Zod schemas + TS types shared front <-> back
    eslint-config/, typescript-config/  Tooling
  docs/                                 Screenshots
  scripts/
    setup.sh                            Bootstraps env + seeds
    screenshots.ts                      Playwright screenshot capture
```

---

## Available scripts

```bash
pnpm dev                  # Start web (:7777) and api (:7778) with Turbo
pnpm build                # Production build
pnpm bootstrap            # Copy env files + seed
pnpm seed                 # Re-seed library skills
pnpm lint                 # Lint everything
pnpm format               # Prettier across the repo
pnpm check-types          # TypeScript across all packages
pnpm screenshots          # Capture dashboard screenshots into docs/
pnpm --filter @repo/api test       # API tests (unit + e2e)
pnpm --filter web test             # Frontend tests (vitest + RTL)
```

---

## What's next (architecturally, not in this MVP)

The MVP keeps skills as a flat prompt for speed. The architecture (see `architecture-emailoduct.md` in the parent directory) extends this into:

- **Memory.** Persistent per-workspace memory so skills become an agent that remembers context across emails.
- **Tools.** The agent can reply, send new email, search memory, and call custom HTTP endpoints, with per-tool autonomy policies.
- **Conversation.** Users can chat with the agent over web, email reply, Slack, etc. Same runtime, multiple surfaces.
- **Skill packs.** Reusable bundles of `{prompt, tools, memory_schema, default_policies}`. Distribution via npm packages or the hosted marketplace.
- **BYOD email domains.** MX-based custom domains so customers can route `parse@acme.com` directly to Emailoduct.
- **Vision.** Claude vision for image / scanned-PDF text as a premium add-on.

The current data model and module boundaries leave room for all of that to land incrementally.

---

## License

MIT. Built on top of [`rogeliorv/fullstack-starter`](https://github.com/rogeliorv/fullstack-starter).
