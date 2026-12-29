# Sujan Store — Meta Webhook Worker (`cf`)

Receives **Facebook Page** and **Instagram** comments & DMs from Meta Webhooks, verifies `X-Hub-Signature-256`, and writes them to Firestore collection `/social_inbox/{messageId}` in project `swift-signal-d4cnq`.

## 1. Secrets required
Create a `.dev.vars` or `.secrets` file (never commit it!) with:

```env
META_VERIFY_TOKEN=<choose-any-random-string>
META_APP_SECRET=<from-Meta-App-Dashboard-Settings-Basic>
FIREBASE_PROJECT_ID=swift-signal-d4cnq
FIREBASE_DATABASE_ID=ai-studio-sujanstoregithub-6f0f6655-8ea3-4e5d-b66b-28b35a98ab24
FIREBASE_CLIENT_EMAIL=<service-account-email@swift-signal-d4cnq.iam.gserviceaccount.com>
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"
```

## 2. Deploy with `cf` CLI
```powershell
cd e:\AI\SujanStore\WebCatalog_SujanStore\workers\meta-webhook
cf auth login
cf deploy --secrets-file .secrets
```

## 3. Configure Meta Developer App Webhooks
1. **Callback URL:** `https://sujanstore-meta-webhook.<your-subdomain>.workers.dev/`
2. **Verify Token:** same `META_VERIFY_TOKEN` value
3. **Subscriptions:**
   - **Page:** `feed`, `messages`
   - **Instagram:** `comments`, `messages`

## 4. Deploy updated Firestore Rules
Deploy [firestore.rules](../../firestore.rules) to database `ai-studio-sujanstoregithub-6f0f6655-8ea3-4e5d-b66b-28b35a98ab24` in Firebase Console or via Firebase CLI.
