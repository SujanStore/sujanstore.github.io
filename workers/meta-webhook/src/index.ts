export interface Env {
  META_VERIFY_TOKEN: string;
  META_APP_SECRET: string;
  FIREBASE_PROJECT_ID: string;
  FIREBASE_DATABASE_ID: string;
  FIREBASE_CLIENT_EMAIL: string;
  FIREBASE_PRIVATE_KEY: string;
}

interface SocialInboxPayload {
  id: string;
  platform: 'facebook' | 'instagram';
  kind: 'comment' | 'dm';
  senderName: string;
  senderId: string;
  text: string;
  postId?: string;
  permalink?: string;
  createdAtIso: string;
}

function sanitizeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `msg_${Date.now()}`;
}

function base64UrlEncode(input: Uint8Array | string): string {
  const bytes = typeof input === 'string' ? new TextEncoder().encode(input) : input;
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function pemToArrayBuffer(pem: string): ArrayBuffer {
  const normalized = pem.replace(/\\n/g, '\n');
  const base64 = normalized
    .replace(/-----BEGIN PRIVATE KEY-----/, '')
    .replace(/-----END PRIVATE KEY-----/, '')
    .replace(/\s+/g, '');
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

async function verifyMetaSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecret: string
): Promise<boolean> {
  if (!signatureHeader || !signatureHeader.startsWith('sha256=')) return false;
  const expectedHex = signatureHeader.slice('sha256='.length).trim().toLowerCase();

  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(appSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sigBuffer = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(rawBody));
  const actualHex = Array.from(new Uint8Array(sigBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  if (actualHex.length !== expectedHex.length) return false;
  let diff = 0;
  for (let i = 0; i < actualHex.length; i++) {
    diff |= actualHex.charCodeAt(i) ^ expectedHex.charCodeAt(i);
  }
  return diff === 0;
}

let cachedToken: { token: string; exp: number } | null = null;

async function getGoogleAccessToken(env: Env): Promise<string> {
  const now = Math.floor(Date.now() / 1000);
  if (cachedToken && cachedToken.exp > now + 60) {
    return cachedToken.token;
  }

  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claim = base64UrlEncode(
    JSON.stringify({
      iss: env.FIREBASE_CLIENT_EMAIL,
      scope: 'https://www.googleapis.com/auth/datastore',
      aud: 'https://oauth2.googleapis.com/token',
      iat: now,
      exp: now + 3600,
    })
  );

  const signingInput = `${header}.${claim}`;
  const cryptoKey = await crypto.subtle.importKey(
    'pkcs8',
    pemToArrayBuffer(env.FIREBASE_PRIVATE_KEY),
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign(
    'RSASSA-PKCS1-v1_5',
    cryptoKey,
    new TextEncoder().encode(signingInput)
  );
  const assertion = `${signingInput}.${base64UrlEncode(new Uint8Array(sig))}`;

  const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
      assertion,
    }),
  });

  if (!tokenRes.ok) {
    throw new Error(`Google OAuth failed (${tokenRes.status}): ${await tokenRes.text()}`);
  }
  const tokenJson = (await tokenRes.json()) as { access_token: string; expires_in: number };
  cachedToken = { token: tokenJson.access_token, exp: now + (tokenJson.expires_in || 3600) };
  return cachedToken.token;
}

async function saveToFirestore(env: Env, item: SocialInboxPayload): Promise<void> {
  const accessToken = await getGoogleAccessToken(env);
  const docId = sanitizeDocId(item.id);
  const url =
    `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(env.FIREBASE_PROJECT_ID)}` +
    `/databases/${encodeURIComponent(env.FIREBASE_DATABASE_ID)}` +
    `/documents/social_inbox/${encodeURIComponent(docId)}`;

  const fields: Record<string, unknown> = {
    platform: { stringValue: item.platform },
    kind: { stringValue: item.kind },
    senderName: { stringValue: item.senderName.slice(0, 120) },
    senderId: { stringValue: item.senderId.slice(0, 128) },
    text: { stringValue: item.text.slice(0, 2000) },
    status: { stringValue: 'unread' },
    createdAt: { timestampValue: item.createdAtIso },
    updatedAt: { timestampValue: new Date().toISOString() },
  };
  if (item.postId) fields.postId = { stringValue: item.postId.slice(0, 128) };
  if (item.permalink) fields.permalink = { stringValue: item.permalink.slice(0, 500) };

  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ fields }),
  });

  if (!res.ok) {
    throw new Error(`Firestore write failed (${res.status}): ${await res.text()}`);
  }
}

function extractEvents(body: Record<string, unknown>): SocialInboxPayload[] {
  const results: SocialInboxPayload[] = [];
  const obj = body.object;
  const entries = Array.isArray(body.entry) ? body.entry : [];

  for (const rawEntry of entries) {
    const entry = rawEntry as Record<string, unknown>;

    // 1. DMs (Facebook Messenger & Instagram Direct)
    const messagingList = Array.isArray(entry.messaging) ? entry.messaging : [];
    for (const rawEvent of messagingList) {
      const ev = rawEvent as Record<string, unknown>;
      const message = ev.message as Record<string, unknown> | undefined;
      if (!message || message.is_echo) continue;

      const sender = (ev.sender as Record<string, unknown> | undefined) ?? {};
      const senderId = String(sender.id ?? '');
      const text = typeof message.text === 'string' ? message.text : '[Attachment]';
      const mid = typeof message.mid === 'string' ? message.mid : `${Date.now()}_${senderId}`;
      const tsMs = typeof ev.timestamp === 'number' ? ev.timestamp : Date.now();
      const platform: 'facebook' | 'instagram' = obj === 'instagram' ? 'instagram' : 'facebook';

      results.push({
        id: `${platform}_dm_${mid}`,
        platform,
        kind: 'dm',
        senderName: platform === 'instagram' ? `IG User ${senderId.slice(-4)}` : `FB User ${senderId.slice(-4)}`,
        senderId,
        text,
        createdAtIso: new Date(tsMs).toISOString(),
      });
    }

    // 2. Comments (Facebook Page feed & Instagram comments)
    const changes = Array.isArray(entry.changes) ? entry.changes : [];
    for (const rawChange of changes) {
      const change = rawChange as Record<string, unknown>;
      const field = change.field;
      const value = (change.value as Record<string, unknown> | undefined) ?? {};

      // Facebook Page comment
      if (obj === 'page' && field === 'feed' && value.item === 'comment' && value.verb === 'add') {
        const from = (value.from as Record<string, unknown> | undefined) ?? {};
        const commentId = String(value.comment_id ?? `${Date.now()}`);
        const postId = typeof value.post_id === 'string' ? value.post_id : undefined;
        const tsSec = typeof value.created_time === 'number' ? value.created_time : Math.floor(Date.now() / 1000);

        results.push({
          id: `facebook_comment_${commentId}`,
          platform: 'facebook',
          kind: 'comment',
          senderName: typeof from.name === 'string' && from.name ? from.name : 'Facebook User',
          senderId: String(from.id ?? ''),
          text: typeof value.message === 'string' ? value.message : '',
          postId,
          permalink: postId ? `https://www.facebook.com/${postId}` : undefined,
          createdAtIso: new Date(tsSec * 1000).toISOString(),
        });
      }

      // Instagram comment
      if (obj === 'instagram' && field === 'comments') {
        const from = (value.from as Record<string, unknown> | undefined) ?? {};
        const media = (value.media as Record<string, unknown> | undefined) ?? {};
        const commentId = String(value.id ?? `${Date.now()}`);

        results.push({
          id: `instagram_comment_${commentId}`,
          platform: 'instagram',
          kind: 'comment',
          senderName: typeof from.username === 'string' && from.username ? `@${from.username}` : 'Instagram User',
          senderId: String(from.id ?? ''),
          text: typeof value.text === 'string' ? value.text : '',
          postId: typeof media.id === 'string' ? media.id : undefined,
          createdAtIso: new Date().toISOString(),
        });
      }
    }
  }

  return results;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // Health check
    if (request.method === 'GET' && url.pathname === '/health') {
      return Response.json({ ok: true, service: 'sujanstore-meta-webhook' });
    }

    // Meta Webhook Verification (GET)
    if (request.method === 'GET') {
      const mode = url.searchParams.get('hub.mode');
      const token = url.searchParams.get('hub.verify_token');
      const challenge = url.searchParams.get('hub.challenge');

      if (mode === 'subscribe' && token && token === env.META_VERIFY_TOKEN) {
        return new Response(challenge ?? '', { status: 200 });
      }
      return new Response('Forbidden', { status: 403 });
    }

    // Meta Webhook Events (POST)
    if (request.method === 'POST') {
      const rawBody = await request.text();
      const signature = request.headers.get('X-Hub-Signature-256');
      const valid = await verifyMetaSignature(rawBody, signature, env.META_APP_SECRET);

      if (!valid) {
        return new Response('Invalid signature', { status: 401 });
      }

      const payload = JSON.parse(rawBody) as Record<string, unknown>;
      const events = extractEvents(payload);

      await Promise.all(events.map((ev) => saveToFirestore(env, ev)));
      return Response.json({ ok: true, saved: events.length });
    }

    return new Response('Method Not Allowed', { status: 405 });
  },
};
