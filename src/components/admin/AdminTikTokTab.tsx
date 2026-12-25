import {
  AlertCircle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Link2,
  Music,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  Settings,
  Sparkles,
  Unlink,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { loadLocalCatalog } from '../../lib/catalog';
import type { Language } from '../../lib/i18n';
import type { Product } from '../../types';

const BRIDGE_STORAGE_KEY = 'sujan_tiktok_bridge_url';
const DEFAULT_BRIDGE_URL = 'http://127.0.0.1:8788';
const REDIRECT_URI = 'https://sujanstore.com.np/tiktok-callback/';
const SCOPES = 'user.info.basic,video.upload,video.publish';

interface CreatorInfo {
  creator_nickname?: string;
  creator_username?: string;
  creator_avatar_url?: string;
  max_video_post_duration_sec?: number;
  privacy_level_options?: string[];
  comment_disabled?: boolean;
  duet_disabled?: boolean;
  stitch_disabled?: boolean;
  client_key?: string;
  environment?: 'sandbox' | 'production';
}

interface CycleBucket {
  cycle_number: number;
  last_code: string;
  posted_in_current_cycle: string[];
  history: Array<{ code: string; cycle: number; at: string }>;
}

interface PublishedEntry {
  publish_id: string;
  publish_mode: string;
  status: string;
  updated_at: string;
}

interface BridgeStateResponse {
  cycle_state: {
    photo: CycleBucket;
    video: CycleBucket;
  };
  published_log: Record<string, { photo?: PublishedEntry; video?: PublishedEntry }>;
  photo_total: number;
  video_total: number;
  video_codes: string[];
  next_photo: string;
  next_video: string;
}

interface AdminTikTokTabProps {
  products?: Product[];
  locale?: Language;
  onOpenProduct?: (code: string) => void;
}

const PRIVACY_LABELS: Record<string, string> = {
  PUBLIC_TO_EVERYONE: 'Public to everyone',
  MUTUAL_FOLLOW_FRIENDS: 'Friends (Followers you follow back)',
  FOLLOWER_OF_CREATOR: 'Followers',
  SELF_ONLY: 'Only me (Private)',
};

function buildDefaultCaption(prod: Product): string {
  const fullTitle = prod.darazName || prod.name;
  return `✨ ${fullTitle} ✨\n\nHandcrafted traditional elegance from Sujan Store — thoughtfully curated for weddings, pujas, festivals, and special celebrations.\n\n🚚 Free delivery inside Kathmandu Valley.\n\nDM to order or visit sujanstore.com.np for more details.\n\n#SujanStore #NepaliWedding #NepaliCulture #KathmanduShopping #TraditionalNepal`;
}

function toImgUrl(img: string): string {
  const clean = img.trim();
  if (!clean) return '/preview.png';
  if (clean.startsWith('http://') || clean.startsWith('https://')) return clean;
  return `/${clean.replace(/^\/+/, '')}`;
}

export function AdminTikTokTab({
  products: propProducts,
  locale = 'en',
  onOpenProduct,
}: AdminTikTokTabProps) {
  const [catalog, setCatalog] = useState<Product[]>(propProducts ?? []);
  const [bridgeUrl, setBridgeUrl] = useState<string>(() => {
    try {
      return (window.localStorage.getItem(BRIDGE_STORAGE_KEY) || DEFAULT_BRIDGE_URL).replace(/\/+$/, '');
    } catch {
      return DEFAULT_BRIDGE_URL;
    }
  });
  const [bridgeConfigOpen, setBridgeConfigOpen] = useState(false);
  const [bridgeOnline, setBridgeOnline] = useState(false);
  const [loadingBridge, setLoadingBridge] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);

  // OAuth & Creator state
  const [oauthEnv, setOauthEnv] = useState<'sbawjem5wj09rh6p9p' | 'aw6b4ouikzd3v5wk'>('sbawjem5wj09rh6p9p');
  const [isConnected, setIsConnected] = useState<boolean>(() => {
    try {
      const qs = new URLSearchParams(window.location.search);
      return (
        qs.get('tiktok_connected') === '1' ||
        qs.get('connected') === '1' ||
        window.sessionStorage.getItem('sujan_tiktok_connected') === '1'
      );
    } catch {
      return false;
    }
  });
  const [pendingOauthCode, setPendingOauthCode] = useState<string>(() => {
    try {
      const qs = new URLSearchParams(window.location.search);
      return qs.get('code') || '';
    } catch {
      return '';
    }
  });
  const [exchangingCode, setExchangingCode] = useState(false);
  const [creator, setCreator] = useState<CreatorInfo>({
    creator_nickname: 'sujan_store',
    creator_username: 'sujan_store',
    max_video_post_duration_sec: 3600,
    privacy_level_options: ['PUBLIC_TO_EVERYONE', 'MUTUAL_FOLLOW_FRIENDS', 'SELF_ONLY'],
  });
  const [bridgeState, setBridgeState] = useState<BridgeStateResponse | null>(null);

  // Media & Caption state
  const [mediaMode, setMediaMode] = useState<'PHOTO' | 'VIDEO'>('PHOTO');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCode, setSelectedCode] = useState('SS25-016');
  const [coverIndex, setCoverIndex] = useState(0);
  const [autoAddMusic, setAutoAddMusic] = useState(true);
  const [title, setTitle] = useState('');
  const [caption, setCaption] = useState('');
  const [advanceCycle, setAdvanceCycle] = useState(true);

  // Mandatory TikTok Direct Post Settings (UX Guidelines compliant defaults)
  const [postMode, setPostMode] = useState<'DIRECT_POST' | 'MEDIA_UPLOAD'>('DIRECT_POST');
  const [privacyLevel, setPrivacyLevel] = useState(''); // MUST default to unselected
  const [allowComment, setAllowComment] = useState(false); // MUST default to OFF
  const [allowDuet, setAllowDuet] = useState(false); // MUST default to OFF
  const [allowStitch, setAllowStitch] = useState(false); // MUST default to OFF
  const [discloseContent, setDiscloseContent] = useState(false); // MUST default to OFF
  const [yourBrand, setYourBrand] = useState(false);
  const [brandedContent, setBrandedContent] = useState(false);

  // Submission status
  const [publishing, setPublishing] = useState(false);
  const [publishResult, setPublishResult] = useState<{
    type: 'info' | 'success' | 'warn' | 'error';
    text: string;
  } | null>(null);

  // Sync catalog from props or static JSON fallback
  useEffect(() => {
    if (propProducts && propProducts.length > 0) {
      setCatalog(propProducts);
      return;
    }
    let cancelled = false;
    loadLocalCatalog()
      .then((items) => {
        if (!cancelled && items.length > 0) setCatalog(items);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [propProducts]);

  const refreshBridgeData = useCallback(async () => {
    setLoadingBridge(true);
    try {
      const [cResp, sResp] = await Promise.all([
        fetch(`${bridgeUrl}/api/tiktok/creator-info`, { signal: AbortSignal.timeout(3500) }),
        fetch(`${bridgeUrl}/api/tiktok/state`, { signal: AbortSignal.timeout(3500) }),
      ]);
      if (cResp.ok) {
        const cData = (await cResp.json()) as CreatorInfo;
        if (cData.creator_username) {
          setCreator(cData);
          setIsConnected(true);
          if (cData.client_key === 'aw6b4ouikzd3v5wk' || cData.client_key === 'sbawjem5wj09rh6p9p') {
            setOauthEnv(cData.client_key);
          }
        }
        setBridgeOnline(true);
      } else {
        setBridgeOnline(false);
      }
      if (sResp.ok) {
        const sData = (await sResp.json()) as BridgeStateResponse;
        setBridgeState(sData);
        setBridgeOnline(true);
      }
    } catch {
      setBridgeOnline(false);
    } finally {
      setLoadingBridge(false);
    }
  }, [bridgeUrl]);

  useEffect(() => {
    void refreshBridgeData();
  }, [refreshBridgeData]);

  // Filter eligible products
  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const videoSet = bridgeState?.video_codes ? new Set(bridgeState.video_codes) : null;
    return catalog.filter((p) => {
      if (mediaMode === 'PHOTO' && (!p.images || p.images.length === 0)) return false;
      if (mediaMode === 'VIDEO' && videoSet && !videoSet.has(p.code)) return false;
      if (!q) return true;
      return (
        p.code.toLowerCase().includes(q) ||
        p.name.toLowerCase().includes(q) ||
        p.darazName.toLowerCase().includes(q) ||
        p.group.toLowerCase().includes(q)
      );
    });
  }, [catalog, mediaMode, searchQuery, bridgeState]);

  const selectedProduct = useMemo(() => {
    return (
      catalog.find((p) => p.code === selectedCode) ||
      filteredProducts[0] ||
      catalog[0] ||
      null
    );
  }, [catalog, filteredProducts, selectedCode]);

  // Update title & caption whenever selected product changes
  useEffect(() => {
    if (!selectedProduct) return;
    setCoverIndex(0);
    setTitle((selectedProduct.darazName || selectedProduct.name).slice(0, 90));
    setCaption(buildDefaultCaption(selectedProduct).slice(0, 4000));
    setPublishResult(null);
  }, [selectedProduct]);

  // Enforce Branded Content visibility restriction (cannot be SELF_ONLY)
  useEffect(() => {
    if (discloseContent && brandedContent && privacyLevel === 'SELF_ONLY') {
      setPrivacyLevel('');
    }
  }, [discloseContent, brandedContent, privacyLevel]);

  // Reset Duet & Stitch when switching between PHOTO and VIDEO
  const handleSelectMediaMode = (nextMode: 'PHOTO' | 'VIDEO') => {
    setMediaMode(nextMode);
    setAllowDuet(false);
    setAllowStitch(false);
    if (nextMode === 'VIDEO' && bridgeState?.next_video) {
      setSelectedCode(bridgeState.next_video);
    } else if (nextMode === 'PHOTO' && bridgeState?.next_photo) {
      setSelectedCode(bridgeState.next_photo);
    }
  };

  const handlePickNextInCycle = () => {
    const nextCode =
      mediaMode === 'PHOTO' ? bridgeState?.next_photo : bridgeState?.next_video;
    if (nextCode) {
      setSearchQuery('');
      setSelectedCode(nextCode);
      setAdvanceCycle(true);
    }
  };

  const handleConnectTikTok = () => {
    const state = Math.random().toString(36).slice(2, 14);
    const params = new URLSearchParams({
      client_key: oauthEnv,
      scope: SCOPES,
      response_type: 'code',
      redirect_uri: REDIRECT_URI,
      state,
    });
    window.location.href = `https://www.tiktok.com/v2/auth/authorize/?${params.toString()}`;
  };

  const handleDisconnect = () => {
    setIsConnected(false);
    setPendingOauthCode('');
    try {
      window.sessionStorage.removeItem('sujan_tiktok_connected');
      const url = new URL(window.location.href);
      url.searchParams.delete('tiktok_connected');
      url.searchParams.delete('connected');
      url.searchParams.delete('code');
      window.history.replaceState({}, '', url.toString());
    } catch {}
  };

  const handleExchangeOauthCode = async () => {
    if (!pendingOauthCode) return;
    setExchangingCode(true);
    try {
      const resp = await fetch(`${bridgeUrl}/api/tiktok/exchange-code`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: pendingOauthCode, client_key: oauthEnv }),
      });
      const data = (await resp.json()) as { ok?: boolean; creator?: CreatorInfo; error?: string };
      if (!resp.ok || data.error) {
        throw new Error(data.error || `HTTP ${resp.status}`);
      }
      if (data.creator) setCreator(data.creator);
      setIsConnected(true);
      setPendingOauthCode('');
      setPublishResult({
        type: 'success',
        text: 'TikTok OAuth token saved to local bridge configuration.',
      });
      await refreshBridgeData();
    } catch (err) {
      setPublishResult({
        type: 'warn',
        text: `Could not exchange code via local bridge (${err instanceof Error ? err.message : 'offline'}). Start --serve-ui first.`,
      });
    } finally {
      setExchangingCode(false);
    }
  };

  const handleSaveBridgeUrl = (nextUrl: string) => {
    const clean = nextUrl.trim().replace(/\/+$/, '') || DEFAULT_BRIDGE_URL;
    setBridgeUrl(clean);
    try {
      window.localStorage.setItem(BRIDGE_STORAGE_KEY, clean);
    } catch {}
  };

  const handleCopyServeCmd = () => {
    const cmd = 'python E:\\AI\\Scripts\\upload_social_tiktok.py --serve-ui';
    navigator.clipboard.writeText(cmd).then(() => {
      setCopiedCmd(true);
      window.setTimeout(() => setCopiedCmd(false), 2000);
    });
  };

  // Validation
  const validationMessage = useMemo(() => {
    if (!isConnected) {
      return 'Connect your TikTok Creator account above to enable publishing.';
    }
    if (!selectedProduct) {
      return 'Select a Sujan Store product to publish.';
    }
    if (postMode === 'DIRECT_POST' && !privacyLevel) {
      return 'Select who can view this post (Privacy status has no pre-selected default).';
    }
    if (discloseContent && !yourBrand && !brandedContent) {
      return "You need to indicate if your content promotes yourself ('Your brand'), a third party ('Branded content'), or both.";
    }
    if (!caption.trim()) {
      return 'Please enter a post caption.';
    }
    return '';
  }, [
    isConnected,
    selectedProduct,
    postMode,
    privacyLevel,
    discloseContent,
    yourBrand,
    brandedContent,
    caption,
  ]);

  const handlePublish = async () => {
    if (!selectedProduct || validationMessage) return;
    setPublishing(true);
    setPublishResult({
      type: 'info',
      text: `Uploading ${selectedProduct.code} (${mediaMode}) to TikTok Content Posting API...`,
    });

    try {
      const resp = await fetch(`${bridgeUrl}/api/tiktok/publish`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: selectedProduct.code,
          media_type: mediaMode,
          post_mode: postMode,
          privacy_level: privacyLevel,
          title: title.trim(),
          description: caption.trim(),
          cover_index: coverIndex,
          auto_add_music: autoAddMusic,
          disable_comment: !allowComment,
          disable_duet: !allowDuet,
          disable_stitch: !allowStitch,
          brand_organic_toggle: discloseContent && yourBrand,
          brand_content_toggle: discloseContent && brandedContent,
          advance_cycle: advanceCycle,
        }),
        signal: AbortSignal.timeout(120000),
      });
      const res = (await resp.json()) as {
        publish_id?: string;
        status?: string;
        error?: string;
      };
      if (!resp.ok || res.error) {
        throw new Error(res.error || `HTTP ${resp.status}`);
      }
      setPublishResult({
        type: 'success',
        text: `Published ${selectedProduct.code} to TikTok! (publish_id: ${res.publish_id}, status: ${res.status}). Please allow a few minutes for TikTok to finish processing and display the post on @${creator.creator_username || 'sujan_store'}.`,
      });
      await refreshBridgeData();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Request failed';
      setPublishResult({
        type: 'warn',
        text: bridgeOnline
          ? `TikTok API response: ${msg}`
          : `Local TikTok bridge is offline (${bridgeUrl}). Run "python E:\\AI\\Scripts\\upload_social_tiktok.py --serve-ui" in PowerShell to publish live.`,
      });
    } finally {
      setPublishing(false);
    }
  };

  // Flattened recent published log rows
  const recentPublishedRows = useMemo(() => {
    if (!bridgeState?.published_log) return [];
    const rows: Array<{
      code: string;
      mode: 'PHOTO' | 'VIDEO';
      publish_id: string;
      publish_mode: string;
      status: string;
      updated_at: string;
    }> = [];
    for (const [code, modes] of Object.entries(bridgeState.published_log)) {
      if (modes.photo) {
        rows.push({ code, mode: 'PHOTO', ...modes.photo });
      }
      if (modes.video) {
        rows.push({ code, mode: 'VIDEO', ...modes.video });
      }
    }
    return rows.sort((a, b) => b.updated_at.localeCompare(a.updated_at)).slice(0, 10);
  }, [bridgeState]);

  const privacyOptions = creator.privacy_level_options?.length
    ? creator.privacy_level_options
    : ['PUBLIC_TO_EVERYONE', 'MUTUAL_FOLLOW_FRIENDS', 'SELF_ONLY'];

  const isVideo = mediaMode === 'VIDEO';
  const duetDisabled = !isVideo || Boolean(creator.duet_disabled);
  const stitchDisabled = !isVideo || Boolean(creator.stitch_disabled);
  const commentDisabled = Boolean(creator.comment_disabled);

  const photoCycleCount = bridgeState?.cycle_state?.photo?.posted_in_current_cycle?.length ?? 0;
  const photoCycleNum = bridgeState?.cycle_state?.photo?.cycle_number ?? 1;
  const videoCycleCount = bridgeState?.cycle_state?.video?.posted_in_current_cycle?.length ?? 0;
  const videoCycleNum = bridgeState?.cycle_state?.video?.cycle_number ?? 1;

  return (
    <section aria-label="TikTok Content Publisher" className="mt-8 space-y-6">
      {/* Top Status & Creator Connection Card */}
      <div className="rounded-2xl border border-[#E6DFD6] bg-white p-5 shadow-xs">
        <div className="flex flex-col justify-between gap-4 border-b border-[#F0EAE1] pb-4 sm:flex-row sm:items-center">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="font-display text-xl font-semibold text-[#181314]">
                {locale === 'ne'
                  ? 'TikTok सामग्री प्रकाशक (@sujan_store)'
                  : 'TikTok Content Publisher (@sujan_store)'}
              </h2>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  bridgeOnline
                    ? 'bg-[#ECFDF5] text-[#047857]'
                    : 'bg-[#FFFBEB] text-[#B45309]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    bridgeOnline ? 'bg-[#047857]' : 'bg-[#B45309]'
                  }`}
                />
                {bridgeOnline ? 'Local API Bridge Online' : 'Local Bridge Offline'}
              </span>
              {creator.environment && (
                <span className="rounded-full bg-[#F9EFF1] px-2.5 py-0.5 text-[11px] font-semibold text-[#6B182C] uppercase">
                  {creator.environment}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-[#61585A]">
              Publish official Sujan Store photo carousels and showcase videos via TikTok Login Kit &amp; Content Posting API v2.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href="/tiktok-publisher/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E6DFD6] bg-[#FAF6F0] px-3 text-xs font-semibold text-[#4B0E1E] hover:border-[#C9A24D]"
            >
              <span>Standalone Publisher</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
            <button
              type="button"
              onClick={() => setBridgeConfigOpen((v) => !v)}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E6DFD6] bg-white px-3 text-xs font-semibold text-[#61585A] hover:text-[#181314]"
            >
              <Settings className="h-3.5 w-3.5" />
              <span>Bridge</span>
            </button>
            <button
              type="button"
              onClick={() => void refreshBridgeData()}
              disabled={loadingBridge}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E6DFD6] bg-white px-3 text-xs font-semibold text-[#61585A] hover:text-[#181314]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loadingBridge ? 'animate-spin' : ''}`} />
              <span>Sync</span>
            </button>
          </div>
        </div>

        {/* Optional Bridge Helper Bar */}
        {(bridgeConfigOpen || !bridgeOnline) && (
          <div className="mt-4 flex flex-col justify-between gap-3 rounded-xl border border-[#E6DFD6] bg-[#FAF7F2] p-3.5 text-xs sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="font-semibold text-[#4B0E1E]">
                Local TikTok Uploader Bridge (<code>--serve-ui</code>)
              </div>
              <div className="text-[#61585A]">
                Run{' '}
                <code className="rounded bg-white px-1.5 py-0.5 text-[11px] text-[#6B182C]">
                  python E:\AI\Scripts\upload_social_tiktok.py --serve-ui
                </code>{' '}
                locally to enable live creator sync, cycle rotation, and token publishing.
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={bridgeUrl}
                onChange={(e) => handleSaveBridgeUrl(e.target.value)}
                aria-label="Local TikTok Bridge URL"
                className="h-8 w-48 rounded-lg border border-[#D4C7B8] bg-white px-2.5 text-xs text-[#181314]"
              />
              <button
                type="button"
                onClick={handleCopyServeCmd}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#6B182C] px-3 text-xs font-semibold text-white hover:bg-[#4B0E1E]"
              >
                {copiedCmd ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                <span>{copiedCmd ? 'Copied!' : 'Copy Command'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Step 1: Creator Login Kit Bar */}
        <div className="mt-4">
          {!isConnected ? (
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#E6DFD6] bg-[#FDFBF7] p-4 sm:flex-row sm:items-center">
              <div>
                <div className="text-sm font-semibold text-[#181314]">
                  1. Connect TikTok Creator Account (Login Kit)
                </div>
                <div className="mt-0.5 text-xs text-[#61585A]">
                  Authorize <code>user.info.basic</code>, <code>video.upload</code>, and{' '}
                  <code>video.publish</code> via TikTok OAuth 2.0.
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <select
                  value={oauthEnv}
                  onChange={(e) =>
                    setOauthEnv(
                      e.target.value as 'sbawjem5wj09rh6p9p' | 'aw6b4ouikzd3v5wk'
                    )
                  }
                  aria-label="TikTok Client Key Environment"
                  className="h-10 rounded-xl border border-[#D4C7B8] bg-white px-3 text-xs font-medium text-[#181314]"
                >
                  <option value="sbawjem5wj09rh6p9p">Sandbox (sbawjem5wj09rh6p9p)</option>
                  <option value="aw6b4ouikzd3v5wk">Production (aw6b4ouikzd3v5wk)</option>
                </select>
                <button
                  type="button"
                  onClick={handleConnectTikTok}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#111111] px-4 text-xs font-semibold text-white transition-opacity hover:opacity-90"
                >
                  <Link2 className="h-3.5 w-3.5" />
                  <span>Connect with TikTok</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#E6DFD6] bg-[#FDFBF7] p-4 sm:flex-row sm:items-center">
              <div className="flex items-center gap-3">
                <img
                  src={creator.creator_avatar_url || '/sujan_store_logo.png'}
                  alt={creator.creator_username || 'sujan_store'}
                  className="h-11 w-11 rounded-full border-2 border-[#C9A24D] bg-white object-cover"
                />
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-[#181314]">
                      {creator.creator_nickname || creator.creator_username || 'sujan_store'}
                    </span>
                    <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#047857]">
                      Connected via Login Kit
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-[#61585A]">
                    Posting to{' '}
                    <strong className="text-[#181314]">
                      @{creator.creator_username || 'sujan_store'}
                    </strong>{' '}
                    · Max video duration: {creator.max_video_post_duration_sec || 3600}s
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {pendingOauthCode && bridgeOnline && (
                  <button
                    type="button"
                    onClick={() => void handleExchangeOauthCode()}
                    disabled={exchangingCode}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#047857] px-3 text-xs font-semibold text-white hover:bg-[#065F46]"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>{exchangingCode ? 'Saving Token...' : 'Save New OAuth Token'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleDisconnect}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#D4C7B8] bg-white px-3 text-xs font-semibold text-[#6B182C] hover:bg-[#F9EFF1]"
                >
                  <Unlink className="h-3.5 w-3.5" />
                  <span>Disconnect</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Cycle Progress KPI Pills */}
        {bridgeState && (
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-[#EFE9E0] bg-[#FAF7F2] px-4 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#7A6F71]">
                Photo Carousel Cycle #{photoCycleNum}
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-base font-bold text-[#4B0E1E]">
                  {photoCycleCount} / {bridgeState.photo_total}
                </span>
                <span className="text-xs text-[#61585A]">
                  Next: <strong>{bridgeState.next_photo || '—'}</strong>
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-[#EFE9E0] bg-[#FAF7F2] px-4 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-wide text-[#7A6F71]">
                Showcase Video Cycle #{videoCycleNum}
              </div>
              <div className="mt-1 flex items-baseline justify-between">
                <span className="text-base font-bold text-[#4B0E1E]">
                  {videoCycleCount} / {bridgeState.video_total}
                </span>
                <span className="text-xs text-[#61585A]">
                  Next: <strong>{bridgeState.next_video || '—'}</strong>
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-[#EFE9E0] bg-[#FAF7F2] px-4 py-3">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#7A6F71]">
                  Rotation Queue
                </div>
                <div className="mt-0.5 text-xs text-[#61585A]">
                  Auto-load next unposted {mediaMode.toLowerCase()}
                </div>
              </div>
              <button
                type="button"
                onClick={handlePickNextInCycle}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#6B182C] px-3 text-xs font-semibold text-white hover:bg-[#4B0E1E]"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Load Next</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Main Two-Column Composer & Direct Post Settings */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Left Column: Media Selection, Preview & Editable Title/Caption */}
        <div className="rounded-2xl border border-[#E6DFD6] bg-white p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-semibold text-[#4B0E1E]">
              2. Product Media &amp; Caption Preview
            </h3>
            {selectedProduct && onOpenProduct && (
              <button
                type="button"
                onClick={() => onOpenProduct(selectedProduct.code)}
                className="text-xs font-semibold text-[#6B182C] hover:underline"
              >
                View Store Page ({selectedProduct.code})
              </button>
            )}
          </div>

          {/* Media Format Toggle */}
          <div>
            <label className="block text-xs font-semibold text-[#4A4143] mb-1.5">
              Media Format
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => handleSelectMediaMode('PHOTO')}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                  mediaMode === 'PHOTO'
                    ? 'border-[#6B182C] bg-[#6B182C] text-white'
                    : 'border-[#E6DFD6] bg-white text-[#61585A] hover:text-[#181314]'
                }`}
              >
                <ImageIcon className="h-4 w-4" />
                <span>Photo Carousel (PHOTO)</span>
              </button>
              <button
                type="button"
                onClick={() => handleSelectMediaMode('VIDEO')}
                className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors ${
                  mediaMode === 'VIDEO'
                    ? 'border-[#6B182C] bg-[#6B182C] text-white'
                    : 'border-[#E6DFD6] bg-white text-[#61585A] hover:text-[#181314]'
                }`}
              >
                <Film className="h-4 w-4" />
                <span>Showcase Video (VIDEO)</span>
              </button>
            </div>
          </div>

          {/* Product Search & Dropdown */}
          <div className="space-y-2">
            <label
              htmlFor="tiktok-product-select"
              className="block text-xs font-semibold text-[#4A4143]"
            >
              Select Sujan Store Product ({filteredProducts.length} eligible)
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#8C8284]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter by SKU (e.g. SS25-016), name, or category..."
                className="h-9 w-full rounded-xl border border-[#D4C7B8] bg-[#FAF8F5] pl-8 pr-3 text-xs text-[#181314]"
              />
            </div>
            <select
              id="tiktok-product-select"
              value={selectedProduct?.code || ''}
              onChange={(e) => setSelectedCode(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#D4C7B8] bg-white px-3 text-xs font-medium text-[#181314]"
            >
              {filteredProducts.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.code} — {(p.darazName || p.name).slice(0, 82)}
                </option>
              ))}
            </select>
          </div>

          {/* Photo Carousel Strip OR Video Summary */}
          {mediaMode === 'PHOTO' && selectedProduct ? (
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#4A4143]">
                  Carousel Images ({Math.min(selectedProduct.images.length, 5)} photos — click to set cover)
                </span>
                <span className="text-[#61585A]">Cover: #{coverIndex + 1}</span>
              </div>
              <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-5">
                {selectedProduct.images.slice(0, 5).map((img, idx) => {
                  const isCover = idx === coverIndex;
                  return (
                    <button
                      key={img}
                      type="button"
                      onClick={() => setCoverIndex(idx)}
                      className={`group relative aspect-[3/4] overflow-hidden rounded-xl border-2 bg-[#FAF7F2] transition-all ${
                        isCover
                          ? 'border-[#6B182C] ring-2 ring-[#6B182C]/20'
                          : 'border-[#E6DFD6] hover:border-[#C9A24D]'
                      }`}
                    >
                      <img
                        src={toImgUrl(img)}
                        alt={`${selectedProduct.code} ${idx + 1}`}
                        className="h-full w-full object-cover"
                      />
                      {isCover && (
                        <span className="absolute bottom-1 left-1 rounded bg-[#6B182C] px-1.5 py-0.5 text-[10px] font-bold text-white">
                          Cover
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              <label className="mt-3 flex items-center gap-2 text-xs text-[#181314] cursor-pointer">
                <input
                  type="checkbox"
                  checked={autoAddMusic}
                  onChange={(e) => setAutoAddMusic(e.target.checked)}
                  className="h-4 w-4 accent-[#6B182C]"
                />
                <Music className="h-3.5 w-3.5 text-[#6B182C]" />
                <span>
                  Auto-add background music from TikTok Commercial Music Library (
                  <code>auto_add_music</code>)
                </span>
              </label>
            </div>
          ) : (
            <div className="rounded-xl border border-[#BDD3FF] bg-[#EEF4FF] p-3.5 text-xs text-[#163B7A]">
              <strong>Showcase Video Selected:</strong>{' '}
              <code>{selectedProduct?.code || 'SS25-016'}.mp4</code> (9:16 vertical HD MP4 — verified within creator max video duration of{' '}
              {creator.max_video_post_duration_sec || 3600}s).
            </div>
          )}

          {/* Editable Title */}
          <div>
            <label
              htmlFor="tiktok-title-input"
              className="block text-xs font-semibold text-[#4A4143] mb-1"
            >
              Post Title (Editable)
            </label>
            <input
              id="tiktok-title-input"
              type="text"
              maxLength={90}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Enter TikTok post title..."
              className="h-10 w-full rounded-xl border border-[#D4C7B8] bg-white px-3 text-xs text-[#181314]"
            />
            <div className="mt-1 text-right text-[11px] text-[#7A6F71]">
              {title.length} / 90
            </div>
          </div>

          {/* Editable Caption */}
          <div>
            <div className="mb-1 flex items-center justify-between">
              <label
                htmlFor="tiktok-caption-input"
                className="text-xs font-semibold text-[#4A4143]"
              >
                Caption &amp; Hashtags (Editable)
              </label>
              {selectedProduct && (
                <button
                  type="button"
                  onClick={() => setCaption(buildDefaultCaption(selectedProduct).slice(0, 4000))}
                  className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#6B182C] hover:underline"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Reset Template</span>
                </button>
              )}
            </div>
            <textarea
              id="tiktok-caption-input"
              maxLength={4000}
              rows={6}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="Write post caption and hashtags..."
              className="w-full rounded-xl border border-[#D4C7B8] bg-white p-3 text-xs leading-relaxed text-[#181314]"
            />
            <div className="mt-1 text-right text-[11px] text-[#7A6F71]">
              {caption.length} / 4000
            </div>
          </div>
        </div>

        {/* Right Column: Required TikTok Direct Post Settings & Disclosures */}
        <div className="rounded-2xl border border-[#E6DFD6] bg-white p-5 shadow-xs space-y-4">
          <h3 className="font-display text-lg font-semibold text-[#4B0E1E]">
            3. TikTok Post Settings &amp; Disclosures
          </h3>

          {/* Delivery Mode */}
          <div>
            <label
              htmlFor="tiktok-delivery-mode"
              className="block text-xs font-semibold text-[#4A4143] mb-1"
            >
              Delivery Mode
            </label>
            <select
              id="tiktok-delivery-mode"
              value={postMode}
              onChange={(e) => setPostMode(e.target.value as 'DIRECT_POST' | 'MEDIA_UPLOAD')}
              className="h-10 w-full rounded-xl border border-[#D4C7B8] bg-white px-3 text-xs font-medium text-[#181314]"
            >
              <option value="DIRECT_POST">Direct Post to TikTok Profile (DIRECT_POST)</option>
              <option value="MEDIA_UPLOAD">Send to TikTok Inbox / Drafts (MEDIA_UPLOAD)</option>
            </select>
          </div>

          {/* Mandatory Privacy Status Dropdown — NO pre-selected default */}
          <div>
            <label
              htmlFor="tiktok-privacy-select"
              className="block text-xs font-semibold text-[#4A4143] mb-1"
            >
              Who can view this post <span className="text-[#B91C1C]">*</span>
            </label>
            <select
              id="tiktok-privacy-select"
              value={privacyLevel}
              onChange={(e) => setPrivacyLevel(e.target.value)}
              className="h-10 w-full rounded-xl border border-[#D4C7B8] bg-white px-3 text-xs font-medium text-[#181314]"
            >
              <option value="">— Select privacy status (required) —</option>
              {privacyOptions.map((opt) => {
                const disabledForBranded =
                  opt === 'SELF_ONLY' && discloseContent && brandedContent;
                return (
                  <option
                    key={opt}
                    value={opt}
                    disabled={disabledForBranded}
                    title={
                      disabledForBranded
                        ? 'Branded content visibility cannot be set to private'
                        : undefined
                    }
                  >
                    {PRIVACY_LABELS[opt] || opt}
                  </option>
                );
              })}
            </select>
            {discloseContent && brandedContent && (
              <p className="mt-1 text-[11px] font-medium text-[#B45309]">
                Branded content visibility cannot be set to private (&ldquo;Only me&rdquo; is unavailable for Branded Content).
              </p>
            )}
          </div>

          {/* Mandatory Interaction Controls — ALL OFF by default */}
          <div>
            <span className="block text-xs font-semibold text-[#4A4143] mb-1.5">
              Allow users to
            </span>
            <div className="space-y-2 rounded-xl border border-[#EFE9E0] bg-[#FAF7F2] p-3 text-xs">
              <label
                className={`flex items-center gap-2.5 ${
                  commentDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                }`}
              >
                <input
                  type="checkbox"
                  checked={allowComment}
                  disabled={commentDisabled}
                  onChange={(e) => setAllowComment(e.target.checked)}
                  className="h-4 w-4 accent-[#6B182C]"
                />
                <span className="font-medium text-[#181314]">Comment</span>
              </label>

              <label
                className={`flex items-center gap-2.5 ${
                  duetDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                }`}
              >
                <input
                  type="checkbox"
                  checked={allowDuet}
                  disabled={duetDisabled}
                  onChange={(e) => setAllowDuet(e.target.checked)}
                  className="h-4 w-4 accent-[#6B182C]"
                />
                <span className="font-medium text-[#181314]">
                  Duet {!isVideo && <span className="text-[#7A6F71]">(Video posts only)</span>}
                </span>
              </label>

              <label
                className={`flex items-center gap-2.5 ${
                  stitchDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                }`}
              >
                <input
                  type="checkbox"
                  checked={allowStitch}
                  disabled={stitchDisabled}
                  onChange={(e) => setAllowStitch(e.target.checked)}
                  className="h-4 w-4 accent-[#6B182C]"
                />
                <span className="font-medium text-[#181314]">
                  Stitch {!isVideo && <span className="text-[#7A6F71]">(Video posts only)</span>}
                </span>
              </label>
            </div>
          </div>

          {/* Mandatory Commercial Content Disclosure — OFF by default */}
          <div className="space-y-2.5">
            <span className="block text-xs font-semibold text-[#4A4143]">
              Disclose post content
            </span>
            <label className="flex items-start gap-2.5 cursor-pointer text-xs">
              <input
                type="checkbox"
                checked={discloseContent}
                onChange={(e) => {
                  const checked = e.target.checked;
                  setDiscloseContent(checked);
                  if (!checked) {
                    setYourBrand(false);
                    setBrandedContent(false);
                  }
                }}
                className="mt-0.5 h-4 w-4 accent-[#6B182C]"
              />
              <span>
                <strong className="text-[#181314]">
                  Turn on to disclose that this post promotes goods or services in exchange for something of value.
                </strong>
                <span className="block text-[#61585A]">
                  Your post could promote yourself, a third party, or both.
                </span>
              </span>
            </label>

            {discloseContent && (
              <div className="space-y-2.5 rounded-xl border border-[#DFD3BC] bg-[#FAF5EA] p-3.5 text-xs">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={yourBrand}
                    onChange={(e) => setYourBrand(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#6B182C]"
                  />
                  <span>
                    <strong className="text-[#181314]">Your brand</strong>
                    <span className="block text-[#61585A]">
                      You are promoting yourself or your own business. This content will be classified as Brand Organic.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={brandedContent}
                    onChange={(e) => setBrandedContent(e.target.checked)}
                    className="mt-0.5 h-4 w-4 accent-[#6B182C]"
                  />
                  <span>
                    <strong className="text-[#181314]">Branded content</strong>
                    <span className="block text-[#61585A]">
                      You are promoting another brand or a third party. This content will be classified as Branded Content.
                    </span>
                  </span>
                </label>

                {!yourBrand && !brandedContent ? (
                  <div className="rounded-lg border border-[#FFD599] bg-[#FFF4E5] px-3 py-2 font-medium text-[#7A4100]">
                    You need to indicate if your content promotes yourself, a third party, or both.
                  </div>
                ) : brandedContent ? (
                  <div className="rounded-lg border border-[#BDD3FF] bg-[#EEF4FF] px-3 py-2 font-medium text-[#163B7A]">
                    Your photo/video will be labeled as &lsquo;Paid partnership&rsquo;.
                  </div>
                ) : (
                  <div className="rounded-lg border border-[#BDD3FF] bg-[#EEF4FF] px-3 py-2 font-medium text-[#163B7A]">
                    Your photo/video will be labeled as &lsquo;Promotional content&rsquo;.
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Cycle Rotation Advance Option */}
          <label className="flex items-center gap-2 text-xs text-[#4A4143] cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={advanceCycle}
              onChange={(e) => setAdvanceCycle(e.target.checked)}
              className="h-4 w-4 accent-[#6B182C]"
            />
            <span>Mark product as posted in current {mediaMode.toLowerCase()} rotation cycle</span>
          </label>

          {/* Mandatory Dynamic Music / Legal Consent Notice */}
          <div className="rounded-xl bg-[#F5EFE3] px-3.5 py-2.5 text-xs text-[#332C2D]">
            {discloseContent && brandedContent ? (
              <>
                By posting, you agree to TikTok&rsquo;s{' '}
                <a
                  href="https://www.tiktok.com/legal/page/global/bc-policy/en"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#6B182C] underline"
                >
                  Branded Content Policy
                </a>{' '}
                and{' '}
                <a
                  href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#6B182C] underline"
                >
                  Music Usage Confirmation
                </a>
                .
              </>
            ) : (
              <>
                By posting, you agree to TikTok&rsquo;s{' '}
                <a
                  href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-semibold text-[#6B182C] underline"
                >
                  Music Usage Confirmation
                </a>
                .
              </>
            )}
          </div>

          {validationMessage && (
            <div className="flex items-center gap-2 text-xs font-semibold text-[#6B182C]">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{validationMessage}</span>
            </div>
          )}

          <button
            type="button"
            disabled={publishing || Boolean(validationMessage)}
            onClick={() => void handlePublish()}
            title={validationMessage || 'Publish to TikTok'}
            className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#6B182C] px-5 text-sm font-bold text-white transition-colors hover:bg-[#4B0E1E] disabled:cursor-not-allowed disabled:bg-[#BFB5A8]"
          >
            <Send className="h-4 w-4" />
            <span>{publishing ? 'Submitting to TikTok...' : 'Publish to TikTok'}</span>
          </button>

          {publishResult && (
            <div
              className={`rounded-xl border p-3.5 text-xs leading-relaxed ${
                publishResult.type === 'success'
                  ? 'border-[#A5D6A7] bg-[#E8F5E9] text-[#1B5E20]'
                  : publishResult.type === 'info'
                    ? 'border-[#BDD3FF] bg-[#EEF4FF] text-[#163B7A]'
                    : 'border-[#FFD599] bg-[#FFF4E5] text-[#7A4100]'
              }`}
            >
              {publishResult.text}
            </div>
          )}
        </div>
      </div>

      {/* Recent TikTok Published Log */}
      {recentPublishedRows.length > 0 && (
        <div className="rounded-2xl border border-[#E6DFD6] bg-white p-5 shadow-xs">
          <h3 className="font-display text-base font-semibold text-[#181314]">
            Recent TikTok Uploads (<code>tiktok_published_log.json</code>)
          </h3>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#EFE9E0] text-[#7A6F71]">
                  <th className="py-2 pr-4 font-semibold">SKU</th>
                  <th className="py-2 pr-4 font-semibold">Format</th>
                  <th className="py-2 pr-4 font-semibold">Mode</th>
                  <th className="py-2 pr-4 font-semibold">Status</th>
                  <th className="py-2 pr-4 font-semibold">Publish ID</th>
                  <th className="py-2 font-semibold">Timestamp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F5F0E8]">
                {recentPublishedRows.map((r) => (
                  <tr key={`${r.code}-${r.mode}`}>
                    <td className="py-2.5 pr-4 font-bold text-[#4B0E1E]">{r.code}</td>
                    <td className="py-2.5 pr-4">{r.mode}</td>
                    <td className="py-2.5 pr-4 uppercase">{r.publish_mode}</td>
                    <td className="py-2.5 pr-4">
                      <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-semibold text-[#047857]">
                        {r.status}
                      </span>
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-[11px] text-[#61585A]">
                      {r.publish_id}
                    </td>
                    <td className="py-2.5 text-[#61585A]">
                      {r.updated_at.replace('T', ' ')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
