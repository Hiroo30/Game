import React, { useEffect, useMemo, useState } from 'react';
import {
  ACHIEVEMENTS,
  AD_CAMPAIGNS,
  FLOOR_BUILD_CONFIG,
  INITIAL_CONFIG,
  JOB_MAP,
  LEVEL_TITLES,
  ROOM_FACILITIES,
  ROOM_FACILITY_HINTS,
  SHARED_FACILITY_MAP,
  TRAIT_MAP,
} from '../game/data.js';
import {
  computeEffectiveRoomRent,
  computeEffectiveSecurity,
  computeFloorSynergies,
  computeHappinessBreakdown,
  computeMonthlyBillsBreakdown,
  computeMonthlyProjection,
  computeReputationFactors,
  computeRoomReferenceRent,
  computeRoomTier,
  computeTenantHappiness,
  computeTheftRiskPct,
  countTotalOccupiedRooms,
  countTotalUnlockedRooms,
  formatRp,
  formatShortRp,
  gameStore,
  useGameStore,
} from '../game/store.js';
import { ModalFrame } from './ModalFrame.jsx';
import { sfx } from '../audio/sfx.js';

function renderHearts(hearts = 1) {
  const filled = Math.max(0, Math.min(5, Math.round(hearts)));
  return '❤️'.repeat(filled) + '🤍'.repeat(5 - filled);
}

function hashSeed(str = '') {
  let h = 2166136261;
  const s = String(str);
  for (let i = 0; i < s.length; i += 1) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const FEMALE_NAMES = new Set([
  'siti', 'nadia', 'putri', 'ayu', 'laras', 'citra', 'dewi',
  'salsa', 'intan', 'nisa', 'wulan', 'mega', 'rani', 'dinda', 'vina',
]);

export function ChibiAvatar({ name = 'Budi', jobId = '', avatarColor = '#3b82f6', size = 40 }) {
  const h = hashSeed(`${name}::${jobId}`);
  const firstName = String(name).split(' ')[0].toLowerCase();
  const isFemale = FEMALE_NAMES.has(firstName) || (h % 5 === 0 && !firstName);
  const skinTones = ['#f7d9b5', '#eebf92', '#cf955f', '#f4cda5'];
  const hairColors = ['#1f2428', '#3c2415', '#2b1d14', '#4a2e1b', '#1c2530'];
  const hijabColors = ['#2e7a63', '#c85a6e', '#5b6fb8', '#c88c3a', '#7b5a86'];
  const skin = skinTones[h % skinTones.length];
  const hair = hairColors[(h >>> 3) % hairColors.length];
  const shirt = avatarColor || '#3b82f6';
  const hasHijab = isFemale && ((h >>> 6) % 3 === 0);
  const hasGlasses =
    jobId === 'remoteWorker' || jobId === 'student' || jobId === 'medicalIntern' || ((h >>> 8) % 5 === 0);
  const hasLanyard =
    jobId === 'officeWorker' || jobId === 'civilServant' || jobId === 'medicalIntern';
  const hasCap = !hasHijab && (jobId === 'courier' || jobId === 'technician');

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 48"
      aria-hidden="true"
      style={{ flexShrink: 0, display: 'block' }}
    >
      <circle cx="22" cy="24" r="20" fill="#f3f6f4" stroke="#dce5e0" strokeWidth="1.2" />
      {/* Legs & sneakers */}
      <rect x="16.2" y="34.5" width="4.4" height="7.5" rx="2" fill="#334155" stroke="#1d2a26" strokeWidth="1.4" />
      <rect x="23.4" y="34.5" width="4.4" height="7.5" rx="2" fill="#334155" stroke="#1d2a26" strokeWidth="1.4" />
      <ellipse cx="18.4" cy="42.2" rx="2.9" ry="1.6" fill="#ffffff" stroke="#1d2a26" strokeWidth="1.2" />
      <ellipse cx="25.6" cy="42.2" rx="2.9" ry="1.6" fill="#ffffff" stroke="#1d2a26" strokeWidth="1.2" />
      {/* Torso / Outfit */}
      <rect x="12.5" y="22.5" width="19" height="13.5" rx="5.5" fill={shirt} stroke="#1d2a26" strokeWidth="1.6" />
      {/* Collar / Lanyard */}
      <path d="M19 22.8 L22 26.5 L25 22.8" fill="#ffffff" stroke="#1d2a26" strokeWidth="1.1" />
      {hasLanyard && (
        <rect x="20.6" y="27.2" width="2.8" height="3.8" rx="0.7" fill="#fbf0c4" stroke="#1d2a26" strokeWidth="0.9" />
      )}
      {/* Back hair for non-hijab female */}
      {isFemale && !hasHijab && (
        <path
          d="M11.5 15 Q10.5 23 13 26 M32.5 15 Q33.5 23 31 26"
          fill="none"
          stroke={hair}
          strokeWidth="3.6"
          strokeLinecap="round"
        />
      )}
      {/* Hijab outer hood */}
      {hasHijab && (
        <path
          d="M11.5 15.5 A10.5 10.5 0 0 1 32.5 15.5 L31.5 25 Q22 28.5 12.5 25 Z"
          fill={hijabColors[(h >>> 4) % hijabColors.length]}
          stroke="#1d2a26"
          strokeWidth="1.5"
        />
      )}
      {/* Head */}
      <circle cx="22" cy="15.2" r="8.4" fill={skin} stroke="#1d2a26" strokeWidth="1.6" />
      {/* Hair bangs (if not hijab) */}
      {!hasHijab && (
        <path
          d="M13.6 14.5 A8.6 8.2 0 0 1 30.4 14.5 Q26.5 11.2 22 12.4 Q17.5 11.2 13.6 14.5 Z"
          fill={hair}
          stroke="#1d2a26"
          strokeWidth="1.4"
        />
      )}
      {/* Cap for courier / technician */}
      {hasCap && (
        <path
          d="M13.2 12.6 Q22 6.8 30.8 12.6 L33.5 13.4 L13.2 13.4 Z"
          fill={jobId === 'courier' ? '#16a34a' : '#f2c230'}
          stroke="#1d2a26"
          strokeWidth="1.3"
        />
      )}
      {/* Eyes, blush & smile */}
      <circle cx="18.8" cy="15.8" r="1.25" fill="#1d2a26" />
      <circle cx="25.2" cy="15.8" r="1.25" fill="#1d2a26" />
      <circle cx="16.8" cy="17.6" r="1.4" fill="#f48fb1" opacity="0.55" />
      <circle cx="27.2" cy="17.6" r="1.4" fill="#f48fb1" opacity="0.55" />
      <path d="M20.2 18.4 Q22 19.8 23.8 18.4" fill="none" stroke="#1d2a26" strokeWidth="1.2" strokeLinecap="round" />
      {/* Glasses */}
      {hasGlasses && (
        <g fill="none" stroke="#1d2a26" strokeWidth="1.15">
          <circle cx="18.7" cy="15.8" r="2.4" fill="rgba(255,255,255,0.28)" />
          <circle cx="25.3" cy="15.8" r="2.4" fill="rgba(255,255,255,0.28)" />
          <line x1="21.1" y1="15.8" x2="22.9" y2="15.8" />
        </g>
      )}
    </svg>
  );
}

function RoomFacilitySvgIcon({ id }) {
  switch (id) {
    case 'goodBed':
      return (
        <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="12.5" width="18" height="4.5" rx="2" fill="#cfe8dc" stroke="#1d2a26" strokeWidth="1.6" />
          <rect x="12" y="12.5" width="9" height="4.5" rx="2" fill="#2e7a63" stroke="#1d2a26" strokeWidth="1.4" />
          <rect x="4" y="9.5" width="5.5" height="4" rx="1.6" fill="#ffffff" stroke="#1d2a26" strokeWidth="1.4" />
          <line x1="4.5" y1="17" x2="4.5" y2="20.5" stroke="#1d2a26" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="19.5" y1="17" x2="19.5" y2="20.5" stroke="#1d2a26" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'wardrobe':
      return (
        <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="5.5" y="3" width="13" height="18" rx="1.5" fill="#a27b52" stroke="#1d2a26" strokeWidth="1.6" />
          <line x1="12" y1="3.8" x2="12" y2="20.2" stroke="#1d2a26" strokeWidth="1.2" />
          <circle cx="10.5" cy="12" r="0.9" fill="#f2c230" />
          <circle cx="13.5" cy="12" r="0.9" fill="#f2c230" />
        </svg>
      );
    case 'desk':
      return (
        <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
          <line x1="3.5" y1="10" x2="20.5" y2="10" stroke="#a27b52" strokeWidth="2.6" strokeLinecap="round" />
          <line x1="5.5" y1="11" x2="5.5" y2="21" stroke="#a27b52" strokeWidth="2" strokeLinecap="round" />
          <line x1="18.5" y1="11" x2="18.5" y2="21" stroke="#a27b52" strokeWidth="2" strokeLinecap="round" />
          <rect x="7" y="6.8" width="5" height="2.8" rx="0.5" fill="#c8463d" stroke="#1d2a26" strokeWidth="1" />
          <rect x="12.5" y="14" width="5" height="4" rx="1" fill="#b5d8c7" stroke="#1d2a26" strokeWidth="1.3" />
          <line x1="13.5" y1="18" x2="13.5" y2="21" stroke="#1d2a26" strokeWidth="1.3" strokeLinecap="round" />
          <line x1="16.5" y1="18" x2="16.5" y2="21" stroke="#1d2a26" strokeWidth="1.3" strokeLinecap="round" />
        </svg>
      );
    case 'ac':
      return (
        <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="3" y="5.5" width="18" height="7.5" rx="2" fill="#ffffff" stroke="#1d2a26" strokeWidth="1.6" />
          <line x1="5.5" y1="10.5" x2="18.5" y2="10.5" stroke="#56655f" strokeWidth="1.2" />
          <path d="M7 14.5q1.6 2 0 4" fill="none" stroke="#b5d8c7" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M12 14.5q1.6 2 0 4" fill="none" stroke="#b5d8c7" strokeWidth="1.6" strokeLinecap="round" />
          <path d="M17 14.5q1.6 2 0 4" fill="none" stroke="#b5d8c7" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'ensuite':
      return (
        <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M18 3.5v2q0 2.5-2.5 2.5H15" fill="none" stroke="#56655f" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M9 9a3.2 3.2 0 0 1 6.4 0z" fill="#1f5c4a" stroke="#1d2a26" strokeWidth="1.4" />
          <line x1="10" y1="11.5" x2="9.2" y2="14.5" stroke="#b5d8c7" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="12.2" y1="11.5" x2="12.2" y2="15" stroke="#b5d8c7" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="14.4" y1="11.5" x2="15.2" y2="14.5" stroke="#b5d8c7" strokeWidth="1.6" strokeLinecap="round" />
          <rect x="6" y="17.5" width="12" height="3" rx="1.5" fill="#cfe8dc" stroke="#1d2a26" strokeWidth="1.2" />
        </svg>
      );
    case 'tv':
      return (
        <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="2.5" y="4.5" width="19" height="12" rx="1.5" fill="#2f3b44" stroke="#1d2a26" strokeWidth="1.6" />
          <rect x="4.5" y="6.5" width="15" height="8" rx="0.5" fill="#6fb3d9" />
          <path d="M8 20h8M12 16.5V20" stroke="#1d2a26" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    case 'fridge':
      return (
        <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
          <rect x="6" y="2.5" width="12" height="19" rx="2" fill="#ffffff" stroke="#1d2a26" strokeWidth="1.6" />
          <line x1="6" y1="9.5" x2="18" y2="9.5" stroke="#1d2a26" strokeWidth="1.4" />
          <path d="M8.5 5v2.5M8.5 12v4" stroke="#56655f" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
      );
    default:
      return <span style={{ fontSize: 22 }}>🛋️</span>;
  }
}

const ROOM_FACILITY_FLAVOR = {
  goodBed: 'Tidur nyenyak = penghuni betah. Kasur paling sering dicek calon penghuni.',
  wardrobe: 'Lemari rapi membantu penghuni menyimpan pakaian agar kamar selalu terasa lapang.',
  desk: 'Meja dan kursi ergonomis wajib bagi mahasiswa belajar maupun pekerja WFH.',
  ac: 'Udara kamar sejuk bebas gerah, daya tarik utama penghuni kelas menengah dan premium.',
  ensuite: 'Privasi penuh tanpa antre kamar mandi, langsung mendongkrak kelas kamar.',
  tv: 'Hiburan santai selepas kuliah atau kerja agar mood penghuni tetap tinggi.',
  fridge: 'Kulkas pribadi untuk simpan minuman dingin dan bahan makanan kapan saja.',
};

export function RoomDrawer({
  propertyId = 'kos_utama',
  roomId,
  onClose,
  onChangeRoom,
  onOpenApplicants,
  onOpenChat,
  onSelectEvent,
}) {
  const state = useGameStore((s) => s);
  const [tab, setTab] = useState('facilities');
  const [selectedFacId, setSelectedFacId] = useState(ROOM_FACILITIES[0]?.id || 'goodBed');
  const [feedback, setFeedback] = useState('');
  const [showMovePicker, setShowMovePicker] = useState(false);
  const [confirmEvict, setConfirmEvict] = useState(false);
  const [showManualRent, setShowManualRent] = useState(false);

  const prop = state.properties[propertyId];
  const rooms = prop?.rooms || [];
  const roomIdx = rooms.findIndex((r) => r.id === roomId || r.code === roomId);
  const room = roomIdx >= 0 ? rooms[roomIdx] : null;
  const tenantId = room?.tenant?.id || null;

  useEffect(() => {
    setFeedback('');
    setShowManualRent(false);
  }, [propertyId, roomId]);

  useEffect(() => {
    setShowMovePicker(false);
    setConfirmEvict(false);
  }, [propertyId, roomId, tenantId]);

  if (!prop || !room) return null;

  const tier = computeRoomTier(room);
  const refRent = computeRoomReferenceRent(room, prop, state);
  const effectiveRent = computeEffectiveRoomRent(room, prop, state);
  const isUnlocking = (state.tukangQueue || []).some(
    (t) =>
      t.type === 'unlockRoom' &&
      (t.propertyId || 'kos_utama') === propertyId &&
      t.roomId === room.id
  );
  const breakdown = room.tenant ? computeHappinessBreakdown(room, prop, state) : null;
  const job = room.tenant ? JOB_MAP[room.tenant.jobId] : null;
  const tenantHearts = room.tenant
    ? (room.tenant.hearts ?? room.tenant.affinity ?? Math.floor((room.tenant.bond ?? 50) / 20))
    : 0;
  const canCollectAccrued = (room.accrued || 0) >= 1000 && !(room.tenant?.arrears > 0);
  const hasBoost2x = (state.bonus2xHoursRemaining || 0) > 0;
  const discountPct = refRent > 0 && room.rent < refRent ? Math.round((1 - room.rent / refRent) * 100) : 0;
  const discountMoodBonus =
    room.rent <= refRent ? Math.round((1 - room.rent / Math.max(1, refRent)) * 28) + 4 : 0;

  // Quick events targeting this room or tenant
  const roomEvents = (state.eventQueue || []).filter(
    (ev) =>
      (ev.roomId && ev.roomId === room.id) ||
      (room.tenant?.id && ev.tenantId && ev.tenantId === room.tenant.id)
  );

  // Move / swap destination rooms grouped by owned property (Kos A/B/C)
  const ownedPropsForMove = Object.values(state.properties || {}).filter((p) => p.owned);

  const prevRoom = rooms[(roomIdx - 1 + rooms.length) % rooms.length];
  const nextRoom = rooms[(roomIdx + 1) % rooms.length];

  const runAction = (res) => {
    if (res && !res.ok && res.reason) {
      setFeedback(res.reason);
      sfx.play('warn');
    } else {
      setFeedback('');
    }
  };

  const repairCost = Math.max(20_000, Math.round((100 - room.condition) * 20_000));
  const unlockMins = room.unlockMinutes || (room.floor >= 5 ? 2 : 1);
  const breakdownObj = room.breakdown || (room.broken ? { label: 'Kerusakan kamar', repairCost: 400_000 } : null);

  const selectedFac = ROOM_FACILITIES.find((f) => f.id === selectedFacId) || ROOM_FACILITIES[0];
  const selLv = Number(room.facilities?.[selectedFac.id]) || 0;
  const selCurrent = selLv > 0 ? selectedFac.levels[selLv - 1] : null;
  const selNext = selectedFac.levels[selLv] || null;
  const selNeedApt = Boolean(selNext?.aptOnly && !prop.isApartment);

  return (
    <div className="room-sheet" role="region" aria-label={`Detail Kamar ${room.code}`}>
      {/* Header: Prev | KAMAR code + tier + rent | Collect Accrued | Next | Close */}
      <div className="room-sheet-header">
        <div className="room-sheet-header-left">
          <button
            type="button"
            className="room-nav-btn"
            onClick={() => {
              sfx.play('click');
              setFeedback('');
              setShowMovePicker(false);
              setConfirmEvict(false);
              onChangeRoom?.(propertyId, prevRoom.id);
            }}
            title="Kamar sebelumnya"
            aria-label="Kamar sebelumnya"
          >
            ◀
          </button>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="room-sheet-title">
              <span>KAMAR {room.code}</span>
              {hasBoost2x && room.unlocked && <span className="pill-tag gold">💰 2×</span>}
            </div>
            <div className="room-sheet-sub">
              {room.unlocked
                ? `${tier.name} · ${formatShortRp(room.tenant ? effectiveRent : room.rent)}/bln${discountPct > 0 ? ` (-${discountPct}%)` : ''}`
                : 'Gudang · Terkunci'}
            </div>
          </div>

          {canCollectAccrued && (
            <button
              type="button"
              className="room-collect-pill"
              onClick={() => runAction(gameStore.collectRoomAccrued(propertyId, room.id))}
              title="Pungut koin sewa terkumpul"
            >
              💰 {formatShortRp(room.accrued)}
            </button>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexShrink: 0 }}>
          <button
            type="button"
            className="room-nav-btn"
            onClick={() => {
              sfx.play('click');
              setFeedback('');
              setShowMovePicker(false);
              setConfirmEvict(false);
              onChangeRoom?.(propertyId, nextRoom.id);
            }}
            title="Kamar berikutnya"
            aria-label="Kamar berikutnya"
          >
            ▶
          </button>
          <button type="button" className="room-close-btn" onClick={onClose} aria-label="Tutup panel kamar">
            ✕
          </button>
        </div>
      </div>

      {/* Curved Folder Tabs directly under header (exact 1:1 papikos Room Sheet!) */}
      {room.unlocked && (
        <div className="room-folder-tabs" role="tablist" aria-label={`Menu kamar ${room.code}`}>
          {[
            { id: 'facilities', label: '🛋️ Fasilitas' },
            { id: 'tenant', label: '🙂 Penghuni' },
            { id: 'price', label: '🏷️ Harga' },
            { id: 'maintain', label: '🧰 Rawat' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              className={`room-folder-tab ${tab === t.id ? 'active' : ''}`}
              onClick={() => {
                sfx.play('click');
                setTab(t.id);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      )}

      {/* Room Sheet Body */}
      <div className="room-sheet-body">
        {room.unlocked && feedback && (
          <div className="pill-tag neg" style={{ padding: '4px 8px', justifyContent: 'center', fontSize: 11 }}>
            ⚠️ {feedback}
          </div>
        )}

        {room.unlocked && roomEvents.length > 0 && (
          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
            {roomEvents.map((ev) => (
              <button
                key={ev.instanceId}
                type="button"
                className="btn btn-accent btn-sm"
                style={{ fontSize: 11, padding: '4px 8px', width: '100%' }}
                onClick={() => onSelectEvent?.(ev)}
              >
                {ev.icon || '📣'} {ev.title}
              </button>
            ))}
          </div>
        )}

        {!room.unlocked ? (
          <>
            {feedback && (
              <div className="pill-tag neg" style={{ padding: '6px 10px', justifyContent: 'center' }}>
                ⚠️ {feedback}
              </div>
            )}
            <div className="info-card" style={{ textAlign: 'center', alignItems: 'center' }}>
              <div style={{ fontSize: 36 }}>🪵</div>
              <div className="font-display" style={{ fontSize: 17 }}>
                Kamar {room.code} Masih Jadi Gudang
              </div>
              <p className="card-meta">
                Renovasi kamar ini dengan bantuan Tukang (<strong>{unlockMins} menit</strong>) supaya siap disewakan.
              </p>
              <div className="stat-grid-2" style={{ width: '100%' }}>
                <div className="stat-card">
                  <div className="stat-card-value">{formatShortRp(room.unlockCost)}</div>
                  <div className="stat-card-label">Biaya Buka</div>
                </div>
                <div className="stat-card">
                  <div className="stat-card-value">{unlockMins} menit</div>
                  <div className="stat-card-label">Durasi Tukang</div>
                </div>
              </div>
              <button
                type="button"
                className="btn btn-primary"
                style={{ width: '100%' }}
                disabled={isUnlocking || state.cash < room.unlockCost}
                onClick={() => runAction(gameStore.unlockRoom(propertyId, room.id))}
              >
                {isUnlocking
                  ? '🔨 Sedang Dikerjakan Tukang...'
                  : `🔨 Buka Gudang · ${formatShortRp(room.unlockCost)} (${unlockMins}m)`}
              </button>
            </div>
          </>
        ) : (
          <>
            {/* Tab 1: Fasilitas - 1:1 Zero-Scroll 2-Column Split (Left 2x4 SVG Grid | Right Detail & Install/Batch) */}
            {tab === 'facilities' && (
              <div className="room-fac-wrap">
                <div className="room-fac-summary">
                  Sewa <strong>{formatShortRp(room.rent)}/bln</strong> · Harga pasaran maks{' '}
                  <strong>{formatShortRp(refRent)}</strong>
                </div>

                <div className="room-fac-split">
                  {/* Left Column: 2x4 Crisp Monochrome SVG Tiles */}
                  <div className="room-fac-grid" role="listbox" aria-label="Fasilitas kamar">
                    {ROOM_FACILITIES.map((fac) => {
                      const lv = Number(room.facilities?.[fac.id]) || 0;
                      const isMax = lv >= fac.levels.length;
                      const isActive = selectedFac.id === fac.id;
                      const nextLvlObj = fac.levels[lv] || null;
                      const canAffordNext =
                        Boolean(nextLvlObj) &&
                        !(nextLvlObj.aptOnly && !prop.isApartment) &&
                        state.cash >= nextLvlObj.cost;
                      return (
                        <button
                          key={fac.id}
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          className={`room-fac-tile ${lv > 0 ? 'installed' : 'uninstalled'} ${isActive ? 'active' : ''}`.trim()}
                          onClick={() => {
                            sfx.play('click');
                            setSelectedFacId(fac.id);
                          }}
                          title={`${fac.name} (Lv ${lv}/${fac.levels.length})`}
                          aria-label={`${fac.name}, level ${lv}`}
                        >
                          {canAffordNext && lv > 0 && <span className="fac-badge-up">⬆</span>}
                          <span className="room-fac-icon">
                            <RoomFacilitySvgIcon id={fac.id} />
                          </span>
                          {lv === 0 ? (
                            <span className="fac-badge-plus">+</span>
                          ) : isMax ? (
                            <span className="fac-badge-max">MAX</span>
                          ) : (
                            <span className="fac-badge-lv">Lv {lv}</span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Right Column: Selected Facility Detail + Primary Install + Batch Floor */}
                  <div className="room-fac-detail">
                    <div className="room-fac-detail-title">
                      {selLv === 0
                        ? `${selectedFac.name} belum ada`
                        : `${selectedFac.name} · Lv ${selLv}/${selectedFac.levels.length}`}
                    </div>
                    {selCurrent && (
                      <div className="room-fac-current">Terpasang: {selCurrent.label}</div>
                    )}

                    {selNext ? (
                      <>
                        <button
                          type="button"
                          className="btn-fac-install"
                          disabled={selNeedApt || state.cash < selNext.cost}
                          onClick={() =>
                            runAction(gameStore.upgradeRoomFacility(propertyId, room.id, selectedFac.id))
                          }
                        >
                          <span className="btn-fac-install-main">
                            {selNeedApt
                              ? '🔒 Butuh Apartemen'
                              : `${selLv === 0 ? 'Pasang' : 'Upgrade'}: ${selNext.label}`}
                          </span>
                          <span className="btn-fac-install-cost">⬆ {formatShortRp(selNext.cost)}</span>
                        </button>

                        <div className="room-fac-effect">
                          Naik: sewa <strong>+{formatShortRp(selNext.rentBonus)}</strong> · happiness{' '}
                          <strong>+{selNext.moodBonus}</strong>
                        </div>
                        <div className="room-fac-hint">
                          {selLv === 0 ? 'Belum menambah happiness' : `Bonus aktif: +${selCurrent?.moodBonus || 0} happiness`}
                        </div>

                        <button
                          type="button"
                          className="btn-fac-batch"
                          disabled={selNeedApt}
                          onClick={() =>
                            runAction(gameStore.batchUpgradeFloor(propertyId, room.floor, selectedFac.id))
                          }
                          title="Upgrade instan semua kamar terbuka di lantai ini dengan diskon 10%"
                        >
                          ⚡ 1 Lantai (-10%)
                        </button>
                      </>
                    ) : (
                      <div className="room-fac-max-banner">✅ Sudah level maksimal!</div>
                    )}

                    <p className="room-fac-flavor">
                      {ROOM_FACILITY_FLAVOR[selectedFac.id] || 'Meningkatkan kenyamanan dan nilai sewa kamar.'}
                    </p>
                    {ROOM_FACILITY_HINTS[selectedFac.id] && (
                      <p className="room-fac-hint">📍 {ROOM_FACILITY_HINTS[selectedFac.id]}</p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* Tab 2: Penghuni, Aksi Penghuni, Tagih Tunggakan & Rincian Kebahagiaan */}
            {tab === 'tenant' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {!room.tenant ? (
                  <div className="info-card" style={{ textAlign: 'center', alignItems: 'center' }}>
                    <div style={{ fontWeight: 800, fontSize: 14 }}>Kamar Kosong</div>
                    <p className="card-meta">Kamar ini belum dihuni. Buka daftar pelamar untuk mengisi kamar.</p>
                    <button
                      type="button"
                      className="btn btn-primary"
                      onClick={() => onOpenApplicants?.(propertyId, room.id)}
                    >
                      📋 Cari penghuni
                    </button>
                  </div>
                ) : (
                  <>
                    {/* Tenant Header & Quick Actions (Obrolan, Pindah, Tegur, Usir) */}
                    <div className="room-tenant-strip">
                      <div className="room-tenant-compact">
                        <div className="room-tenant-top">
                          <ChibiAvatar
                            name={room.tenant.name}
                            jobId={room.tenant.jobId}
                            avatarColor={room.tenant.avatarColor}
                            size={38}
                          />
                          <div style={{ minWidth: 0, flex: 1 }}>
                            <div className="room-tenant-name">
                              <span>{room.tenant.name}</span>
                              {(room.tenant.warnings || 0) > 0 && (
                                <span className="pill-tag neg">SP{room.tenant.warnings}</span>
                              )}
                              {room.tenant.isVvip && (
                                <span className="pill-tag gold">👑 VVIP {room.tenant.vvipDaysLeft}h</span>
                              )}
                            </div>
                            <div className="room-tenant-meta">
                              {room.tenant.jobName} · Mood {breakdown?.score ?? 75}% · {renderHearts(tenantHearts)}
                            </div>
                          </div>
                        </div>

                        <div className="room-tenant-actions">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            style={{ fontSize: 11, padding: '4px 8px' }}
                            onClick={() => onOpenChat?.(propertyId, room.id)}
                          >
                            💬 Obrolan
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm ${showMovePicker ? 'btn-accent' : 'btn-ghost'}`}
                            style={{ fontSize: 11, padding: '4px 8px' }}
                            onClick={() => {
                              sfx.play('click');
                              setShowMovePicker((v) => !v);
                              setConfirmEvict(false);
                            }}
                          >
                            🔁 Pindah
                          </button>
                          <button
                            type="button"
                            className="btn btn-ghost btn-sm"
                            style={{ fontSize: 11, padding: '4px 8px' }}
                            disabled={(room.tenant.warnings || 0) >= 3 || (room.tenant.warnCooldownDays || 0) > 0}
                            onClick={() => runAction(gameStore.warnTenant(propertyId, room.id))}
                            title="Beri SP1/SP2/SP3 (tertib 30 hari, mood -4/-8/-12, cooldown 7 hari)"
                          >
                            ⚠️ Tegur
                            {(room.tenant.warnCooldownDays || 0) > 0 ? ` (${room.tenant.warnCooldownDays}h)` : ''}
                          </button>
                          {!confirmEvict ? (
                            <button
                              type="button"
                              className="btn btn-ghost btn-sm"
                              style={{ fontSize: 11, padding: '4px 8px', color: 'var(--danger)' }}
                              onClick={() => setConfirmEvict(true)}
                            >
                              Usir
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              style={{ fontSize: 11, padding: '4px 8px' }}
                              onClick={() => {
                                setConfirmEvict(false);
                                runAction(gameStore.evictTenant(propertyId, room.id));
                              }}
                            >
                              Yakin Usir? (-2 Rep)
                            </button>
                          )}
                        </div>

                        {showMovePicker && (
                          <div className="room-move-picker">
                            <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--text-secondary)' }}>
                              Pilih kamar tujuan (Kosong: Rp 150rb · Tukar: Rp 300rb · +3 mood 7h)
                            </div>
                            {ownedPropsForMove.map((destProp) => {
                              const candidates = (destProp.rooms || []).filter(
                                (r) => r.unlocked && !(destProp.id === propertyId && r.id === room.id)
                              );
                              if (candidates.length === 0) return null;
                              return (
                                <div key={destProp.id} style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
                                  <div style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--brand-dark)' }}>
                                    {destProp.name}
                                  </div>
                                  <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                                    {candidates.map((cand) => {
                                      const isSwap = Boolean(cand.tenant);
                                      return (
                                        <button
                                          key={cand.id}
                                          type="button"
                                          className="btn btn-ghost btn-sm"
                                          style={{ fontSize: 10.5, padding: '3px 7px' }}
                                          onClick={() => {
                                            const res = gameStore.moveOrSwapTenant(
                                              propertyId,
                                              room.id,
                                              destProp.id,
                                              cand.id
                                            );
                                            runAction(res);
                                            if (res.ok) {
                                              setShowMovePicker(false);
                                              onChangeRoom?.(destProp.id, cand.id);
                                            }
                                          }}
                                        >
                                          {cand.code} {isSwap ? `⇄ ${cand.tenant.name.split(' ')[0]} (300rb)` : '(Kosong · 150rb)'}
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                    {/* Widget Tagih Tunggakan (Soft 50% vs Hard 100%) */}
                    {(room.tenant.arrears || 0) > 0 && (
                      <div className="info-card" style={{ background: 'var(--danger-soft)', borderColor: '#f4a3a3' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <strong style={{ color: '#991b1b', fontSize: 13.5 }}>🧾 Tagih tunggakan</strong>
                          <span className="pill-tag neg">{formatRp(room.tenant.arrears)}</span>
                        </div>
                        <p className="card-meta" style={{ fontSize: 11.5, color: '#7f1d1d' }}>
                          Tagih baik-baik (peluang {Math.min(80, 30 + 10 * tenantHearts)}%, cair 50%, tanpa penalti) atau tagih keras (peluang 50%, cair 100%, selalu -15 mood & -4 bond).
                          {(room.tenant.arrearsCollectCooldownDays || 0) > 0
                            ? ` Cooldown: ${room.tenant.arrearsCollectCooldownDays} hari lagi.`
                            : ''}
                        </p>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            style={{ flex: 1 }}
                            disabled={(room.tenant.arrearsCollectCooldownDays || 0) > 0}
                            onClick={() => runAction(gameStore.collectTenantArrears(propertyId, room.id, 'soft'))}
                          >
                            🙏 Tagih baik-baik (50%)
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            style={{ flex: 1 }}
                            disabled={(room.tenant.arrearsCollectCooldownDays || 0) > 0}
                            onClick={() => runAction(gameStore.collectTenantArrears(propertyId, room.id, 'hard'))}
                          >
                            😤 Tagih keras (100%, -15 mood)
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Profil, Mood & Bond Bars */}
                    <div className="info-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 800 }}>
                        <span>😊 Mood Penghuni</span>
                        <span style={{ color: 'var(--brand)' }}>{breakdown?.score ?? 75}%</span>
                      </div>
                      <div className="meter-bar">
                        <div
                          className={`meter-fill ${(breakdown?.score ?? 75) < 45 ? 'danger' : ''}`}
                          style={{ width: `${breakdown?.score ?? 75}%` }}
                        />
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, fontWeight: 800, marginTop: 4 }}>
                        <span>❤️ Keakraban ({renderHearts(tenantHearts)})</span>
                        <span>{room.tenant.bond ?? 50}/100</span>
                      </div>
                      <div className="meter-bar">
                        <div className="meter-fill accent" style={{ width: `${room.tenant.bond ?? 50}%` }} />
                      </div>
                      <div className="card-meta" style={{ fontSize: 11.5 }}>
                        Kemampuan bayar maks: <strong>{formatShortRp(room.tenant.maxRent || room.tenant.budget)}/bln</strong> · Lama tinggal: {room.tenant.monthsStayed || 0} bln
                        {(room.tenant.behavedDays || 0) > 0 ? ` · Tertib ${room.tenant.behavedDays}h` : ''}
                      </div>
                    </div>

                    <div className="info-card">
                      <div style={{ fontWeight: 800, fontSize: 13 }}>Sifat & Kebutuhan {job?.name}</div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {(room.tenant.traits || []).map((tid) => {
                          const tr = TRAIT_MAP[tid];
                          if (!tr) return null;
                          return (
                            <span
                              key={tid}
                              className={`pill-tag ${tr.polarity === 'positive' ? 'pos' : tr.polarity === 'negative' ? 'neg' : 'gold'}`}
                            >
                              {tr.icon} {tr.name}
                            </span>
                          );
                        })}
                      </div>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                        {(job?.needs || []).map((nid) => {
                          const ok = (room.facilities?.[nid] || 0) >= 1 || (state.sharedFacilities?.[nid] || 0) >= 1;
                          const label =
                            ROOM_FACILITIES.find((f) => f.id === nid)?.name ||
                            SHARED_FACILITY_MAP[nid]?.name ||
                            nid;
                          return (
                            <span key={nid} className={`pill-tag ${ok ? 'pos' : 'neg'}`}>
                              {ok ? '✅' : '⚠️'} {label}
                            </span>
                          );
                        })}
                      </div>
                    </div>

                    <div className="info-card">
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: 13 }}>
                        <span>Rincian Kebahagiaan</span>
                        <span style={{ color: 'var(--brand)' }}>{breakdown?.score}%</span>
                      </div>
                      {(breakdown?.items || []).map((item, idx) => (
                        <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                          <span style={{ color: 'var(--text-secondary)' }}>{item.label}</span>
                          <span style={{ fontWeight: 800, color: item.delta >= 0 ? 'var(--brand)' : 'var(--danger)' }}>
                            {item.delta >= 0 ? `+${item.delta}` : item.delta}
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Tab 3: Harga (Auto-pricing 1:1 + Collapsible Manual Sandbox) */}
            {tab === 'price' && (
              <div className="info-card">
                <div style={{ fontWeight: 800, fontSize: 14 }}>🏷️ Harga Sewa Otomatis</div>
                <p className="card-meta" style={{ fontSize: 12 }}>
                  Harga diatur otomatis: tiap penghuni bayar sebanyak yang ia mampu, maksimal harga pasaran.
                </p>

                <div className="stat-grid-2">
                  <div className="stat-card">
                    <div className="stat-card-value" style={{ color: 'var(--brand-dark)' }}>
                      {formatShortRp(room.rent)}
                    </div>
                    <div className="stat-card-label">Sewa Kamar / Bln</div>
                  </div>
                  <div className="stat-card">
                    <div className="stat-card-value">{formatShortRp(refRent)}</div>
                    <div className="stat-card-label">Harga Pasar Wajar</div>
                  </div>
                </div>

                {discountPct > 0 && (
                  <div className="pill-tag pos" style={{ justifyContent: 'center' }}>
                    Diskon {discountPct}% dari harga pasar · Bonus mood +{discountMoodBonus}
                  </div>
                )}

                {room.tenant && (
                  <div className="pill-tag gold" style={{ justifyContent: 'center' }}>
                    Pendapatan efektif: {formatShortRp(effectiveRent)}/bln ({formatShortRp(Math.round(effectiveRent / 120))}/6 jam)
                  </div>
                )}

                <button
                  type="button"
                  className="btn btn-ghost btn-sm"
                  style={{ marginTop: 4 }}
                  onClick={() => setShowManualRent((v) => !v)}
                >
                  {showManualRent ? '▲ Sembunyikan Ubah Harga Manual' : '▼ Ubah Harga Manual (Sandbox)'}
                </button>

                {showManualRent && (
                  <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 8, display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <input
                      type="range"
                      min={300_000}
                      max={Math.max(4_000_000, Math.round(refRent * 2))}
                      step={50_000}
                      value={room.rent}
                      onChange={(e) => gameStore.setRoomRent(propertyId, room.id, Number(e.target.value))}
                      style={{ width: '100%', accentColor: 'var(--brand)' }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12 }}>
                      <span>Manual: {formatRp(room.rent)}</span>
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={() => gameStore.setRoomRent(propertyId, room.id, refRent)}
                      >
                        Set Pas ({formatShortRp(refRent)})
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Tab 4: Rawat Kamar */}
            {tab === 'maintain' && (
              <div className="info-card">
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 800 }}>
                  <span>Kondisi Kamar</span>
                  <span>{Math.round(room.condition)}/100</span>
                </div>
                <div className="meter-bar">
                  <div
                    className={`meter-fill ${room.condition < 50 ? 'danger' : ''}`}
                    style={{ width: `${Math.round(room.condition)}%` }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 800, marginTop: 6 }}>
                  <span>Tingkat Kotor</span>
                  <span>{Math.round(room.dirty || 0)}%</span>
                </div>
                <div className="meter-bar">
                  <div
                    className={`meter-fill ${(room.dirty || 0) > 50 ? 'danger' : 'accent'}`}
                    style={{ width: `${Math.round(room.dirty || 0)}%` }}
                  />
                </div>

                {breakdownObj && (
                  <div className="pill-tag neg" style={{ padding: 8, justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
                    <span>⚠️ Kerusakan: {breakdownObj.label}</span>
                    <button
                      type="button"
                      className="btn btn-danger btn-sm"
                      disabled={state.cash < (breakdownObj.repairCost || 400_000)}
                      onClick={() => runAction(gameStore.fixRoomBreakdown(propertyId, room.id))}
                    >
                      Perbaiki kerusakan · {formatRp(breakdownObj.repairCost || 400_000)}
                    </button>
                  </div>
                )}

                <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary"
                    style={{ flex: 1 }}
                    disabled={room.condition >= 100 || state.cash < repairCost}
                    onClick={() => runAction(gameStore.repairRoom(propertyId, room.id))}
                  >
                    🔧 Rawat kamar · {formatShortRp(repairCost)}
                  </button>
                  {(room.dirty || 0) > 0 && (
                    <button
                      type="button"
                      className="btn btn-ghost"
                      style={{ flex: 1 }}
                      disabled={state.cash < 40_000}
                      onClick={() => runAction(gameStore.cleanRoom(propertyId, room.id))}
                    >
                      🧹 Bersihkan · Rp 40rb
                    </button>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function LockedFloorModal({ propertyId = 'kos_utama', floorNumber = 2, onClose }) {
  const state = useGameStore((s) => s);
  const [err, setErr] = useState('');
  const prop = state.properties[propertyId];
  const nextFloor = (prop?.floors || 1) + 1;
  const targetFloor = Math.max(nextFloor, floorNumber);
  const cfg = FLOOR_BUILD_CONFIG.costByFloor[targetFloor];
  const isSequential = targetFloor === nextFloor;
  const isSide = propertyId !== 'kos_utama';
  const actualCost = cfg ? (isSide ? cfg.cost * FLOOR_BUILD_CONFIG.sideFloorCostMultiplier : cfg.cost) : 0;
  const actualMinutes = cfg ? (isSide ? (cfg.sideBuildMinutes || cfg.buildMinutes) : cfg.buildMinutes) : 0;
  const freeTukang = Math.max(0, (state.tukangSlots || 2) - (state.tukangQueue || []).length);

  return (
    <ModalFrame title={`Lantai ${targetFloor} Terkunci`} icon="🏗️" onClose={onClose} maxWidth={520} variant="dock">
      {err && <div className="pill-tag neg">{err}</div>}
      <div className="info-card" style={{ textAlign: 'center', alignItems: 'center' }}>
        <div style={{ fontSize: 42 }}>🏢</div>
        <div className="font-display" style={{ fontSize: 19 }}>
          {isSequential ? `Bangun Lantai ${targetFloor} (${prop?.name})` : `Bangun Lantai ${nextFloor} Dulu`}
        </div>
        <p className="card-meta">
          Menambah 6 slot kamar baru! Status Tukang tersedia: <strong>{freeTukang}/{state.tukangSlots}</strong>.
          {cfg?.minLevel > 1 ? ` Syarat Level ${cfg.minLevel}.` : ''}
          {cfg?.aptOnly ? ' Wajib konversi Apartemen dulu.' : ''}
        </p>
        {cfg && (
          <div className="stat-grid-2" style={{ width: '100%' }}>
            <div className="stat-card">
              <div className="stat-card-value">{formatShortRp(actualCost)}</div>
              <div className="stat-card-label">Biaya Bangun</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-value">{actualMinutes} menit</div>
              <div className="stat-card-label">Lama Kerja Tukang</div>
            </div>
          </div>
        )}
        <button
          type="button"
          className="btn btn-primary"
          style={{ width: '100%', marginTop: 6 }}
          disabled={
            !isSequential ||
            !cfg ||
            freeTukang <= 0 ||
            state.level < cfg.minLevel ||
            (cfg.aptOnly && !prop?.isApartment) ||
            state.cash < actualCost
          }
          onClick={() => {
            const res = gameStore.buildFloor(propertyId);
            if (!res.ok) setErr(res.reason);
            else onClose();
          }}
        >
          {isSequential && cfg
            ? `🏗️ Bangun Lantai ${targetFloor} · ${formatShortRp(actualCost)} (${actualMinutes}m)`
            : `Harus bangun Lantai ${nextFloor} terlebih dahulu`}
        </button>
      </div>
    </ModalFrame>
  );
}

export function ApplicantsModal({ targetPropertyId = 'kos_utama', targetRoomId = null, onClose }) {
  const state = useGameStore((s) => s);
  const initialKey = targetRoomId ? `${targetPropertyId || 'kos_utama'}::${targetRoomId}` : '';
  const [selectedRoomKey, setSelectedRoomKey] = useState(initialKey);
  const [expandedId, setExpandedId] = useState(null);
  const [err, setErr] = useState('');

  const allEmptyRooms = useMemo(() => {
    const out = [];
    for (const prop of Object.values(state.properties)) {
      if (!prop.owned) continue;
      for (const room of prop.rooms || []) {
        if (room.unlocked && !room.tenant) {
          out.push({
            key: `${prop.id}::${room.id}`,
            propertyId: prop.id,
            propertyName: prop.name,
            prop,
            room,
          });
        }
      }
    }
    return out;
  }, [state.properties]);

  const sortedApplicants = useMemo(
    () => [...(state.applicants || [])].sort((a, b) => (b.maxRent || b.budget) - (a.maxRent || a.budget)),
    [state.applicants]
  );

  const chosenEntry = allEmptyRooms.find((e) => e.key === selectedRoomKey) || allEmptyRooms[0] || null;
  const activeAdCount = Object.keys(state.activeAds || {}).length;
  const repMult = Number((0.65 + (state.reputation || 40) * 0.006).toFixed(2));
  const estPerDay = Number(((activeAdCount > 0 ? 1.4 + activeAdCount * 0.45 : 0.7) * repMult).toFixed(1));

  return (
    <ModalFrame title="Calon penghuni" onClose={onClose} maxWidth={780} variant="dock">
      {err && <div className="pill-tag neg">{err}</div>}

      {/* 3 KPI Cards (1:1 papikos: cream kamar kosong + soft menunggu jawaban + datang per hari) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 9 }}>
        <div className="stat-card" style={{ background: '#fbf0c4', borderColor: '#f2cf5b', textAlign: 'center' }}>
          <div className="stat-card-value">{allEmptyRooms.length}</div>
          <div className="stat-card-label">kamar kosong</div>
        </div>
        <div className="stat-card" style={{ background: '#eff3f0', borderColor: '#dce5e0', textAlign: 'center' }}>
          <div className="stat-card-value">{sortedApplicants.length}</div>
          <div className="stat-card-label">menunggu jawaban</div>
        </div>
        <div className="stat-card" style={{ background: '#eff3f0', borderColor: '#dce5e0', textAlign: 'center' }}>
          <div className="stat-card-value">±{String(estPerDay).replace('.', ',')}</div>
          <div className="stat-card-label">datang per hari</div>
        </div>
      </div>

      {/* Registration Strip & Target Room Picker */}
      <div className="info-card" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <div style={{ flex: 1, minWidth: 200 }}>
          <div style={{ fontWeight: 800, fontSize: 13.5 }}>
            {state.registrationOpen ? '🪧 Pendaftaran kos dibuka' : '🔒 Pendaftaran kos ditutup'}
          </div>
          <div className="card-meta" style={{ fontSize: 12 }}>
            Tutup pendaftaran kalau kamarmu sudah pas dan kamu nggak mau didatangi calon penghuni baru.
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          <button
            type="button"
            className={`btn btn-sm ${state.registrationOpen ? 'btn-ghost' : 'btn-primary'}`}
            onClick={() => gameStore.toggleRegistration()}
          >
            {state.registrationOpen ? 'Tutup pendaftaran' : 'Buka pendaftaran'}
          </button>
          {allEmptyRooms.length > 0 && (
            <select
              className="input-field"
              style={{ width: 'auto', padding: '5px 10px', fontSize: 12 }}
              value={chosenEntry?.key || ''}
              onChange={(e) => setSelectedRoomKey(e.target.value)}
              aria-label="Pilih kamar tujuan"
            >
              {allEmptyRooms.map((entry) => (
                <option key={entry.key} value={entry.key}>
                  Kamar {entry.room.code} ({entry.propertyName})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Applicant List Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <div>
          <div className="hias-section-title" style={{ margin: 0 }}>
            MENUNGGU JAWABAN KAMU ({sortedApplicants.length})
          </div>
          <div className="card-meta" style={{ fontSize: 11.5 }}>
            Urut dari budget tertinggi. Ketuk Detail untuk melihat kebutuhan.
          </div>
        </div>
        {sortedApplicants.length > 0 && (
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            style={{ color: 'var(--danger)' }}
            onClick={() => gameStore.rejectAllApplicants()}
          >
            ✕ Tolak semua
          </button>
        )}
      </div>

      {/* Applicant List (0 DP, auto-rent calculated) */}
      {sortedApplicants.length === 0 ? (
        <div className="info-card" style={{ textAlign: 'center' }}>
          <p className="card-meta">Belum ada pelamar baru saat ini. Pasang iklan di bawah agar calon penghuni berdatangan!</p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {sortedApplicants.map((app) => {
            const job = JOB_MAP[app.jobId];
            const maxRent = app.maxRent || app.budget || INITIAL_CONFIG.baseRent;
            const marketRent = chosenEntry
              ? computeRoomReferenceRent(chosenEntry.room, chosenEntry.prop, state)
              : INITIAL_CONFIG.baseRent;
            const estRent = Math.max(300_000, Math.min(marketRent, Math.round((maxRent * 0.85) / 50_000) * 50_000));
            const negCount = (app.traits || []).filter((t) => TRAIT_MAP[t]?.polarity === 'negative').length;
            const ribetIcon = negCount === 0 ? '😌' : negCount === 1 ? '😐' : '😤';
            const ribetLabel = negCount === 0 ? 'rendah' : negCount === 1 ? 'sedang' : 'tinggi';
            const isExpanded = expandedId === app.id;

            const isHighBudget = maxRent >= 1_800_000;

            return (
              <div
                key={app.id}
                className="info-card"
                style={
                  isHighBudget
                    ? { borderColor: '#52a352', borderWidth: 1.5, background: '#fbfffc' }
                    : undefined
                }
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0, flex: 1 }}>
                    <ChibiAvatar
                      name={app.name}
                      jobId={app.jobId}
                      avatarColor={app.avatarColor}
                      size={44}
                    />
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontWeight: 800, fontSize: 14 }}>{app.name}</div>
                      <div className="card-meta" style={{ fontSize: 12 }}>
                        {app.jobIcon} {app.jobName} · ⏳ {Math.ceil(app.patienceHours)}j · {ribetIcon} Ribet: <strong>{ribetLabel}</strong>
                      </div>
                      <div style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--brand)' }}>
                        Budget {formatShortRp(maxRent)}
                        {chosenEntry ? ` · bayar ${formatShortRp(estRent)}` : ''}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={!chosenEntry}
                      onClick={() => {
                        const res = gameStore.acceptApplicant(app.id, chosenEntry.propertyId, chosenEntry.room.id);
                        if (!res.ok) setErr(res.reason);
                        else setErr('');
                      }}
                    >
                      ✅ Terima {chosenEntry?.room?.code || ''}
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => gameStore.rejectApplicant(app.id)}
                    >
                      ✕ Tolak
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-sm"
                      onClick={() => setExpandedId(isExpanded ? null : app.id)}
                    >
                      {isExpanded ? '▴ Detail' : '▾ Detail'}
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  {(app.traits || []).map((tid) => {
                    const tr = TRAIT_MAP[tid];
                    if (!tr) return null;
                    return (
                      <span
                        key={tid}
                        className={`pill-tag ${tr.polarity === 'positive' ? 'pos' : tr.polarity === 'negative' ? 'neg' : 'gold'}`}
                      >
                        {tr.icon} {tr.name}
                      </span>
                    );
                  })}
                </div>

                {isExpanded && job && (
                  <div className="card-meta" style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 8 }}>
                    Kebutuhan utama:{' '}
                    <strong>
                      {(job.needs || [])
                        .map((nid) => ROOM_FACILITIES.find((f) => f.id === nid)?.name || SHARED_FACILITY_MAP[nid]?.name || nid)
                        .join(', ')}
                    </strong>
                    . Risiko tunggakan: {Math.round(job.risk * 100)}%. Tanpa DP, koin sewa terkumpul tiap 6 jam game.
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* 4 Exact Ad Channels: Brosur, Spanduk (permanen), Aplikasi, Medsos */}
      <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 12 }}>
        <div className="hias-section-title" style={{ marginBottom: 4 }}>
          CARI CALON PENGHUNI · IKLAN BERBAYAR
        </div>
        <p className="card-meta" style={{ fontSize: 12, marginBottom: 10 }}>
          Tanpa iklan, calon penghuni datang pelan dari mulut ke mulut. Reputasi tinggi bikin iklan lebih ampuh (sekarang x{String(repMult).replace('.', ',')}).
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {AD_CAMPAIGNS.map((ad) => {
            const active = state.activeAds?.[ad.id];
            const isPermOwned = ad.permanent && Boolean(active);
            return (
              <div
                key={ad.id}
                className="info-card"
                style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '11px 13px' }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                  <span style={{ fontSize: 24, lineHeight: 1 }}>{ad.icon}</span>
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                      <span>{ad.fullTitle || ad.name}</span>
                      {active && (
                        <span className="pill-tag pos">
                          {ad.permanent ? '✓ Permanen' : `Aktif ${active.remainingDays || Math.ceil((active.remainingHours || 0) / 24)}h`}
                        </span>
                      )}
                    </div>
                    <div className="card-meta" style={{ fontSize: 11.5 }}>
                      {ad.rateLabel || `+${ad.applicantsAdded} pelamar`} · {ad.audienceNote || ad.desc}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={isPermOwned || state.cash < ad.cost}
                  onClick={() => {
                    const res = gameStore.startAdCampaign(ad.id);
                    if (!res.ok) setErr(res.reason);
                    else setErr('');
                  }}
                >
                  {isPermOwned ? '✓ Aktif' : formatShortRp(ad.cost)}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </ModalFrame>
  );
}

export function KosModal({ initialTab = 'ringkasan', onClose, onSelectRoom, onOpenModal }) {
  const state = useGameStore((s) => s);
  const [tab, setTab] = useState(initialTab);
  const [propFilter, setPropFilter] = useState('all');
  const [roomFilter, setRoomFilter] = useState('all');
  const [importText, setImportText] = useState('');
  const [saveMsg, setSaveMsg] = useState('');
  const [err, setErr] = useState('');

  const occupied = countTotalOccupiedRooms(state);
  const unlocked = countTotalUnlockedRooms(state);
  const proj = computeMonthlyProjection(state);
  const sec = computeEffectiveSecurity(state);
  const theftRisk = computeTheftRiskPct(state);

  const ownedProps = useMemo(
    () => Object.values(state.properties).filter((p) => p.owned),
    [state.properties]
  );

  const allRoomsAcrossProps = useMemo(() => {
    const list = [];
    for (const prop of ownedProps) {
      for (const room of prop.rooms || []) {
        list.push({
          propertyId: prop.id,
          propertyName: prop.name,
          room,
          happiness: room.tenant ? computeTenantHappiness(room, prop, state) : null,
        });
      }
    }
    return list;
  }, [ownedProps, state]);

  const allTenants = useMemo(
    () => allRoomsAcrossProps.filter((x) => x.room.unlocked && x.room.tenant),
    [allRoomsAcrossProps]
  );

  const filteredRooms = useMemo(
    () =>
      allRoomsAcrossProps.filter((item) => {
        if (propFilter !== 'all' && item.propertyId !== propFilter) return false;
        if (roomFilter === 'occupied') return item.room.unlocked && Boolean(item.room.tenant);
        if (roomFilter === 'empty') return item.room.unlocked && !item.room.tenant;
        if (roomFilter === 'locked') return !item.room.unlocked;
        return true;
      }),
    [allRoomsAcrossProps, propFilter, roomFilter]
  );

  const avgMood =
    allTenants.length > 0
      ? Math.round(allTenants.reduce((s, x) => s + x.happiness, 0) / allTenants.length)
      : null;

  const activeSynergies = useMemo(() => {
    const out = [];
    for (const prop of ownedProps) {
      const synMap = computeFloorSynergies(prop);
      for (const [fl, list] of Object.entries(synMap)) {
        out.push({ propName: prop.name, floor: fl, list });
      }
    }
    return out;
  }, [ownedProps]);

  const saveSlots = gameStore.listSaveSlots();
  const nextLvCfg = LEVEL_TITLES[state.level] || LEVEL_TITLES[LEVEL_TITLES.length - 1];
  const kbCooldown = state.kerjaBaktiCooldownDays || 0;
  const billBd = useMemo(() => computeMonthlyBillsBreakdown(state), [state]);
  const repInfo = useMemo(() => computeReputationFactors(state), [state]);
  const [shareNote, setShareNote] = useState('');

  const handleShareKos = () => {
    const summary = `🏠 ${state.kosName} (${state.ownerName}) · Lv ${state.level} · ${occupied}/${unlocked} kamar terisi · Reputasi ⭐ ${state.reputation}/100 · Laba ${formatShortRp(proj.netProfit)}/bln!`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(summary).catch(() => {});
    }
    sfx.play('good');
    setShareNote('Kartu profil kos disalin! Siap dipamerin ke medsos.');
  };

  return (
    <ModalFrame title="Kos" onClose={onClose} maxWidth={780} variant="dock">
      <div className="seg" role="tablist" aria-label="Menu kos">
        {[
          { id: 'ringkasan', icon: '📊', label: 'Ringkasan' },
          { id: 'penghuni', icon: '👥', label: 'Penghuni' },
          { id: 'level', icon: '⭐', label: 'Level' },
          { id: 'akun', icon: '👤', label: 'Akun' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            className={`seg-btn ${tab === t.id ? 'is-active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            <span>{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {err && <div className="pill-tag neg">⚠️ {err}</div>}
      {shareNote && <div className="pill-tag pos">📣 {shareNote}</div>}

      {/* Tab 1: Ringkasan (1:1 papikos Kos Modal!) */}
      {tab === 'ringkasan' && (
        <>
          <div className="stat-grid-2">
            <div className="stat-card" style={{ cursor: 'pointer' }} onClick={() => setTab('penghuni')}>
              <div className="stat-card-value">
                {occupied}/{unlocked}
              </div>
              <div className="stat-card-label">🚪 Terisi ›</div>
            </div>

            <div className="stat-card">
              <div className="stat-card-value">{avgMood !== null ? `${avgMood}%` : '-'}</div>
              <div className="stat-card-label">😊 Senang</div>
            </div>

            <div className="stat-card">
              <div className="stat-card-value">{state.reputation}</div>
              <div className="stat-card-label">⭐ Reputasi</div>
            </div>

            <div className={`stat-card ${proj.netProfit < 0 ? 'danger' : ''}`}>
              <div
                className="stat-card-value"
                style={{ color: proj.netProfit < 0 ? 'var(--danger)' : 'var(--brand)' }}
              >
                {proj.netProfit >= 0 ? `+${formatShortRp(proj.netProfit)}` : formatShortRp(proj.netProfit)}
              </div>
              <div className="stat-card-label">💵 Laba/bln</div>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h3 style={{ margin: '4px 0 0', fontSize: 14, fontWeight: 800, color: 'var(--text-primary)' }}>
              Kondisi kos
            </h3>

            <div className="meter-row">
              <span>
                🧹 Kebersihan <strong>{state.cleanliness}</strong>
              </span>
              <div className="meter-bar">
                <div className={`meter-fill ${state.cleanliness < 45 ? 'danger' : ''}`} style={{ width: `${state.cleanliness}%` }} />
              </div>
            </div>

            <div className="meter-row">
              <span style={{ color: 'var(--text-secondary)', fontSize: 12.5 }}>
                Kos utama: {state.cleanliness >= 75 ? 'Bersih ✨' : state.cleanliness >= 45 ? 'Cukup' : 'Kumuh ⚠️'}
              </span>
              <div className="meter-bar">
                <div className={`meter-fill ${state.cleanliness < 45 ? 'danger' : ''}`} style={{ width: `${state.cleanliness}%` }} />
              </div>
            </div>

            <p className="card-meta" style={{ fontSize: 12 }}>
              Tanpa tim cleaning service, kos pelan-pelan kotor sampai batas normal (30). Tiap penghuni jorok bikin makin kumuh.
            </p>

            <button
              type="button"
              className="btn btn-ghost"
              disabled={kbCooldown > 0 || state.cash < INITIAL_CONFIG.kerjaBaktiCost}
              onClick={() => {
                const r = gameStore.kerjaBakti();
                if (!r.ok && r.reason) setErr(r.reason);
                else setErr('');
              }}
            >
              {kbCooldown > 0
                ? `🧽 Kerja bakti · Cooldown ${kbCooldown} hari lagi`
                : '🧽 Kerja bakti · Rp 300rb · kumuh -30, penghuni capek -3'}
            </button>

            <div className="meter-row" style={{ marginTop: 2 }}>
              <span>
                🛡️ Keamanan <strong>{sec}</strong>
              </span>
              <div className="meter-bar">
                <div className={`meter-fill ${sec < 45 ? 'danger' : ''}`} style={{ width: `${sec}%` }} />
              </div>
            </div>
            <p className="card-meta" style={{ fontSize: 12 }}>
              Peluang kemalingan bulan ini: {theftRisk < 2 ? '<2%' : `${theftRisk}%`}
            </p>
          </div>

          {/* Collapsible Rincian uang per bulan */}
          <details className="kos-accordion">
            <summary>Rincian uang per bulan</summary>
            <div className="kos-accordion-body">
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Sewa kamar + usaha & properti</span>
                <strong style={{ color: 'var(--brand)' }}>
                  +{formatRp(proj.rentIncome + proj.warungEstimate + proj.lotEstimate + proj.passivePropertyIncome)}
                </strong>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                <span style={{ color: 'var(--text-secondary)' }}>Tagihan rutin & gaji staf</span>
                <strong style={{ color: 'var(--danger)' }}>-{formatRp(billBd.total)}</strong>
              </div>
              {proj.loanInstallments > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>Cicilan pinjaman</span>
                  <strong style={{ color: 'var(--danger)' }}>-{formatRp(proj.loanInstallments)}</strong>
                </div>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, fontWeight: 800, borderTop: '1px solid #edf2ef', paddingTop: 6 }}>
                <span>Perkiraan bersih/bln</span>
                <span style={{ color: proj.netProfit >= 0 ? 'var(--brand)' : 'var(--danger)' }}>
                  {proj.netProfit >= 0 ? `+${formatRp(proj.netProfit)}` : formatRp(proj.netProfit)}
                </span>
              </div>
            </div>
          </details>

          {/* Collapsible Kenapa reputasi X? */}
          <details className="kos-accordion">
            <summary>
              <span>
                Kenapa reputasi {repInfo.current}?{' '}
                <span style={{ fontWeight: 600, color: repInfo.direction === 'up' ? 'var(--brand)' : 'var(--danger)' }}>
                  · {repInfo.direction === 'up' ? 'naik' : repInfo.direction === 'down' ? 'turun' : 'stabil'} ke {repInfo.target}
                </span>
              </span>
            </summary>
            <div className="kos-accordion-body">
              {repInfo.factors.map((f, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{f.label}</span>
                  <strong style={{ color: f.delta >= 0 ? 'var(--brand)' : 'var(--danger)' }}>
                    {f.delta >= 0 ? `+${f.delta}` : f.delta}
                  </strong>
                </div>
              ))}
            </div>
          </details>

          {/* Percantik kos + Pamerin kosku ke medsos (exact papikos!) + Ekspansi */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            <button type="button" className="btn btn-primary" onClick={() => onOpenModal?.('hias')}>
              ✨ Percantik kos
            </button>
            <button type="button" className="btn btn-ghost" onClick={handleShareKos}>
              📣 Pamerin kosku ke medsos
            </button>
          </div>

          <div className="info-card" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 13.5 }}>🏙️ Ekspansi Properti, Kos Terapung, Rival & Pulau Wisata</div>
              <p className="card-meta" style={{ fontSize: 12 }}>Buka Blok B, Blok C, Apartemen 8 Lantai, 4 Kos Terapung, Rival Lv 40, dan Pulau Wisata Lv 50.</p>
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={() => onOpenModal?.('expansion')}>
              Kelola Ekspansi
            </button>
          </div>
        </>
      )}

      {/* Tab 2: Penghuni, Kamar Semua Properti & Floor Synergy */}
      {tab === 'penghuni' && (
        <>
          {activeSynergies.length > 0 && (
            <div className="info-card" style={{ background: 'var(--brand-soft)', borderColor: 'var(--brand)' }}>
              <div style={{ fontWeight: 800, fontSize: 13.5, color: 'var(--brand-dark)' }}>
                ✨ Sinergi Lantai Aktif
              </div>
              {activeSynergies.map((entry) => (
                <div key={`${entry.propName}_${entry.floor}`} style={{ fontSize: 12.5 }}>
                  <strong>
                    {entry.propName} · Lantai {entry.floor}:
                  </strong>{' '}
                  {entry.list
                    .map((sy) => `${sy.icon} ${sy.name} (+${Math.round(sy.rentBonusPct * 100)}% sewa, +${sy.moodBonus} mood)`)
                    .join(' · ')}
                </div>
              ))}
            </div>
          )}

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn btn-sm ${propFilter === 'all' ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => setPropFilter('all')}
              >
                Semua Properti ({ownedProps.length})
              </button>
              {ownedProps.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  className={`btn btn-sm ${propFilter === p.id ? 'btn-primary' : 'btn-ghost'}`}
                  onClick={() => setPropFilter(p.id)}
                >
                  {p.name}
                </button>
              ))}
            </div>
            <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: 'Semua' },
                { id: 'occupied', label: 'Terisi' },
                { id: 'empty', label: 'Kosong' },
                { id: 'locked', label: 'Gudang' },
              ].map((f) => (
                <button
                  key={f.id}
                  type="button"
                  className={`btn btn-sm ${roomFilter === f.id ? 'btn-accent' : 'btn-ghost'}`}
                  onClick={() => setRoomFilter(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {filteredRooms.length === 0 ? (
            <div className="info-card" style={{ textAlign: 'center' }}>
              <p className="card-meta">Tidak ada kamar yang cocok dengan filter saat ini.</p>
              <button type="button" className="btn btn-primary" onClick={() => onOpenModal?.('applicants')}>
                📋 Lihat Calon Penghuni
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {filteredRooms.map(({ propertyId, propertyName, room, happiness }) => (
                <div
                  key={`${propertyId}_${room.id}`}
                  className="info-card"
                  style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                    {room.tenant && (
                      <ChibiAvatar
                        name={room.tenant.name}
                        jobId={room.tenant.jobId}
                        avatarColor={room.tenant.avatarColor}
                        size={38}
                      />
                    )}
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 13.5 }}>
                        {room.tenant ? (
                          <>{room.tenant.name} </>
                        ) : room.unlocked ? (
                          '🚪 Kamar Kosong '
                        ) : (
                          '🪵 Gudang Terkunci '
                        )}
                        <span className="pill-tag">
                          Kamar {room.code} ({propertyName})
                        </span>
                      </div>
                      <div className="card-meta">
                        {room.tenant
                          ? `${room.tenant.jobIcon} ${room.tenant.jobName} · Sewa ${formatShortRp(room.rent)}/bln · Mood ${happiness}% · ${renderHearts(room.tenant.hearts ?? room.tenant.affinity ?? 1)}`
                          : room.unlocked
                            ? `Siap huni · Sewa ${formatShortRp(room.rent)}/bln · Kondisi ${Math.round(room.condition)}%`
                            : `Biaya buka gudang: ${formatShortRp(room.unlockCost)} (${room.unlockMinutes || 1}m Tukang)`}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => {
                      onClose();
                      onSelectRoom?.(propertyId, room.id);
                    }}
                  >
                    Buka Kamar
                  </button>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* Tab 3: Level Roadmap (XP 60*(L-1)^2) & 21 Pencapaian */}
      {tab === 'level' && (
        <>
          <div className="info-card" style={{ background: 'var(--accent-soft)', borderColor: 'var(--accent)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <div>
                <div className="font-display" style={{ fontSize: 19 }}>
                  Level {state.level} · {LEVEL_TITLES[state.level - 1]?.title}
                </div>
                <div className="card-meta">
                  XP: <strong>{state.xp}</strong>
                  {state.level < 60
                    ? ` / ${nextLvCfg.xpRequired} XP (Lv ${nextLvCfg.level} hadiah ${formatShortRp(nextLvCfg.cashReward)})`
                    : ' (Level Maksimal)'}
                </div>
              </div>
              {(state.pendingLevelUps?.length || 0) > 0 && (
                <button type="button" className="btn btn-accent" onClick={() => gameStore.claimLevelUp()}>
                  🎁 Klaim Hadiah Level!
                </button>
              )}
            </div>
          </div>

          <h3 className="font-display" style={{ margin: '4px 0 0', fontSize: 16 }}>
            🏅 21 Pencapaian Juragan ({(state.achievementsUnlocked || []).length}/{ACHIEVEMENTS.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {ACHIEVEMENTS.map((ach) => {
              const prog = state.missions.stats[ach.metric] || 0;
              const unlockedAch = (state.achievementsUnlocked || []).includes(ach.id) || prog >= ach.target;
              const claimed = state.achievementsClaimed.includes(ach.id);
              const ready = unlockedAch && !claimed;
              return (
                <div
                  key={ach.id}
                  className="info-card"
                  style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}
                >
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 13.5 }}>
                      {unlockedAch ? '🏅 ' : '🔒 '}
                      {ach.title}
                    </div>
                    <div className="card-meta">
                      {ach.desc} ({Math.min(prog, ach.target)}/{ach.target}) · +{ach.xp} XP, +{ach.diamonds}💎
                    </div>
                  </div>
                  {claimed ? (
                    <span className="pill-tag pos">✓ Selesai</span>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={!ready}
                      onClick={() => gameStore.claimAchievement(ach.id)}
                    >
                      {ready ? `Klaim +${ach.diamonds}💎` : `${Math.min(prog, ach.target)}/${ach.target}`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          <h3 className="font-display" style={{ margin: '4px 0 0', fontSize: 16 }}>
            🗺️ Peta 60 Level (Kurva 60×(L-1)²)
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 6 }}>
            {LEVEL_TITLES.slice(0, Math.min(60, state.level + 12)).map((lv) => (
              <div
                key={lv.level}
                className="stat-card"
                style={{
                  padding: 8,
                  background: lv.level <= state.level ? 'var(--brand-soft)' : '#fff',
                  borderColor: lv.level === state.level ? 'var(--brand)' : 'var(--border-subtle)',
                }}
              >
                <div style={{ fontWeight: 800, fontSize: 12 }}>
                  Lv {lv.level} · {lv.title}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)' }}>
                  {lv.level === 1
                    ? '0 XP · Awal'
                    : `${lv.xpRequired} XP · +${formatShortRp(lv.cashReward)} · +${lv.diamondReward}💎`}
                </div>
              </div>
            ))}
          </div>
        </>
      )}

      {/* Tab 4: Multi-Slot Save & JSON Export/Import */}
      {tab === 'akun' && (
        <>
          {saveMsg && <div className="pill-tag pos">{saveMsg}</div>}
          <div className="info-card">
            <div style={{ fontWeight: 800, fontSize: 14 }}>💾 Slot Penyimpanan Lokal</div>
            {saveSlots.map((sl) => (
              <div
                key={sl.slotId}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '8px 0',
                  borderBottom: '1px solid var(--border-subtle)',
                  gap: 8,
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: 13, textTransform: 'uppercase' }}>{sl.slotId}</div>
                  <div className="card-meta" style={{ fontSize: 11.5 }}>
                    {sl.empty
                      ? 'Slot kosong'
                      : `${sl.kosName} (Lv ${sl.level}) · Bln ${sl.month} H${sl.day} · ${formatShortRp(sl.cash)}`}
                  </div>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() => {
                      gameStore.saveToSlot(sl.slotId);
                      setSaveMsg(`Tersimpan ke ${sl.slotId}!`);
                    }}
                  >
                    Simpan
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={sl.empty}
                    onClick={() => {
                      const res = gameStore.loadFromSlot(sl.slotId);
                      setSaveMsg(res.ok ? `Berhasil muat ${sl.slotId}!` : res.reason);
                    }}
                  >
                    Muat
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="info-card">
            <div style={{ fontWeight: 800, fontSize: 14 }}>📦 Export & Import Save JSON</div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn-accent btn-sm"
                onClick={() => {
                  const raw = gameStore.exportSaveJson();
                  setImportText(raw);
                  if (navigator.clipboard) navigator.clipboard.writeText(raw).catch(() => {});
                  setSaveMsg('JSON save disalin ke kotak dan clipboard!');
                }}
              >
                📋 Export JSON
              </button>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={!importText.trim()}
                onClick={() => {
                  const res = gameStore.importSaveJson(importText);
                  setSaveMsg(res.ok ? 'Save JSON berhasil dimuat!' : res.reason);
                }}
              >
                📥 Import JSON
              </button>
            </div>
            <textarea
              className="input-field"
              rows={3}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="Tempel kode JSON save di sini untuk memuat..."
              style={{ fontFamily: 'monospace', fontSize: 11 }}
            />
          </div>
        </>
      )}
    </ModalFrame>
  );
}
