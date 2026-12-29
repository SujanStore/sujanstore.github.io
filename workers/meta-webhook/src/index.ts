interface D1Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
}

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run(): Promise<D1Result>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

export interface Env {
  DB: D1Database;
  META_VERIFY_TOKEN: string;
  META_APP_SECRET: string;
  FIREBASE_PROJECT_ID?: string;
  ADMIN_EMAILS?: string;
}

interface SocialInboxRow {
  id: string;
  platform: 'facebook' | 'instagram';
  kind: 'comment' | 'dm';
  sender_name: string;
  sender_id: string;
  text: string;
  post_id: string | null;
  permalink: string | null;
  status: 'unread' | 'replied' | 'archived';
  created_at_ms: number;
  updated_at_ms: number;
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
  createdAtMs: number;
}

const DEFAULT_PROJECT_ID = 'swift-signal-d4cnq';
const DEFAULT_ADMIN_EMAILS = [
  'sthapit.rojan@gmail.com',
  'sujan.store.np@gmail.com',
  'unisha.karanjit@gmail.com',
];

const ALLOWED_ORIGINS = new Set([
  'https://sujanstore.com.np',
  'https://www.sujanstore.com.np',
  'https://sujanstore.github.io',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:3000',
]);

function corsHeaders(request: Request): Record<string, string> {
  const origin = request.headers.get('Origin') ?? '';
  const allowOrigin = ALLOWED_ORIGINS.has(origin) ? origin : 'https://sujanstore.com.np';
  return {
    'Access-Control-Allow-Origin': allowOrigin,
    'Access-Control-Allow-Methods': 'GET, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Authorization, Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function jsonResponse(request: Request, data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...corsHeaders(request),
    },
  });
}

function sanitizeDocId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `msg_${Date.now()}`;
}

function base64UrlToUint8Array(b64url: string): Uint8Array {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(b64url.length / 4) * 4, '=');
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function decodeJwtPart<T>(part: string): T {
  const json = new TextDecoder().decode(base64UrlToUint8Array(part));
  return JSON.parse(json) as T;
}

let cachedJwks: { keys: JsonWebKey[]; exp: number } | null = null;

async function getFirebaseJwks(): Promise<(JsonWebKey & { kid?: string })[]> {
  const now = Math.floor(Date.now() / 1000);
  if (cachedJwks && cachedJwks.exp > now) {
    return cachedJwks.keys as (JsonWebKey & { kid?: string })[];
  }
  const res = await fetch(
    'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com'
  );
  if (!res.ok) throw new Error(`Failed to fetch Firebase JWKS (${res.status})`);
  const data = (await res.json()) as { keys: (JsonWebKey & { kid?: string })[] };
  cachedJwks = { keys: data.keys, exp: now + 3600 };
  return data.keys;
}

async function verifyAdminAuth(
  request: Request,
  env: Env
): Promise<{ ok: true; email: string } | { ok: false; status: number; error: string }> {
  const authHeader = request.headers.get('Authorization') ?? '';
  if (!authHeader.startsWith('Bearer ')) {
    return { ok: false, status: 401, error: 'Missing Authorization Bearer token' };
  }
  const token = authHeader.slice('Bearer '.length).trim();
  const parts = token.split('.');
  if (parts.length !== 3) {
    return { ok: false, status: 401, error: 'Malformed JWT' };
  }

  let header: { alg?: string; kid?: string };
  let payload: {
    aud?: string;
    iss?: string;
    exp?: number;
    iat?: number;
    sub?: string;
    email?: string;
    email_verified?: boolean;
  };
  try {
    header = decodeJwtPart(parts[0]);
    payload = decodeJwtPart(parts[1]);
  } catch {
    return { ok: false, status: 401, error: 'Invalid JWT encoding' };
  }

  const projectId = env.FIREBASE_PROJECT_ID || DEFAULT_PROJECT_ID;
  const now = Math.floor(Date.now() / 1000);

  if (header.alg !== 'RS256' || !header.kid) {
    return { ok: false, status: 401, error: 'Invalid JWT header' };
  }
  if (payload.aud !== projectId || payload.iss !== `https://securetoken.google.com/${projectId}`) {
    return { ok: false, status: 401, error: 'Invalid token audience or issuer' };
  }
  if (!payload.exp || payload.exp < now || !payload.sub) {
    return { ok: false, status: 401, error: 'Token expired' };
  }

  const keys = await getFirebaseJwks();
  const jwk = keys.find((k) => k.kid === header.kid);
  if (!jwk) {
    return { ok: false, status: 401, error: 'Unknown signing key' };
  }

  const cryptoKey = await crypto.subtle.importKey(
    'jwk',
    jwk,
    { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' },
    false,
    ['verify']
  );
  const sigBytes = base64UrlToUint8Array(parts[2]);
  const dataBytes = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const valid = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', cryptoKey, sigBytes, dataBytes);
  if (!valid) {
    return { ok: false, status: 401, error: 'Invalid token signature' };
  }

  const email = (payload.email ?? '').toLowerCase().trim();
  const allowedAdmins = (env.ADMIN_EMAILS ?? DEFAULT_ADMIN_EMAILS.join(','))
    .split(',')
    .map((e) => e.toLowerCase().trim())
    .filter(Boolean);

  if (!payload.email_verified || !email || !allowedAdmins.includes(email)) {
    return { ok: false, status: 403, error: 'Admin access required' };
  }

  return { ok: true, email };
}

async function verifyMetaSignature(
  rawBody: string,
  signatureHeader: string | null,
  appSecret: string
): Promise<boolean> {
  if (!appSecret || !signatureHeader || !signatureHeader.startsWith('sha256=')) return false;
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

async function saveToD1(env: Env, item: SocialInboxPayload): Promise<void> {
  const id = sanitizeDocId(item.id);
  const now = Date.now();
  await env.DB.prepare(
    `INSERT INTO social_inbox
       (id, platform, kind, sender_name, sender_id, text, post_id, permalink, status, created_at_ms, updated_at_ms)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'unread', ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       text = excluded.text,
       updated_at_ms = excluded.updated_at_ms`
  )
    .bind(
      id,
      item.platform,
      item.kind,
      item.senderName.slice(0, 120),
      item.senderId.slice(0, 128),
      item.text.slice(0, 2000),
      item.postId ? item.postId.slice(0, 128) : null,
      item.permalink ? item.permalink.slice(0, 500) : null,
      item.createdAtMs,
      now
    )
    .run();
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
        senderName:
          platform === 'instagram'
            ? `IG User ${senderId.slice(-4)}`
            : `FB User ${senderId.slice(-4)}`,
        senderId,
        text,
        createdAtMs: tsMs,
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
        const tsSec =
          typeof value.created_time === 'number' ? value.created_time : Math.floor(Date.now() / 1000);

        results.push({
          id: `facebook_comment_${commentId}`,
          platform: 'facebook',
          kind: 'comment',
          senderName: typeof from.name === 'string' && from.name ? from.name : 'Facebook User',
          senderId: String(from.id ?? ''),
          text: typeof value.message === 'string' ? value.message : '',
          postId,
          permalink: postId ? `https://www.facebook.com/${postId}` : undefined,
          createdAtMs: tsSec * 1000,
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
          senderName:
            typeof from.username === 'string' && from.username
              ? `@${from.username}`
              : 'Instagram User',
          senderId: String(from.id ?? ''),
          text: typeof value.text === 'string' ? value.text : '',
          postId: typeof media.id === 'string' ? media.id : undefined,
          createdAtMs: Date.now(),
        });
      }
    }
  }

  return results;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);

    // CORS preflight
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    // Health check
    if (request.method === 'GET' && url.pathname === '/health') {
      return jsonResponse(request, { ok: true, service: 'sujanstore-meta-webhook', storage: 'd1' });
    }

    // Admin Inbox API (/inbox and /inbox/:id)
    if (url.pathname === '/inbox' || url.pathname.startsWith('/inbox/')) {
      const auth = await verifyAdminAuth(request, env);
      if (!auth.ok) {
        return jsonResponse(request, { ok: false, error: auth.error }, auth.status);
      }

      if (request.method === 'GET' && url.pathname === '/inbox') {
        const res = await env.DB.prepare(
          `SELECT id, platform, kind, sender_name, sender_id, text, post_id, permalink, status, created_at_ms, updated_at_ms
           FROM social_inbox
           ORDER BY created_at_ms DESC
           LIMIT 200`
        ).all<SocialInboxRow>();

        const items = (res.results ?? []).map((r) => ({
          id: r.id,
          platform: r.platform,
          kind: r.kind,
          senderName: r.sender_name,
          senderId: r.sender_id,
          text: r.text,
          postId: r.post_id ?? undefined,
          permalink: r.permalink ?? undefined,
          status: r.status,
          createdAtMs: r.created_at_ms,
          updatedAtMs: r.updated_at_ms,
        }));
        return jsonResponse(request, { ok: true, items });
      }

      const id = decodeURIComponent(url.pathname.slice('/inbox/'.length)).trim();
      if (!id) {
        return jsonResponse(request, { ok: false, error: 'Missing message id' }, 400);
      }

      if (request.method === 'PATCH') {
        const body = (await request.json().catch(() => ({}))) as { status?: string };
        if (body.status !== 'unread' && body.status !== 'replied' && body.status !== 'archived') {
          return jsonResponse(request, { ok: false, error: 'Invalid status' }, 400);
        }
        await env.DB.prepare(
          `UPDATE social_inbox SET status = ?, updated_at_ms = ? WHERE id = ?`
        )
          .bind(body.status, Date.now(), id)
          .run();
        return jsonResponse(request, { ok: true, id, status: body.status });
      }

      if (request.method === 'DELETE') {
        await env.DB.prepare(`DELETE FROM social_inbox WHERE id = ?`).bind(id).run();
        return jsonResponse(request, { ok: true, id });
      }

      return jsonResponse(request, { ok: false, error: 'Method Not Allowed' }, 405);
    }

    // Meta Webhook Verification (GET /)
    if (request.method === 'GET') {
      const mode = url.searchParams.get('hub.mode');
      const token = url.searchParams.get('hub.verify_token');
      const challenge = url.searchParams.get('hub.challenge');

      if (mode === 'subscribe' && token && env.META_VERIFY_TOKEN && token === env.META_VERIFY_TOKEN) {
        return new Response(challenge ?? '', { status: 200 });
      }
      return new Response('Forbidden', { status: 403 });
    }

    // Meta Webhook Events (POST /)
    if (request.method === 'POST') {
      const rawBody = await request.text();
      const signature = request.headers.get('X-Hub-Signature-256');
      const valid = await verifyMetaSignature(rawBody, signature, env.META_APP_SECRET);

      if (!valid) {
        return new Response('Invalid signature', { status: 401 });
      }

      const payload = JSON.parse(rawBody) as Record<string, unknown>;
      const events = extractEvents(payload);

      await Promise.all(events.map((ev) => saveToD1(env, ev)));
      return Response.json({ ok: true, saved: events.length });
    }

    return new Response('Method Not Allowed', { status: 405 });
  },
};
