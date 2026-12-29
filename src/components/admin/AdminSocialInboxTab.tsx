import {
  Archive,
  CheckCircle2,
  ExternalLink,
  MailOpen,
  MessageCircle,
  MessageSquare,
  RefreshCw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { auth } from '../../lib/firebase';
import type { Language } from '../../lib/i18n';
import type {
  SocialInboxItem,
  SocialInboxKind,
  SocialInboxPlatform,
  SocialInboxStatus,
} from '../../types';

const SOCIAL_INBOX_API_BASE = 'https://sujanstore-meta-webhook.sujanstore.workers.dev';

interface AdminSocialInboxTabProps {
  locale: Language;
}

function FacebookIcon({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.99 3.66 9.12 8.44 9.88v-6.99H7.9v-2.89h2.54V9.8c0-2.51 1.49-3.89 3.78-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.87h2.78l-.44 2.89h-2.34v6.99C18.34 21.12 22 16.99 22 12z" />
    </svg>
  );
}

function InstagramIcon({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
    </svg>
  );
}

function formatTime(ms: number): string {
  try {
    return new Intl.DateTimeFormat('en-NP', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(ms));
  } catch {
    return '';
  }
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) throw new Error('Please sign in as an admin to view Social Inbox.');
  const token = await user.getIdToken();
  return {
    Authorization: `Bearer ${token}`,
    'Content-Type': 'application/json',
  };
}

export function AdminSocialInboxTab({ locale }: AdminSocialInboxTabProps) {
  const [items, setItems] = useState<SocialInboxItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [platformFilter, setPlatformFilter] = useState<'all' | SocialInboxPlatform>('all');
  const [kindFilter, setKindFilter] = useState<'all' | SocialInboxKind>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | SocialInboxStatus>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchInbox = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${SOCIAL_INBOX_API_BASE}/inbox`, { headers });
      const data = (await res.json()) as { ok?: boolean; items?: SocialInboxItem[]; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || `Request failed (${res.status})`);
      }
      setItems(Array.isArray(data.items) ? data.items : []);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load Social Inbox');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchInbox(true);
    const timer = setInterval(() => void fetchInbox(false), 30000);
    return () => clearInterval(timer);
  }, [fetchInbox]);

  const counts = useMemo(() => {
    return {
      total: items.length,
      unread: items.filter((i) => i.status === 'unread').length,
      facebook: items.filter((i) => i.platform === 'facebook').length,
      instagram: items.filter((i) => i.platform === 'instagram').length,
      comments: items.filter((i) => i.kind === 'comment').length,
      dms: items.filter((i) => i.kind === 'dm').length,
    };
  }, [items]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return items.filter((item) => {
      if (platformFilter !== 'all' && item.platform !== platformFilter) return false;
      if (kindFilter !== 'all' && item.kind !== kindFilter) return false;
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.senderName.toLowerCase().includes(q) ||
        item.text.toLowerCase().includes(q) ||
        item.platform.includes(q)
      );
    });
  }, [items, platformFilter, kindFilter, statusFilter, searchQuery]);

  const handleStatusChange = async (id: string, status: SocialInboxStatus) => {
    setBusyId(id);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${SOCIAL_INBOX_API_BASE}/inbox/${encodeURIComponent(id)}`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ status }),
      });
      if (!res.ok) throw new Error(`Failed to update (${res.status})`);
      setItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status, updatedAtMs: Date.now() } : item))
      );
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update status');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${SOCIAL_INBOX_API_BASE}/inbox/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers,
      });
      if (!res.ok) throw new Error(`Failed to delete (${res.status})`);
      setItems((prev) => prev.filter((item) => item.id !== id));
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete message');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section aria-label="Social Inbox" className="mt-8 space-y-6">
      {/* Header & Quick External Links */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-[#E6DFD6] bg-white p-5 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-display text-xl font-semibold text-[#181314]">
            {locale === 'ne' ? 'सामाजिक इनबक्स (FB र IG)' : 'Social Inbox (Facebook & Instagram)'}
          </h2>
          <p className="mt-1 text-xs text-[#61585A]">
            {locale === 'ne'
              ? 'वेबहुक मार्फत प्राप्त फेसबुक र इन्स्टाग्राम टिप्पणी तथा सन्देशहरू।'
              : 'Live comments and DMs synced from Meta webhooks into Cloudflare D1 (auto-refreshes every 30s).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void fetchInbox(true)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DFD6] bg-white px-3 py-2 text-xs font-semibold text-[#181314] transition-colors hover:border-[#6B182C] hover:text-[#6B182C]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh</span>
          </button>
          <a
            href="https://business.facebook.com/latest/inbox/all"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-3 py-2 text-xs font-semibold text-[#181314] transition-colors hover:border-[#6B182C] hover:text-[#6B182C]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>Meta Business Suite</span>
          </a>
          <a
            href="https://www.tiktok.com/messages"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-3 py-2 text-xs font-semibold text-[#181314] transition-colors hover:border-[#6B182C] hover:text-[#6B182C]"
          >
            <ExternalLink className="h-3.5 w-3.5" />
            <span>TikTok Inbox</span>
          </a>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Total', value: counts.total },
          { label: 'Unread', value: counts.unread, accent: counts.unread > 0 },
          { label: 'Facebook', value: counts.facebook },
          { label: 'Instagram', value: counts.instagram },
          { label: 'Comments', value: counts.comments },
          { label: 'DMs', value: counts.dms },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-[#E6DFD6] bg-white px-4 py-3 text-center"
          >
            <div
              className={`font-display text-2xl font-bold tabular-nums ${
                stat.accent ? 'text-[#6B182C]' : 'text-[#181314]'
              }`}
            >
              {stat.value}
            </div>
            <div className="mt-0.5 text-[11px] font-medium text-[#61585A]">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#E6DFD6] bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2">
          {(['all', 'facebook', 'instagram'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPlatformFilter(p)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                platformFilter === p
                  ? 'bg-[#6B182C] text-white'
                  : 'border border-[#E6DFD6] bg-[#FAF8F5] text-[#61585A] hover:text-[#181314]'
              }`}
            >
              {p === 'facebook' && <FacebookIcon className="h-3.5 w-3.5" />}
              {p === 'instagram' && <InstagramIcon className="h-3.5 w-3.5" />}
              <span>{p === 'all' ? 'All Platforms' : p}</span>
            </button>
          ))}

          <div className="mx-1 hidden h-5 w-px bg-[#E6DFD6] sm:block" />

          {(['all', 'comment', 'dm'] as const).map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKindFilter(k)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                kindFilter === k
                  ? 'bg-[#181314] text-white'
                  : 'border border-[#E6DFD6] bg-[#FAF8F5] text-[#61585A] hover:text-[#181314]'
              }`}
            >
              {k === 'all' ? 'All Types' : k === 'dm' ? 'DMs' : 'Comments'}
            </button>
          ))}

          <div className="mx-1 hidden h-5 w-px bg-[#E6DFD6] sm:block" />

          {(['all', 'unread', 'replied', 'archived'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                statusFilter === s
                  ? 'bg-[#6B182C]/15 text-[#6B182C] border border-[#6B182C]/30'
                  : 'border border-[#E6DFD6] bg-[#FAF8F5] text-[#61585A] hover:text-[#181314]'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#61585A]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search sender or message..."
            className="w-full rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] py-1.5 pl-8 pr-8 text-xs text-[#181314] focus:border-[#6B182C] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#61585A] hover:text-[#181314]"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Error State */}
      {error && (
        <div className="rounded-xl border border-[#B91C1C]/30 bg-[#FEF2F2] p-4 text-xs text-[#B91C1C]">
          {error}
        </div>
      )}

      {/* List */}
      {loading ? (
        <div className="rounded-2xl border border-[#E6DFD6] bg-white p-12 text-center text-xs text-[#61585A]">
          Loading Facebook &amp; Instagram messages...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-2xl border border-[#E6DFD6] bg-white p-10 text-center">
          <MessageSquare className="mx-auto h-8 w-8 text-[#6B182C]/40" />
          <h3 className="mt-3 font-display text-lg font-semibold text-[#181314]">
            No messages or comments yet
          </h3>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-[#61585A]">
            Incoming Facebook &amp; Instagram comments and DMs delivered via Meta webhooks will
            appear here automatically.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => {
            const isFb = item.platform === 'facebook';
            const isUnread = item.status === 'unread';
            const replyUrl =
              item.permalink || 'https://business.facebook.com/latest/inbox/all';

            return (
              <article
                key={item.id}
                className={`rounded-xl border bg-white p-4 transition-colors ${
                  isUnread
                    ? 'border-[#6B182C]/40 bg-[#FFFDFB] shadow-xs'
                    : 'border-[#E6DFD6]'
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-semibold ${
                          isFb
                            ? 'bg-[#EFF6FF] text-[#1D4ED8]'
                            : 'bg-[#FDF2F8] text-[#BE185D]'
                        }`}
                      >
                        {isFb ? (
                          <FacebookIcon className="h-3 w-3" />
                        ) : (
                          <InstagramIcon className="h-3 w-3" />
                        )}
                        {isFb ? 'Facebook' : 'Instagram'}
                      </span>

                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FAF8F5] px-2.5 py-0.5 font-medium text-[#61585A] border border-[#E6DFD6]">
                        <MessageCircle className="h-3 w-3" />
                        {item.kind === 'dm' ? 'DM' : 'Comment'}
                      </span>

                      {isUnread && (
                        <span className="rounded-full bg-[#6B182C] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                          Unread
                        </span>
                      )}
                      {item.status === 'replied' && (
                        <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10px] font-semibold text-[#047857]">
                          Replied
                        </span>
                      )}
                      {item.status === 'archived' && (
                        <span className="rounded-full bg-[#F3F4F6] px-2 py-0.5 text-[10px] font-semibold text-[#6B7280]">
                          Archived
                        </span>
                      )}

                      <span className="text-[11px] text-[#61585A]">
                        {formatTime(item.createdAtMs)}
                      </span>
                    </div>

                    <div className="mt-2 text-sm font-semibold text-[#181314]">
                      {item.senderName}
                    </div>
                    <p className="mt-1 whitespace-pre-wrap text-sm leading-relaxed text-[#3A3234]">
                      {item.text || '(No text content)'}
                    </p>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    <a
                      href={replyUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E6DFD6] bg-[#FAF8F5] px-2.5 py-1.5 text-xs font-semibold text-[#181314] hover:border-[#6B182C] hover:text-[#6B182C]"
                    >
                      <ExternalLink className="h-3 w-3" />
                      <span>Reply</span>
                    </a>

                    {item.status !== 'replied' && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleStatusChange(item.id, 'replied')}
                        className="inline-flex items-center gap-1 rounded-lg border border-[#047857]/30 bg-[#ECFDF5] px-2.5 py-1.5 text-xs font-semibold text-[#047857] hover:bg-[#D1FAE5] disabled:opacity-50"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        <span>Replied</span>
                      </button>
                    )}

                    {item.status !== 'unread' && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleStatusChange(item.id, 'unread')}
                        title="Mark unread"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E6DFD6] bg-white px-2 py-1.5 text-xs text-[#61585A] hover:text-[#181314] disabled:opacity-50"
                      >
                        <MailOpen className="h-3.5 w-3.5" />
                      </button>
                    )}

                    {item.status !== 'archived' && (
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleStatusChange(item.id, 'archived')}
                        title="Archive"
                        className="inline-flex items-center gap-1 rounded-lg border border-[#E6DFD6] bg-white px-2 py-1.5 text-xs text-[#61585A] hover:text-[#181314] disabled:opacity-50"
                      >
                        <Archive className="h-3.5 w-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={busyId === item.id}
                      onClick={() => void handleDelete(item.id)}
                      title="Delete"
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E6DFD6] bg-white px-2 py-1.5 text-xs text-[#B91C1C] hover:bg-[#FEF2F2] disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
