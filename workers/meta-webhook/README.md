# Sujan Store — Meta Webhook Worker (`cf` + D1)

Receives **Facebook Page** and **Instagram** comments & DMs from Meta Webhooks, verifies `X-Hub-Signature-256`, stores them in Cloudflare **D1** (`sujanstore-social-inbox`), and serves them securely to the Sujan Store Admin **Social Inbox** tab (verified via Firebase Auth ID token RS256 JWKS).

No Firebase service-account key required.

## Live URL
- `https://sujanstore-meta-webhook.sujanstore.workers.dev`

## Secrets (`.secrets`, gitignored)
```env
META_VERIFY_TOKEN=<random-string>
META_APP_SECRET=<from-Meta-App-Settings-Basic>
FIREBASE_PROJECT_ID=swift-signal-d4cnq
ADMIN_EMAILS=sthapit.rojan@gmail.com,sujan.store.np@gmail.com,unisha.karanjit@gmail.com
```

## Deploy with `cf` CLI
```powershell
cd e:\AI\SujanStore\WebCatalog_SujanStore\workers\meta-webhook
cf deploy --secrets-file .secrets
```

## Meta Developer App Webhooks
1. **Callback URL:** `https://sujanstore-meta-webhook.sujanstore.workers.dev/`
2. **Verify Token:** `META_VERIFY_TOKEN` from `.secrets`
3. **Subscriptions:**
   - **Page:** `feed`, `messages`
   - **Instagram:** `comments`, `messages`
