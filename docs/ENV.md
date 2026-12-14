# Production environment variables

Set these in the Vercel project. Only variables prefixed with `NEXT_PUBLIC_` are intended for the browser.

## Site and Supabase

- `NEXT_PUBLIC_SITE_URL` — Canonical site origin for metadata, links and auth redirects.
- `NEXT_PUBLIC_SUPABASE_URL` — Supabase project URL.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` — Public Supabase key for browser and session-scoped requests.
- `SUPABASE_SERVICE_ROLE_KEY` — Server-only Supabase key for privileged API and storage operations.
- `RATE_LIMIT_SALT` — Private salt for hashing IP addresses in rate-limit keys.
- `HEALTH_CHECK_SECRET` — Optional secret for detailed production Supabase health checks.
- `NEXT_PUBLIC_DEMO_DATA` — Enables sample data for local checks. Leave unset in production.

## Turnstile and email

- `NEXT_PUBLIC_TURNSTILE_SITE_KEY` — Public key for the Turnstile form widget.
- `TURNSTILE_SECRET_KEY` — Server key for verifying Turnstile challenges.
- `RESEND_API_KEY` — Resend key for sending transactional and admin email.
- `EMAIL_FROM` — Verified sender address for outgoing email.
- `RESEND_FROM` — Sender fallback when `EMAIL_FROM` is unset.
- `ADMIN_EMAILS` — Comma-separated admin email addresses used for access and notifications.

## Storage

- `STORAGE_BACKEND` — Selects Supabase Storage explicitly. Otherwise complete R2 settings take precedence.
- `R2_ACCOUNT_ID` — Cloudflare account that owns the upload buckets.
- `R2_ACCESS_KEY_ID` — Server-side R2 access key ID.
- `R2_SECRET_ACCESS_KEY` — Server-side R2 secret access key.
- `R2_PUBLIC_BUCKET` — R2 bucket for public WebP derivatives.
- `R2_PRIVATE_BUCKET` — Separate private R2 bucket for the files received by the upload route.
- `R2_PUBLIC_BASE_URL` — Public HTTPS origin that serves the derivatives and is allowed by Next Image.

Supabase Storage uses the Supabase settings above and the buckets created by the migrations.

## WhatsApp phone sign-in

- `ROLLR_WHATSAPP_NUMBER` — Business number users message to verify their phone.
- `WHATSAPP_VERIFY_TOKEN` — Secret token used to register the Meta webhook.
- `WHATSAPP_APP_SECRET` — Secret used to verify incoming Meta webhook signatures.
- `AUTH_PHONE_SECRET` — Dedicated secret used to sign phone authentication tokens.
