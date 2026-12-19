import React, { useMemo, useState } from 'react';
import { formatDistanceBucket } from '../services/nearbyService';
import type {
  NearbyPersonItem,
  NearbyPrivacyState,
  NearbyRadiusMeters,
} from '../types/social';
import {
  LocationPinIcon,
  MessagesIcon,
  RefreshIcon,
  ShieldCheckIcon,
  TimerIcon,
  VerifiedBadge,
} from './Icons';

interface NearbyRadarViewProps {
  myAvatar: string;
  myName: string;
  nearbyState: NearbyPrivacyState;
  nearbyPeople: NearbyPersonItem[];
  isLoadingGps?: boolean;
  onUpdateNearbyState: (patch: Partial<NearbyPrivacyState>) => void;
  onRefreshGps: () => void;
  onToggleFollowNearby: (personId: string) => void;
  onMessageNearby: (person: NearbyPersonItem) => void;
}

const RADIUS_OPTIONS: { value: NearbyRadiusMeters; label: string }[] = [
  { value: 100, label: '100 م' },
  { value: 500, label: '500 م' },
  { value: 1000, label: '1 كم' },
];

export const NearbyRadarView: React.FC<NearbyRadarViewProps> = ({
  myAvatar,
  myName,
  nearbyState,
  nearbyPeople,
  isLoadingGps = false,
  onUpdateNearbyState,
  onRefreshGps,
  onToggleFollowNearby,
  onMessageNearby,
}) => {
  const [selectedPersonId, setSelectedPersonId] = useState<string | null>(null);

  const visiblePeople = useMemo(() => {
    return nearbyPeople
      .filter((p) => p.distanceMeters <= nearbyState.radiusM)
      .sort((a, b) => a.distanceMeters - b.distanceMeters);
  }, [nearbyPeople, nearbyState.radiusM]);

  const counts = useMemo(
    () => ({
      100: nearbyPeople.filter((p) => p.distanceMeters <= 100).length,
      500: nearbyPeople.filter((p) => p.distanceMeters <= 500).length,
      1000: nearbyPeople.filter((p) => p.distanceMeters <= 1000).length,
    }),
    [nearbyPeople]
  );

  const getPinPosition = (person: NearbyPersonItem) => {
    const maxR = nearbyState.radiusM;
    const normDist = Math.min(0.92, Math.max(0.28, person.distanceMeters / maxR));
    const rad = (person.angleDeg * Math.PI) / 180;
    const radiusPct = normDist * 44; // max 44% from center inside radar disc
    const leftPct = 50 + Math.cos(rad) * radiusPct;
    const topPct = 50 + Math.sin(rad) * radiusPct;
    return { left: `${leftPct}%`, top: `${topPct}%` };
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Explicit Opt-In Privacy Control Card */}
      <div className="metric-card nearby-optin-card">
        <div className="nearby-optin-head">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 11, flex: 1, minWidth: 0 }}>
            <div className={`nearby-icon-badge ${nearbyState.discoverable ? 'is-on' : ''}`}>
              <LocationPinIcon size={20} active={nearbyState.discoverable} />
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h2 style={{ fontSize: 16, fontWeight: 700, margin: 0, lineHeight: 1.35 }}>
                هل ترغب أن يعثر عليك الأشخاص القريبون منك؟
              </h2>
              <p style={{ fontSize: 12.5, color: 'var(--text-secondary)', margin: '4px 0 0', lineHeight: 1.48 }}>
                {nearbyState.discoverable
                  ? `ملفك ظاهر الآن فقط ضمن نطاق ${RADIUS_OPTIONS.find((r) => r.value === nearbyState.radiusM)?.label} وبمسافة تقريبية لحماية خصوصيتك.`
                  : 'وضع الإخفاء مفعّل — ملفك مخفي تماماً ولا يظهر لأي شخص قريب حتى تقوم بالتفعيل بنفسك.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={nearbyState.discoverable}
            aria-label="تفعيل ظهور ملفك للأشخاص القريبين"
            className={`toggle-switch ${nearbyState.discoverable ? 'is-on' : ''}`}
            onClick={() => onUpdateNearbyState({ discoverable: !nearbyState.discoverable })}
          >
            <span className="toggle-knob" />
          </button>
        </div>

        {/* Privacy Assurance Strip */}
        <div className="nearby-privacy-strip">
          <ShieldCheckIcon size={15} />
          <span>
            حماية الخصوصية التامة: لا نُشارك موقعك الجغرافي الدقيق أبداً — يعرض التطبيق المسافة التقريبية فقط ويسمح بالإخفاء التلقائي.
          </span>
        </div>

        {/* Controls Grid */}
        <div className="nearby-controls-grid">
          <div className="nearby-control-block">
            <span className="nearby-control-label">نطاق البحث عن القريبين</span>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {RADIUS_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  className={`mood-chip ${nearbyState.radiusM === opt.value ? 'is-active' : ''}`}
                  onClick={() => onUpdateNearbyState({ radiusM: opt.value })}
                >
                  {opt.label}{' '}
                  <span className="tabular-nums" style={{ opacity: 0.72, marginInlineStart: 2 }}>
                    ({counts[opt.value]})
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="nearby-control-block">
            <span className="nearby-control-label">
              <TimerIcon size={12} /> الإخفاء التلقائي
            </span>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {(
                [
                  { v: 1 as const, l: 'ساعة' },
                  { v: 3 as const, l: '3 ساعات' },
                  { v: 0 as const, l: 'حتى الإيقاف' },
                ] as const
              ).map((d) => (
                <button
                  key={d.v}
                  type="button"
                  className={`topic-pill ${nearbyState.durationHours === d.v ? 'is-active' : ''}`}
                  onClick={() => onUpdateNearbyState({ durationHours: d.v })}
                >
                  {d.l}
                </button>
              ))}
            </div>
          </div>

          <div className="nearby-control-block">
            <span className="nearby-control-label">من يمكنه العثور عليّ؟</span>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`topic-pill ${nearbyState.visibility === 'everyone' ? 'is-active' : ''}`}
                onClick={() => onUpdateNearbyState({ visibility: 'everyone' })}
              >
                الجميع
              </button>
              <button
                type="button"
                className={`topic-pill ${nearbyState.visibility === 'followers_only' ? 'is-active' : ''}`}
                onClick={() => onUpdateNearbyState({ visibility: 'followers_only' })}
              >
                المتابَعون فقط
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Concentric Minimalist Radar Visualization */}
      {nearbyState.discoverable ? (
        <>
          <div className="metric-card nearby-radar-card">
            <div className="nearby-radar-head">
              <div>
                <strong style={{ fontSize: 14.5 }}>
                  الأشخاص القريبون ضمن {RADIUS_OPTIONS.find((r) => r.value === nearbyState.radiusM)?.label}
                </strong>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 2 }}>
                  {nearbyState.areaLabel || 'المنطقة الحالية'} ·{' '}
                  <span className="tabular-nums">{visiblePeople.length}</span> عضو مسجّل ومُفعّل للظهور
                </div>
              </div>
              <button
                type="button"
                className="btn-secondary"
                style={{ fontSize: 12, padding: '6px 11px' }}
                disabled={isLoadingGps}
                onClick={onRefreshGps}
              >
                <RefreshIcon size={14} />
                <span>{isLoadingGps ? 'جاري التحديد...' : 'تحديث موقعي'}</span>
              </button>
            </div>

            <div className="nearby-radar-stage" aria-label="رادار الأشخاص القريبين">
              <div className="nearby-ring ring-outer">
                <span className="nearby-ring-label">{RADIUS_OPTIONS.find((r) => r.value === nearbyState.radiusM)?.label}</span>
              </div>
              <div className="nearby-ring ring-mid" />
              <div className="nearby-ring ring-inner" />
              <div className="nearby-pulse-wave" aria-hidden="true" />

              {/* Center You Avatar */}
              <div className="nearby-center-me" title={`${myName} (أنت)`}>
                <img src={myAvatar} alt={myName} className="avatar-circle" width={42} height={42} />
              </div>

              {/* Nearby Member Pins */}
              {visiblePeople.map((person) => {
                const pos = getPinPosition(person);
                const isSelected = selectedPersonId === person.id;
                return (
                  <button
                    key={person.id}
                    type="button"
                    className={`nearby-pin ${isSelected ? 'is-selected' : ''}`}
                    style={pos}
                    onClick={() => setSelectedPersonId(person.id)}
                    title={`${person.name} · ${formatDistanceBucket(person.distanceBucketM)}`}
                  >
                    <img src={person.avatar} alt={person.name} className="avatar-circle" width={34} height={34} />
                    <span className="nearby-pin-dist">{formatDistanceBucket(person.distanceBucketM)}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filtered Nearby People Cards */}
          {visiblePeople.length === 0 ? (
            <div className="metric-card" style={{ textAlign: 'center', color: 'var(--text-secondary)', fontSize: 13.5 }}>
              لا يوجد أعضاء مفعّلون للظهور ضمن هذا النطاق حالياً — جرّب توسيع المسافة إلى 500 م أو 1 كم.
            </div>
          ) : (
            <div className="nearby-people-grid">
              {visiblePeople.map((person) => {
                const isSelected = selectedPersonId === person.id;
                return (
                  <div
                    key={person.id}
                    className={`nearby-person-card ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => setSelectedPersonId(person.id)}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <img
                        src={person.avatar}
                        alt={person.name}
                        className="avatar-circle"
                        width={46}
                        height={46}
                        style={{ width: 46, height: 46 }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                          <strong style={{ fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {person.name}
                          </strong>
                          {person.verified && <VerifiedBadge size={13} />}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          <span dir="ltr" style={{ unicodeBidi: 'isolate' }}>@{person.handle}</span>
                          {' · '}
                          <span>{person.lastActiveLabel}</span>
                        </div>
                      </div>
                      <span className="nearby-distance-pill">
                        {formatDistanceBucket(person.distanceBucketM)}
                      </span>
                    </div>

                    <div style={{ fontSize: 12.5, color: 'var(--text-secondary)', lineHeight: 1.42 }}>
                      {person.bio}
                    </div>

                    <div style={{ display: 'flex', gap: 8, marginTop: 'auto' }}>
                      <button
                        type="button"
                        className={person.following ? 'btn-secondary' : 'btn-primary'}
                        style={{ flex: 1, fontSize: 12.5, padding: '6px 10px' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleFollowNearby(person.id);
                        }}
                      >
                        {person.following ? 'متابَع' : 'متابعة'}
                      </button>
                      <button
                        type="button"
                        className="btn-secondary"
                        style={{ flex: 1, fontSize: 12.5, padding: '6px 10px' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onMessageNearby(person);
                        }}
                      >
                        <MessagesIcon size={14} />
                        <span>مراسلة</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <div className="metric-card nearby-paused-box">
          <div className="nearby-icon-badge" style={{ width: 48, height: 48 }}>
            <ShieldCheckIcon size={22} />
          </div>
          <strong style={{ fontSize: 15 }}>ميزة «الأشخاص القريبون» متوقفة لحماية خصوصيتك</strong>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', maxWidth: 420, margin: 0, lineHeight: 1.55 }}>
            بمجرد تفعيل الزر بالأعلى، يمكنك اختيار نطاق المسافة (`100 م` أو `500 م` أو `1 كم`) واكتشاف الأشخاص المسجلين القريبين منك مع إمكانية الإلغاء في أي لحظة.
          </p>
          <button
            type="button"
            className="btn-primary"
            onClick={() => onUpdateNearbyState({ discoverable: true })}
          >
            <LocationPinIcon size={16} />
            <span>تفعيل واكتشاف القريبين مني</span>
          </button>
        </div>
      )}
    </div>
  );
};
