import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FEATURED_SIGNATURE_GIFT_IDS,
  GIFT_CATEGORY_TABS,
  getGiftThemeMeta,
  MASTER_GIFT_CATALOG_66,
  type GiftFilterTab,
} from '../data/giftArtworks';
import {
  endCloudLiveStream,
  fetchActiveLiveStreams,
  fetchLiveMessages,
  likeLiveStreamCloud,
  sendLiveChatMessage,
  sendLiveGiftCloud,
  startCloudLiveStream,
  subscribeToLiveRoom,
} from '../services/liveService';
import type { GiftItem, Identity, LiveMessageItem, LiveStreamItem } from '../types/social';
import { Gift3DArtwork, Star3D } from './Gift3DVisual';
import type { ActiveGiftBurst } from './GiftBurstOverlay';
import {
  CloseIcon,
  EyeIcon,
  GiftIcon,
  HeartIcon,
  ShareIcon,
  VerifiedBadge,
} from './Icons';

interface LiveStreamsViewProps {
  activeIdentity: Identity;
  cloudUserId: string | null;
  isCloudSession: boolean;
  starsBalance: number;
  giftCatalog: GiftItem[];
  onStarsBalanceUpdate: (nextBalance: number) => void;
  onTriggerLiveBurst: (burst: Omit<ActiveGiftBurst, 'burstKey'>) => void;
  onNotify: (msg: string) => void;
}

interface FloatingHeart {
  id: number;
  offsetX: number;
  color: string;
}

interface GiftBannerItem {
  id: string;
  senderName: string;
  giftId: string;
  giftName: string;
  stars: number;
  combo: number;
}

const LIVE_CATEGORIES = ['عام', 'تحديات PK', 'موسيقى', 'دردشة', 'ألعاب', 'أخبار وتقنية'];
const HEART_COLORS = ['#FF3040', '#F59E0B', '#1877F2', '#10B981', '#EC4899'];

export const LiveStreamsView: React.FC<LiveStreamsViewProps> = ({
  activeIdentity,
  cloudUserId,
  isCloudSession,
  starsBalance,
  giftCatalog,
  onStarsBalanceUpdate,
  onTriggerLiveBurst,
  onNotify,
}) => {
  const [streams, setStreams] = useState<LiveStreamItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeRoom, setActiveRoom] = useState<LiveStreamItem | null>(null);
  const [isHosting, setIsHosting] = useState(false);

  // Go Live composer
  const [showGoLiveModal, setShowGoLiveModal] = useState(false);
  const [liveTitle, setLiveTitle] = useState('');
  const [liveCategory, setLiveCategory] = useState('عام');
  const [startingLive, setStartingLive] = useState(false);

  // Camera stream for live host preview
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [micMuted, setMicMuted] = useState(false);

  // Room messages, banners, hearts, gift tray
  const [messages, setMessages] = useState<LiveMessageItem[]>([]);
  const [chatDraft, setChatDraft] = useState('');
  const [sendingChat, setSendingChat] = useState(false);
  const [floatingHearts, setFloatingHearts] = useState<FloatingHeart[]>([]);
  const [giftBanners, setGiftBanners] = useState<GiftBannerItem[]>([]);
  const [trayOpen, setTrayOpen] = useState(false);
  const [giftFilter, setGiftFilter] = useState<GiftFilterTab>('featured');
  const [lastComboGift, setLastComboGift] = useState<{ gift: GiftItem; combo: number } | null>(null);
  const comboTimerRef = useRef<number | null>(null);
  const chatScrollRef = useRef<HTMLDivElement | null>(null);

  const gifts = useMemo(() => {
    const map = new Map<string, GiftItem>();
    for (const g of MASTER_GIFT_CATALOG_66) map.set(g.id, g);
    for (const g of giftCatalog) {
      if (map.has(g.id)) map.set(g.id, { ...map.get(g.id)!, ...g });
    }
    return Array.from(map.values()).sort((a, b) => a.starsCost - b.starsCost);
  }, [giftCatalog]);

  const filteredGifts = useMemo(() => {
    if (giftFilter === 'featured') return gifts.filter((g) => FEATURED_SIGNATURE_GIFT_IDS.has(g.id));
    if (giftFilter === 'all') return gifts;
    return gifts.filter((g) => getGiftThemeMeta(g.id).category === giftFilter);
  }, [giftFilter, gifts]);

  const loadStreams = useCallback(async () => {
    setLoading(true);
    const list = await fetchActiveLiveStreams();
    setStreams(list);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    void fetchActiveLiveStreams().then((list) => {
      if (!active) return;
      setStreams(list);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const stopCamera = useCallback(() => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => t.stop());
      mediaStreamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  const startCamera = useCallback(async () => {
    try {
      if (!navigator.mediaDevices?.getUserMedia) return;
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 720 }, height: { ideal: 1280 } },
        audio: true,
      });
      mediaStreamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        void videoRef.current.play().catch(() => {});
      }
    } catch {
      onNotify('تعذر الوصول إلى الكاميرا — يمكنك متابعة البث وتجربة الهدايا مباشرة');
    }
  }, [onNotify]);

  useEffect(() => {
    if (cameraActive && videoRef.current && mediaStreamRef.current) {
      videoRef.current.srcObject = mediaStreamRef.current;
      void videoRef.current.play().catch(() => {});
    }
  }, [cameraActive, activeRoom]);

  useEffect(() => {
    return () => {
      stopCamera();
      if (comboTimerRef.current) window.clearTimeout(comboTimerRef.current);
    };
  }, [stopCamera]);

  const pushGiftBanner = useCallback((banner: GiftBannerItem) => {
    setGiftBanners((prev) => [...prev.slice(-2), banner]);
    window.setTimeout(() => {
      setGiftBanners((prev) => prev.filter((b) => b.id !== banner.id));
    }, 4200);
  }, []);

  // Subscribe to Realtime chat & incoming gift explosions for ALL viewers inside activeRoom
  useEffect(() => {
    if (!activeRoom || !activeRoom.isCloud) return;
    let alive = true;
    void fetchLiveMessages(activeRoom.id).then((rows) => {
      if (alive) setMessages(rows);
    });

    const unsub = subscribeToLiveRoom(activeRoom.id, {
      onMessage: (msg) => {
        setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev.slice(-59), msg]));
        if (msg.messageType === 'gift' && msg.giftId && msg.giftName) {
          pushGiftBanner({
            id: msg.id,
            senderName: msg.senderName,
            giftId: msg.giftId,
            giftName: msg.giftName,
            stars: msg.giftStars || 0,
            combo: msg.comboCount || 1,
          });
          // Trigger synchronized TikTok LIVE full-screen explosion for everyone watching!
          if (msg.senderId !== cloudUserId) {
            onTriggerLiveBurst({
              giftId: msg.giftId,
              giftName: msg.giftName,
              starsCost: msg.giftStars || 0,
              senderName: msg.senderName,
              targetName: activeRoom.hostName,
              combo: msg.comboCount || 1,
              liveOverlayMode: true,
            });
          }
        }
      },
      onStreamUpdate: (updated) => {
        setActiveRoom((curr) => (curr && curr.id === updated.id ? updated : curr));
        if (updated.status === 'ended') {
          onNotify('انتهى البث المباشر الآن');
        }
      },
    });

    return () => {
      alive = false;
      unsub();
    };
  }, [activeRoom, cloudUserId, onNotify, onTriggerLiveBurst, pushGiftBanner]);

  useEffect(() => {
    if (chatScrollRef.current) {
      chatScrollRef.current.scrollTop = chatScrollRef.current.scrollHeight;
    }
  }, [messages.length]);

  const spawnFloatingHeart = () => {
    const id = Date.now() + Math.random();
    const offsetX = Math.round((Math.random() - 0.5) * 64);
    const color = HEART_COLORS[Math.floor(Math.random() * HEART_COLORS.length)];
    setFloatingHearts((prev) => [...prev.slice(-14), { id, offsetX, color }]);
    window.setTimeout(() => {
      setFloatingHearts((prev) => prev.filter((h) => h.id !== id));
    }, 1500);
  };

  const handleLikeTap = () => {
    spawnFloatingHeart();
    if (!activeRoom) return;
    setActiveRoom((curr) => (curr ? { ...curr, likesCount: curr.likesCount + 1 } : curr));
    if (activeRoom.isCloud && isCloudSession) {
      void likeLiveStreamCloud(activeRoom.id, 1);
    }
  };

  const handleStartLive = async () => {
    if (startingLive) return;
    setStartingLive(true);
    try {
      const title = liveTitle.trim() || `بث مباشر مع ${activeIdentity.name}`;
      if (isCloudSession && cloudUserId) {
        const res = await startCloudLiveStream({
          hostId: cloudUserId,
          hostName: activeIdentity.name,
          hostHandle: activeIdentity.handle,
          hostAvatar: activeIdentity.avatar,
          hostVerified: activeIdentity.verified,
          title,
          category: liveCategory,
        });
        if (res.error || !res.stream) {
          onNotify(res.error || 'تعذر تشغيل البث المباشر.');
          return;
        }
        setStreams((prev) => [res.stream!, ...prev]);
        setActiveRoom(res.stream);
      } else {
        const localRoom: LiveStreamItem = {
          id: `local-live-${Date.now()}`,
          hostId: activeIdentity.id,
          hostName: activeIdentity.name,
          hostHandle: activeIdentity.handle,
          hostAvatar: activeIdentity.avatar,
          hostVerified: activeIdentity.verified,
          title,
          category: liveCategory,
          coverUrl: activeIdentity.avatar,
          status: 'live',
          viewerCount: 1,
          likesCount: 0,
          totalStarsEarned: 0,
          startedAt: new Date().toISOString(),
          isCloud: false,
        };
        setActiveRoom(localRoom);
      }

      setIsHosting(true);
      setShowGoLiveModal(false);
      setLiveTitle('');
      setMessages([
        {
          id: `sys-${Date.now()}`,
          streamId: 'live',
          senderId: activeIdentity.id,
          senderName: 'إيجي غرام لايف',
          senderAvatar: activeIdentity.avatar,
          messageType: 'join',
          body: 'بدأ البث المباشر الآن — جرّب إرسال لامبورجيني أو أسد ذهبي أو تنين لمشاهدة الدخول والانفجارات 3D!',
          createdAt: new Date().toISOString(),
        },
      ]);
      await startCamera();
    } finally {
      setStartingLive(false);
    }
  };

  const handleCloseRoom = async () => {
    const closing = activeRoom;
    stopCamera();
    setActiveRoom(null);
    setTrayOpen(false);
    if (isHosting && closing?.isCloud) {
      await endCloudLiveStream(closing.id);
      setStreams((prev) => prev.filter((s) => s.id !== closing.id));
    }
    setIsHosting(false);
  };

  const handleSendChat = async (e: React.FormEvent) => {
    e.preventDefault();
    const clean = chatDraft.trim();
    if (!clean || !activeRoom || sendingChat) return;
    setSendingChat(true);
    setChatDraft('');
    try {
      if (activeRoom.isCloud && isCloudSession && cloudUserId) {
        const res = await sendLiveChatMessage({
          streamId: activeRoom.id,
          senderId: cloudUserId,
          senderName: activeIdentity.name,
          senderAvatar: activeIdentity.avatar,
          body: clean,
        });
        if (res.message) {
          setMessages((prev) =>
            prev.some((m) => m.id === res.message!.id) ? prev : [...prev.slice(-59), res.message!]
          );
        } else if (res.error) {
          onNotify(res.error);
        }
      } else {
        setMessages((prev) => [
          ...prev.slice(-59),
          {
            id: `chat-${Date.now()}`,
            streamId: activeRoom.id,
            senderId: activeIdentity.id,
            senderName: activeIdentity.name,
            senderAvatar: activeIdentity.avatar,
            messageType: 'chat',
            body: clean,
            createdAt: new Date().toISOString(),
          },
        ]);
      }
    } finally {
      setSendingChat(false);
    }
  };

  const handleSendLiveGift = async (gift: GiftItem, isPreviewDemo = false) => {
    if (!activeRoom) return;
    const nextCombo =
      lastComboGift && lastComboGift.gift.id === gift.id ? lastComboGift.combo + 1 : 1;

    if (!isPreviewDemo) {
      if (starsBalance < gift.starsCost) {
        onNotify(`رصيدك لا يكفي (${gift.starsCost.toLocaleString('en-US')} ★) — اضغط «معاينة 3D» لتجربة الدخول والانفجارات مجاناً!`);
        return;
      }

      if (activeRoom.isCloud && isCloudSession && cloudUserId) {
        const res = await sendLiveGiftCloud({
          streamId: activeRoom.id,
          giftId: gift.id,
          comboCount: nextCombo,
        });
        if (!res.ok) {
          onNotify(res.error || 'تعذر إرسال الهدية في البث.');
          return;
        }
        if (typeof res.starsBalance === 'number') onStarsBalanceUpdate(res.starsBalance);
        if (typeof res.totalStarsEarned === 'number') {
          setActiveRoom((curr) => (curr ? { ...curr, totalStarsEarned: res.totalStarsEarned! } : curr));
        }
      } else {
        onStarsBalanceUpdate(Math.max(0, starsBalance - gift.starsCost));
        setActiveRoom((curr) =>
          curr ? { ...curr, totalStarsEarned: curr.totalStarsEarned + gift.starsCost } : curr
        );
      }
    }

    setLastComboGift({ gift, combo: nextCombo });
    if (comboTimerRef.current) window.clearTimeout(comboTimerRef.current);
    comboTimerRef.current = window.setTimeout(() => setLastComboGift(null), 6500);

    pushGiftBanner({
      id: `banner-${Date.now()}-${Math.random()}`,
      senderName: activeIdentity.name,
      giftId: gift.id,
      giftName: gift.name,
      stars: gift.starsCost,
      combo: nextCombo,
    });

    if (!activeRoom.isCloud || isPreviewDemo) {
      setMessages((prev) => [
        ...prev.slice(-59),
        {
          id: `lg-${Date.now()}`,
          streamId: activeRoom.id,
          senderId: activeIdentity.id,
          senderName: activeIdentity.name,
          senderAvatar: activeIdentity.avatar,
          messageType: 'gift',
          body: `${isPreviewDemo ? 'معاينة 3D:' : 'أرسل'} ${gift.name} (${gift.starsCost.toLocaleString('en-US')} ★)`,
          giftId: gift.id,
          giftName: gift.name,
          giftStars: gift.starsCost,
          comboCount: nextCombo,
          createdAt: new Date().toISOString(),
        },
      ]);
    }

    setTrayOpen(false);
    // Launch Full-Screen TikTok LIVE Physics Explosions directly OVER the Live Stream!
    onTriggerLiveBurst({
      giftId: gift.id,
      giftName: gift.name,
      starsCost: gift.starsCost,
      senderName: activeIdentity.name,
      targetName: activeRoom.hostName,
      combo: nextCombo,
      isPreviewOnly: isPreviewDemo,
      liveOverlayMode: true,
    });
  };

  // Spotlight quick-demo gifts so founder can test Ferrari / Lamborghini / Golden Lion / Dragon / Galaxy in 1 click!
  const spotlightVfxGifts = useMemo(
    () =>
      [
        'gift-mythic-phoenix',
        'gift-royal-emerald',
        'gift-imperial-palace',
        'gift-lamborghini-svj',
        'gift-ferrari-gt',
        'gift-golden-lion',
        'gift-pharaoh-chariot',
        'gift-arabian-horse',
        'gift-golden-dragon',
        'gift-space-rocket',
      ]
        .map((id) => gifts.find((g) => g.id === id))
        .filter((g): g is GiftItem => Boolean(g)),
    [gifts]
  );

  // ==================== FULL-SCREEN TIKTOK LIVE CINEMA ROOM ====================
  if (activeRoom) {
    return (
      <div className="live-room-backdrop">
        <div className="live-room-stage">
          {/* Live Camera Stream (for Host) OR Rich Dark Stage for Viewers */}
          {cameraActive ? (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="live-room-video"
            />
          ) : (
            <div className="live-room-fallback-bg">
              <img src={activeRoom.coverUrl || activeRoom.hostAvatar} alt="" className="live-room-blur-bg" />
              <div className="live-room-host-center">
                <img
                  src={activeRoom.hostAvatar}
                  alt={activeRoom.hostName}
                  className="avatar-circle"
                  style={{ width: 92, height: 92, border: '3px solid #FF3040' }}
                />
                <div style={{ fontSize: 18, fontWeight: 800, color: '#FFFFFF', marginTop: 12 }}>
                  {activeRoom.hostName}
                </div>
                <div style={{ fontSize: 13, color: 'rgba(255,255,255,0.78)', marginTop: 4 }}>
                  {activeRoom.title}
                </div>
              </div>
            </div>
          )}

          {/* Top Floating HUD */}
          <div className="live-hud-top">
            <div className="live-host-pill">
              <img
                src={activeRoom.hostAvatar}
                alt={activeRoom.hostName}
                className="avatar-circle"
                style={{ width: 34, height: 34 }}
              />
              <div style={{ minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 13, fontWeight: 700, color: '#FFFFFF' }}>
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 120 }}>
                    {activeRoom.hostName}
                  </span>
                  {activeRoom.hostVerified ? <VerifiedBadge size={13} /> : null}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: 'rgba(255,255,255,0.82)' }}>
                  <Star3D size={12} />
                  <span className="tabular-nums">{activeRoom.totalStarsEarned.toLocaleString('en-US')}</span>
                  <span>·</span>
                  <span className="tabular-nums">{activeRoom.likesCount.toLocaleString('en-US')} ♥</span>
                </div>
              </div>
              <span className="live-badge-pulse">LIVE</span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <span className="live-viewers-pill">
                <EyeIcon size={14} />
                <span className="tabular-nums">{activeRoom.viewerCount}</span>
              </span>
              {isHosting ? (
                <button
                  type="button"
                  className="live-glass-btn"
                  onClick={() => {
                    const next = !micMuted;
                    setMicMuted(next);
                    mediaStreamRef.current?.getAudioTracks().forEach((t) => {
                      t.enabled = !next;
                    });
                  }}
                  title={micMuted ? 'تشغيل الصوت' : 'كتم الصوت'}
                >
                  {micMuted ? '🔇' : '🎙️'}
                </button>
              ) : null}
              <button
                type="button"
                className="live-glass-btn"
                onClick={() => void handleCloseRoom()}
                aria-label="إنهاء ومغادرة البث"
              >
                <CloseIcon size={18} />
              </button>
            </div>
          </div>

          {/* Incoming TikTok LIVE Combo Gift Banners */}
          <div className="live-gift-banners-stack">
            {giftBanners.map((b) => (
              <div key={b.id} className="live-gift-combo-pill">
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 800, color: '#FFFFFF', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {b.senderName}
                  </div>
                  <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.85)' }}>
                    أرسل {b.giftName}
                  </div>
                </div>
                <Gift3DArtwork giftId={b.giftId} giftName={b.giftName} size={46} />
                <span className="live-combo-x tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                  ×{b.combo}
                </span>
              </div>
            ))}
          </div>

          {/* Floating Hearts Column */}
          <div className="live-hearts-layer" aria-hidden="true">
            {floatingHearts.map((h) => (
              <span
                key={h.id}
                className="live-floating-heart"
                style={{ transform: `translateX(${h.offsetX}px)`, color: h.color }}
              >
                ♥
              </span>
            ))}
          </div>

          {/* Bottom Scrim: Quick 1-Click 3D Explosion Demo Bar + Live Chat + Controls */}
          <div className="live-hud-bottom">
            {/* Floating Live Chat Feed */}
            <div ref={chatScrollRef} className="live-chat-scroll">
              {messages.map((m) => (
                <div
                  key={m.id}
                  className={`live-chat-bubble ${m.messageType === 'gift' ? 'is-gift-msg' : m.messageType === 'join' ? 'is-system-msg' : ''}`}
                >
                  <strong style={{ marginInlineEnd: 6 }}>{m.senderName}:</strong>
                  <span>{m.body}</span>
                </div>
              ))}
            </div>

            {/* Instant 1-Tap VIP Car/Lion Explosion Strip */}
            <div className="live-quick-vfx-strip">
              {spotlightVfxGifts.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className="live-quick-vfx-chip"
                  onClick={() => void handleSendLiveGift(g, starsBalance < g.starsCost)}
                  title={starsBalance >= g.starsCost ? `إرسال ${g.name}` : `معاينة دخول ${g.name} 3D`}
                >
                  <Gift3DArtwork giftId={g.id} giftName={g.name} size={28} />
                  <span>{g.name}</span>
                </button>
              ))}
            </div>

            {/* Chat Input + Gift Tray + Heart + Combo Resend */}
            <div className="live-bottom-controls">
              <form className="live-chat-form" onSubmit={(e) => void handleSendChat(e)}>
                <input
                  type="text"
                  className="live-chat-input"
                  placeholder="أضف تعليقاً في البث المباشر..."
                  value={chatDraft}
                  onChange={(e) => setChatDraft(e.target.value)}
                />
                {chatDraft.trim() ? (
                  <button type="submit" className="live-chat-send" disabled={sendingChat}>
                    <ShareIcon size={15} />
                  </button>
                ) : null}
              </form>

              {lastComboGift ? (
                <button
                  type="button"
                  className="live-combo-resend-btn"
                  onClick={() => void handleSendLiveGift(lastComboGift.gift, starsBalance < lastComboGift.gift.starsCost)}
                >
                  <Gift3DArtwork giftId={lastComboGift.gift.id} size={26} />
                  <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>×{lastComboGift.combo + 1}</span>
                </button>
              ) : null}

              <button
                type="button"
                className="live-action-circle is-gift"
                onClick={() => setTrayOpen(true)}
                aria-label="خزنة الـ 71 هدية 3D"
                title="إرسال هدية 3D (71 هدية متحركة)"
              >
                <GiftIcon size={20} />
              </button>

              <button
                type="button"
                className="live-action-circle is-heart"
                onClick={handleLikeTap}
                aria-label="إعجاب بالبث"
              >
                <HeartIcon size={20} active />
              </button>
            </div>
          </div>

          {/* Slide-up 66-Gift Live Drawer inside the Room */}
          {trayOpen ? (
            <div className="live-tray-backdrop" onClick={() => setTrayOpen(false)}>
              <div className="live-tray-sheet" onClick={(e) => e.stopPropagation()}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <strong style={{ fontSize: 15, color: '#FFFFFF' }}>هدايا البث المباشر (71 هدية 3D)</strong>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 12, color: 'rgba(255,255,255,0.85)', background: 'rgba(255,255,255,0.12)', padding: '3px 9px', borderRadius: 999 }}>
                      <Star3D size={13} />
                      <span className="tabular-nums">{starsBalance.toLocaleString('en-US')}</span>
                    </span>
                  </div>
                  <button type="button" className="live-glass-btn" onClick={() => setTrayOpen(false)}>
                    <CloseIcon size={16} />
                  </button>
                </div>

                <div className="gift-vault-tabs" style={{ padding: '0 0 8px' }}>
                  {GIFT_CATEGORY_TABS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      className={`gift-vault-tab ${giftFilter === t.id ? 'is-active' : ''}`}
                      onClick={() => setGiftFilter(t.id)}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="live-tray-grid">
                  {filteredGifts.map((gift) => {
                    const affordable = starsBalance >= gift.starsCost;
                    return (
                      <div key={gift.id} className="live-tray-card">
                        <div
                          style={{ cursor: 'pointer', width: '100%' }}
                          onClick={() => void handleSendLiveGift(gift, !affordable)}
                        >
                          <Gift3DArtwork giftId={gift.id} giftName={gift.name} fillCard />
                        </div>
                        <div className="live-tray-name">{gift.name}</div>
                        <button
                          type="button"
                          className="live-tray-send-btn"
                          onClick={() => void handleSendLiveGift(gift, !affordable)}
                        >
                          <Star3D size={12} />
                          <span className="tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                            {gift.starsCost.toLocaleString('en-US')}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    );
  }

  // ==================== EGYGRAM LIVE HUB (LOBBY) ====================
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {/* Hero Banner: Go Live Now + Live 3D Gifts Stage */}
      <div className="metric-card" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="live-badge-pulse">LIVE</span>
              <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>إيجي غرام لايف · البث المباشر والهدايا 3D</h2>
            </div>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
              ابدأ بثك المباشر الآن وتلقَّ 71 هدية 3D بحركة داخلية حية ودخول سينمائي وانفجارات فورية فوق الكاميرا (عنقاء بأجنحة مشتعلة، زمردة ملكية، قصر إمبراطوري، سيارات خارقة، أسد ذهبي وعربة فرعونية).
            </p>
          </div>
          <button
            type="button"
            className="btn-primary"
            style={{ background: '#FF3040', color: '#FFFFFF', border: 'none', padding: '11px 22px', fontSize: 14 }}
            onClick={() => setShowGoLiveModal(true)}
          >
            ابدأ بث مباشر الآن
          </button>
        </div>

        {/* Interactive 3D Live Explosion Showcase Row */}
        <div style={{ borderTop: '1px solid var(--border-hairline)', paddingTop: 12 }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 10 }}>
            جرّب دخول الهدايا بالانفجارات والأصوات 3D الآن بضغطة واحدة:
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(112px, 1fr))', gap: 10 }}>
            {spotlightVfxGifts.map((gift) => (
              <button
                key={gift.id}
                type="button"
                className="gift-3d-card"
                onClick={() =>
                  onTriggerLiveBurst({
                    giftId: gift.id,
                    giftName: gift.name,
                    starsCost: gift.starsCost,
                    senderName: activeIdentity.name,
                    targetName: activeIdentity.name,
                    combo: 1,
                    isPreviewOnly: true,
                  })
                }
              >
                <div className="gift-3d-artwork-stage">
                  <Gift3DArtwork giftId={gift.id} giftName={gift.name} fillCard interactiveTilt />
                </div>
                <div className="gift-3d-card-name">{gift.name}</div>
                <span className="gift-price-btn" style={{ fontSize: 11.5, padding: '5px 8px' }}>
                  <Star3D size={13} />
                  <span className="tabular-nums" dir="ltr" style={{ unicodeBidi: 'isolate' }}>
                    {gift.starsCost.toLocaleString('en-US')}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Active Live Streams Grid */}
      <div className="metric-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
          <strong style={{ fontSize: 15 }}>الغرف المباشرة النشطة الآن ({streams.length})</strong>
          <button type="button" className="btn-secondary" style={{ fontSize: 12, padding: '6px 12px' }} onClick={() => void loadStreams()}>
            تحديث
          </button>
        </div>

        {loading ? (
          <div style={{ padding: 28, textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13 }}>
            جارٍ البحث عن البثوث المباشرة النشطة...
          </div>
        ) : streams.length === 0 ? (
          <div style={{ padding: 34, textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <div style={{ fontSize: 15, fontWeight: 700 }}>لا توجد بثوث مباشرة أخرى في هذه اللحظة</div>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', maxWidth: 380 }}>
              كن أول من يفتح بثاً مباشراً على إيجي غرام وجرّب إرسال السيارات والأسد الذهبي فوق الكاميرا الحية!
            </div>
            <button
              type="button"
              className="btn-primary"
              style={{ marginTop: 4 }}
              onClick={() => setShowGoLiveModal(true)}
            >
              افتح غرفتك المباشرة الآن
            </button>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))', gap: 12 }}>
            {streams.map((st) => (
              <button
                key={st.id}
                type="button"
                className="live-lobby-card"
                onClick={() => {
                  setIsHosting(st.hostId === cloudUserId);
                  setActiveRoom(st);
                }}
              >
                <img src={st.coverUrl || st.hostAvatar} alt={st.title} className="live-lobby-cover" />
                <div className="live-lobby-overlay">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="live-badge-pulse">LIVE</span>
                    <span className="live-viewers-pill">
                      <EyeIcon size={12} />
                      <span>{st.viewerCount}</span>
                    </span>
                  </div>
                  <div style={{ textAlign: 'start' }}>
                    <div style={{ fontSize: 14, fontWeight: 800, color: '#FFFFFF' }}>{st.title}</div>
                    <div style={{ fontSize: 12, color: 'rgba(255,255,255,0.84)', marginTop: 3 }}>
                      {st.hostName} · {st.category}
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Go Live Setup Modal */}
      {showGoLiveModal ? (
        <div className="modal-backdrop" onClick={() => setShowGoLiveModal(false)} role="dialog" aria-modal="true">
          <div className="modal-card" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-head">
              <strong>إعداد البث المباشر (Egygram LIVE)</strong>
              <button className="icon-btn" onClick={() => setShowGoLiveModal(false)} aria-label="إغلاق">
                <CloseIcon size={18} />
              </button>
            </div>
            <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <label className="form-label">عنوان البث المباشر</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="مثال: دردشة مباشرة وتحدي الهدايا 3D 🔥"
                  value={liveTitle}
                  onChange={(e) => setLiveTitle(e.target.value)}
                />
              </div>
              <div>
                <label className="form-label">تصنيف البث</label>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {LIVE_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`gift-vault-tab ${liveCategory === cat ? 'is-active' : ''}`}
                      onClick={() => setLiveCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                className="btn-primary"
                disabled={startingLive}
                style={{ width: '100%', background: '#FF3040', color: '#FFFFFF', border: 'none', padding: '12px' }}
                onClick={() => void handleStartLive()}
              >
                {startingLive ? 'جارٍ تشغيل البث المباشر...' : 'انطلاق البث المباشر (Go Live)'}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
};
