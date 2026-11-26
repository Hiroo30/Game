import React, { useState } from 'react';
import {
  LEVEL_TITLES,
  PETS,
  PROFILE_FRAMES,
  PROFILE_TITLES,
  ROOF_COLORS,
  ROOF_SHAPES,
  SIGNBOARDS,
  STAIR_STYLES,
  WALL_PAINTS,
  YARD_PROPS,
} from '../game/data.js';
import { formatShortRp, gameStore, useGameStore } from '../game/store.js';
import { ModalFrame } from './ModalFrame.jsx';
import { ChibiAvatar } from './RoomModals.jsx';
import { sfx } from '../audio/sfx.js';

const PROP_CAMERA_MAP = {
  kos_utama: 'overview',
  kos_cabang: 'blokB',
  kos_ketiga: 'blokC',
};

const BUILDING_SECTIONS = [
  { id: 'wall', title: 'CAT & MOTIF DINDING', list: WALL_PAINTS, ownedKey: 'ownedPaints', propKey: 'wallPaint', fallback: 'mint' },
  { id: 'roofShape', title: 'BENTUK GENTENG', list: ROOF_SHAPES, ownedKey: 'ownedRoofShapes', propKey: 'roofShape', fallback: 'datar' },
  { id: 'roofColor', title: 'WARNA ATAP', list: ROOF_COLORS, ownedKey: 'ownedRoofColors', propKey: 'roofColor', fallback: 'putih' },
  { id: 'stairs', title: 'TANGGA', list: STAIR_STYLES, ownedKey: 'ownedStairs', propKey: 'stairStyle', fallback: 'beton' },
  { id: 'signboard', title: 'PAPAN NAMA', list: SIGNBOARDS, ownedKey: 'ownedSignboards', propKey: 'signboard', fallback: 'kuning' },
];

function getWallSwatchBackground(item) {
  if (item.pattern === 'rainbow') {
    return 'linear-gradient(135deg, #f43f5e, #facc15, #22c55e, #3b82f6)';
  }
  if (item.pattern === 'polkadot') {
    return `radial-gradient(circle, #ffffff 22%, ${item.color} 25%)`;
  }
  if (item.pattern === 'stripes') {
    return `repeating-linear-gradient(90deg, ${item.color} 0 5px, #3b82f6 5px 8px)`;
  }
  if (item.pattern === 'checker') {
    return `conic-gradient(${item.color} 90deg, #c95f52 90deg 180deg, ${item.color} 180deg 270deg, #c95f52 270deg)`;
  }
  if (item.pattern === 'brick') {
    return `repeating-linear-gradient(0deg, ${item.color} 0 7px, #f3e5d8 7px 9px)`;
  }
  if (item.pattern === 'love') {
    return `radial-gradient(circle at 50% 50%, #e11d48 18%, ${item.color} 22%)`;
  }
  return item.color || '#f1f5f9';
}

function getSignboardPreviewStyle(item) {
  switch (item.id) {
    case 'kayu_ukir':
      return { background: '#7c3f1d', color: '#fef3c7', border: '1.5px solid #451a03' };
    case 'akrilik':
      return { background: '#e0f2fe', color: '#0369a1', border: '1.5px solid #38bdf8' };
    case 'neon':
      return { background: '#1e1b2e', color: '#f472b6', border: '1.5px solid #ec4899' };
    case 'led':
      return { background: '#0f172a', color: '#4ade80', border: '1.5px solid #22c55e' };
    default:
      return { background: '#f2c230', color: '#1f5c4a', border: '1.5px solid #1f5c4a' };
  }
}

export function HiasKosSheet({
  previewCosmetic = null,
  onPreviewCosmetic,
  previewPaintId = null,
  onPreviewPaint,
  onClose,
}) {
  const state = useGameStore((s) => s);
  const [tab, setTab] = useState('gedung');
  const [targetProp, setTargetProp] = useState(() => state.activePropertyId || 'kos_utama');
  const [selectedCat, setSelectedCat] = useState('wall');
  const [err, setErr] = useState('');

  const prop = state.properties[targetProp] || state.properties.kos_utama;
  const effectivePreview =
    previewCosmetic || (previewPaintId ? { category: 'wall', id: previewPaintId } : null);

  const activeSection =
    BUILDING_SECTIONS.find((c) => c.id === (effectivePreview?.category || selectedCat)) ||
    BUILDING_SECTIONS[0];
  const equippedId = prop[activeSection.propKey] || activeSection.fallback;
  const activeItemId =
    effectivePreview && effectivePreview.category === activeSection.id
      ? effectivePreview.id
      : equippedId;
  const activeItem =
    activeSection.list.find((it) => it.id === activeItemId) || activeSection.list[0];
  const ownedList = state.cosmetics?.[activeSection.ownedKey] || [];
  const isOwned = ownedList.includes(activeItemId) || Boolean(activeItem?.isDefault);
  const isEquipped = equippedId === activeItemId;

  const setPreview = (next) => {
    if (next?.category) setSelectedCat(next.category);
    onPreviewCosmetic?.(next);
    if (onPreviewPaint) {
      onPreviewPaint(next && next.category === 'wall' ? next.id : null);
    }
  };

  const handleClose = () => {
    setPreview(null);
    sfx.play('close');
    onClose?.();
  };

  const handleBuyOrApply = (currency) => {
    const res = gameStore.buyOrEquipBuildingCosmetic(
      activeSection.id,
      activeItemId,
      targetProp,
      currency
    );
    if (!res.ok) {
      setErr(res.reason);
      sfx.play('warn');
    } else {
      setErr('');
      setPreview(null);
    }
  };

  const activeTitleObj = PROFILE_TITLES.find((t) => t.id === state.cosmetics?.activeTitle);
  const activeFrameId = state.cosmetics?.activeFrame || 'classic';

  return (
    <div className="hias-overlay" role="dialog" aria-label="Hias Kos">
      {/* Top Pure-White Floating Bar */}
      <div className="hias-top-header">
        <div>
          <div style={{ fontSize: 10.5, fontWeight: 800, color: 'var(--brand)', letterSpacing: 0.7 }}>
            ✨ HIAS KOS
          </div>
          <div style={{ fontSize: 17, fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1.2 }}>
            {state.kosName}
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--text-primary)' }}>
            💎 {state.diamonds}
          </span>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            style={{ borderRadius: 999, padding: '6px 14px' }}
            onClick={handleClose}
          >
            Selesai
          </button>
        </div>
      </div>

      {/* Centered White Bottom Sheet Panel */}
      <div className="hias-sheet">
        {/* 3 Main Tabs */}
        <div className="hias-pill-tabs">
          {[
            { id: 'gedung', label: '🏠 Gedung' },
            { id: 'halaman', label: '🐕 Halaman' },
            { id: 'profil', label: '🏆 Profil' },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              className={`hias-pill-tab ${tab === t.id ? 'active' : ''}`}
              onClick={() => {
                sfx.play('click');
                setTab(t.id);
              }}
            >
              {t.label}
            </button>
          ))}
        </div>

        {err && <div className="pill-tag neg">⚠️ {err}</div>}

        {/* Tab 1: Gedung (Property Selector + All 5 Stacked Sections with Live Preview) */}
        {tab === 'gedung' && (
          <>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              <div style={{ display: 'flex', gap: 7, flexWrap: 'wrap' }}>
                {[
                  { id: 'kos_utama', label: 'Kos utama' },
                  { id: 'kos_cabang', label: 'Kos kedua' },
                  { id: 'kos_ketiga', label: 'Kos ketiga' },
                ].map((p) => {
                  const owned = Boolean(state.properties[p.id]?.owned);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      className={`btn btn-sm ${targetProp === p.id ? 'btn-primary' : 'btn-ghost'}`}
                      style={{ borderRadius: 999, padding: '5px 12px' }}
                      disabled={!owned}
                      onClick={() => {
                        sfx.play('click');
                        setTargetProp(p.id);
                        setPreview(null);
                        gameStore.setActiveProperty(p.id);
                        gameStore.setCameraTarget(PROP_CAMERA_MAP[p.id] || 'overview');
                      }}
                    >
                      {!owned && '🔒 '}
                      {p.label}
                    </button>
                  );
                })}
              </div>
              <p className="card-meta" style={{ fontSize: 11.5 }}>
                Kos kedua &amp; ketiga bisa dihias juga setelah kamu memilikinya. Item yang dibeli sekarang bisa dipakai di sana nanti.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {BUILDING_SECTIONS.map((sec) => {
                const secOwned = state.cosmetics?.[sec.ownedKey] || [];
                const secEquipped = prop[sec.propKey] || sec.fallback;
                const secPreviewId =
                  effectivePreview && effectivePreview.category === sec.id
                    ? effectivePreview.id
                    : null;

                return (
                  <div key={sec.id}>
                    <div className="hias-section-title">{sec.title}</div>
                    <div className="paint-swatch-grid">
                      {sec.list.map((item) => {
                        const owned = secOwned.includes(item.id) || Boolean(item.isDefault);
                        const equipped = secEquipped === item.id;
                        const selected = secPreviewId
                          ? secPreviewId === item.id
                          : activeSection.id === sec.id && equipped;

                        return (
                          <button
                            key={item.id}
                            type="button"
                            className={`paint-swatch-card ${selected ? 'active' : ''}`}
                            onClick={() => {
                              sfx.play('click');
                              setPreview({ category: sec.id, id: item.id });
                              setErr('');
                            }}
                          >
                            {sec.id === 'signboard' ? (
                              <span
                                className="signboard-mini-preview"
                                style={getSignboardPreviewStyle(item)}
                              >
                                KOS
                              </span>
                            ) : (
                              <div
                                className="paint-swatch-circle"
                                style={{
                                  background:
                                    sec.id === 'wall'
                                      ? getWallSwatchBackground(item)
                                      : item.color || '#f1f5f9',
                                  display: 'flex',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                  fontSize: 16,
                                }}
                              >
                                {sec.id === 'roofShape' ? item.icon || '' : ''}
                              </div>
                            )}
                            <div>
                              <div style={{ fontWeight: 800, fontSize: 12, lineHeight: 1.2 }}>
                                {item.name}
                              </div>
                              <div
                                style={{
                                  fontSize: 11,
                                  fontWeight: 700,
                                  marginTop: 2,
                                  color: equipped
                                    ? 'var(--brand)'
                                    : owned
                                      ? 'var(--text-secondary)'
                                      : 'var(--info)',
                                }}
                              >
                                {equipped
                                  ? 'Dipakai'
                                  : owned
                                    ? 'Dimiliki'
                                    : `💎 ${item.diamondCost}`}
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Sticky Footer Action Strip (Preserving both Diamond & Cash purchase!) */}
            <div className="hias-footer">
              <span className="card-meta" style={{ fontSize: 12 }}>
                {isEquipped
                  ? `Yang terpasang: ${activeItem.name}. Ketuk pilihan lain untuk pratinjau langsung.`
                  : `Pratinjau langsung: ${activeItem.name}`}
              </span>

              {!isEquipped && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {isOwned ? (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      onClick={() => handleBuyOrApply('diamond')}
                    >
                      Pasang Sekarang
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => handleBuyOrApply('diamond')}
                      >
                        Beli 💎 {activeItem.diamondCost}
                      </button>
                      <button
                        type="button"
                        className="btn btn-accent btn-sm"
                        onClick={() => handleBuyOrApply('cash')}
                      >
                        Beli {formatShortRp(activeItem.cashCost)}
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </>
        )}

        {/* Tab 2: Halaman (6 Pets & 7 Yard Decor with Real Passive Buffs) */}
        {tab === 'halaman' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingBottom: 14 }}>
            <div className="hias-section-title">
              HEWAN PELIHARAAN ({PETS.length} ITEM · EFEK PASIF NYATA)
            </div>
            <div className="stat-grid-2">
              {PETS.map((pet) => {
                const owned = state.cosmetics.ownedPets.includes(pet.id);
                const active = state.cosmetics.activePets.includes(pet.id);
                return (
                  <div key={pet.id} className="info-card" style={{ padding: 10 }}>
                    <div style={{ fontWeight: 800, fontSize: 13.5 }}>
                      {pet.icon} {pet.name}
                    </div>
                    <p className="card-meta" style={{ fontSize: 11.5 }}>
                      {pet.desc}
                    </p>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {pet.moodBonus && <span className="pill-tag pos">+{pet.moodBonus} Mood</span>}
                      {pet.securityBonus && <span className="pill-tag pos">+{pet.securityBonus} Aman</span>}
                      {pet.repBonus && <span className="pill-tag gold">+{pet.repBonus} Rep</span>}
                      {pet.cleanlinessBonus && <span className="pill-tag pos">+{pet.cleanlinessBonus} Bersih</span>}
                      {pet.rentBonusPct && <span className="pill-tag gold">+{Math.round(pet.rentBonusPct * 100)}% Sewa</span>}
                    </div>
                    {owned ? (
                      <button
                        type="button"
                        className={`btn btn-sm ${active ? 'btn-primary' : 'btn-ghost'}`}
                        onClick={() => gameStore.buyOrTogglePet(pet.id)}
                      >
                        {active ? '✓ Aktif di Halaman' : 'Tampilkan'}
                      </button>
                    ) : (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            const r = gameStore.buyOrTogglePet(pet.id, 'diamond');
                            if (!r.ok) setErr(r.reason);
                          }}
                        >
                          💎 {pet.diamondCost}
                        </button>
                        <button
                          type="button"
                          className="btn btn-accent btn-sm"
                          onClick={() => {
                            const r = gameStore.buyOrTogglePet(pet.id, 'cash');
                            if (!r.ok) setErr(r.reason);
                          }}
                        >
                          {formatShortRp(pet.cashCost)}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="hias-section-title">
              DEKORASI HALAMAN ({YARD_PROPS.length} ITEM · EFEK PASIF NYATA)
            </div>
            <div className="stat-grid-2">
              {YARD_PROPS.map((item) => {
                const owned = state.cosmetics.ownedYardProps.includes(item.id);
                const active = state.cosmetics.activeYardProps.includes(item.id);
                return (
                  <div key={item.id} className="info-card" style={{ padding: 10 }}>
                    <div style={{ fontWeight: 800, fontSize: 13.5 }}>
                      {item.icon} {item.name}
                    </div>
                    <p className="card-meta" style={{ fontSize: 11.5 }}>
                      {item.desc}
                    </p>
                    <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                      {item.moodBonus && <span className="pill-tag pos">+{item.moodBonus} Mood</span>}
                      {item.repBonus && <span className="pill-tag gold">+{item.repBonus} Rep</span>}
                      {item.securityBonus && <span className="pill-tag pos">+{item.securityBonus} Aman</span>}
                      {item.cleanlinessBonus && <span className="pill-tag pos">+{item.cleanlinessBonus} Bersih</span>}
                      {item.rentBonusPct && <span className="pill-tag gold">+{Math.round(item.rentBonusPct * 100)}% Sewa</span>}
                    </div>
                    {owned ? (
                      <button
                        type="button"
                        className={`btn btn-sm ${active ? 'btn-primary' : 'btn-ghost'}`}
                        onClick={() => gameStore.buyOrToggleYardProp(item.id)}
                      >
                        {active ? '✓ Terpasang' : 'Pasang'}
                      </button>
                    ) : (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            const r = gameStore.buyOrToggleYardProp(item.id, 'diamond');
                            if (!r.ok) setErr(r.reason);
                          }}
                        >
                          💎 {item.diamondCost}
                        </button>
                        <button
                          type="button"
                          className="btn btn-accent btn-sm"
                          onClick={() => {
                            const r = gameStore.buyOrToggleYardProp(item.id, 'cash');
                            if (!r.ok) setErr(r.reason);
                          }}
                        >
                          {formatShortRp(item.cashCost)}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab 3: Profil (Live Signboard & Leaderboard Previews + Bingkai + Gelar) */}
        {tab === 'profil' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, paddingBottom: 14 }}>
            <div className="stat-grid-2">
              <div className="info-card" style={{ background: '#f8faf9', alignItems: 'flex-start' }}>
                <div className="hias-section-title" style={{ margin: 0 }}>
                  PRATINJAU PAPAN NAMA
                </div>
                <div className="signboard" data-frame={activeFrameId} style={{ cursor: 'default' }}>
                  <div className="hud-kos-name">
                    {state.isJuragan ? '👑 ' : ''}
                    {state.kosName}
                  </div>
                  <div className="hud-kos-sub">
                    <span>Lv {state.level}</span>
                    {activeTitleObj && (
                      <span>
                        · {activeTitleObj.icon} {activeTitleObj.name}
                      </span>
                    )}
                  </div>
                </div>
              </div>

              <div className="info-card" style={{ background: '#f8faf9' }}>
                <div className="hias-section-title" style={{ margin: 0 }}>
                  PRATINJAU DI LEADERBOARD
                </div>
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                    padding: '8px 10px',
                    borderRadius: 10,
                    background: '#fff9e3',
                    border: '1px solid #f2c230',
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 800, fontSize: 13 }}>
                      {state.isJuragan ? '👑 ' : ''}
                      {state.kosName} <span className="pill-tag pos">Kamu</span>
                    </div>
                    <div className="card-meta" style={{ fontSize: 11 }}>
                      {state.ownerName} · {LEVEL_TITLES[state.level - 1]?.title}
                      {activeTitleObj ? ` · ${activeTitleObj.icon} ${activeTitleObj.name}` : ''}
                    </div>
                  </div>
                  <span style={{ fontWeight: 800, fontSize: 12, color: 'var(--brand-dark)' }}>
                    Lv {state.level}
                  </span>
                </div>
              </div>
            </div>

            <div className="hias-section-title">BINGKAI NAMA</div>
            <div className="stat-grid-2">
              {PROFILE_FRAMES.map((fr) => {
                const owned = state.cosmetics.ownedFrames.includes(fr.id) || Boolean(fr.isDefault);
                const equipped = activeFrameId === fr.id;
                return (
                  <div
                    key={fr.id}
                    className="info-card"
                    style={{ borderColor: fr.borderColor, background: fr.bgColor, padding: 10 }}
                  >
                    <div style={{ fontWeight: 800, fontSize: 13 }}>{fr.name}</div>
                    {equipped ? (
                      <span className="pill-tag pos">✓ Dipakai</span>
                    ) : owned ? (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => gameStore.buyOrEquipFrame(fr.id)}
                      >
                        Pakai Bingkai
                      </button>
                    ) : (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            const r = gameStore.buyOrEquipFrame(fr.id, 'diamond');
                            if (!r.ok) setErr(r.reason);
                          }}
                        >
                          💎 {fr.diamondCost}
                        </button>
                        <button
                          type="button"
                          className="btn btn-accent btn-sm"
                          onClick={() => {
                            const r = gameStore.buyOrEquipFrame(fr.id, 'cash');
                            if (!r.ok) setErr(r.reason);
                          }}
                        >
                          {formatShortRp(fr.cashCost)}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div className="hias-section-title">
              GELAR JURAGAN ({PROFILE_TITLES.length} ITEM · BONUS REPUTASI)
            </div>
            <div className="stat-grid-2">
              {PROFILE_TITLES.map((tl) => {
                const owned = (state.cosmetics.ownedTitles || []).includes(tl.id);
                const equipped = state.cosmetics.activeTitle === tl.id;
                return (
                  <div key={tl.id} className="info-card" style={{ padding: 10 }}>
                    <div style={{ fontWeight: 800, fontSize: 13 }}>
                      {tl.icon} {tl.name}
                    </div>
                    <span className="pill-tag gold">+{tl.repBonus} Reputasi</span>
                    {owned ? (
                      <button
                        type="button"
                        className={`btn btn-sm ${equipped ? 'btn-primary' : 'btn-ghost'}`}
                        onClick={() => gameStore.buyOrEquipTitle(tl.id)}
                      >
                        {equipped ? '✓ Dipakai' : 'Pasang Gelar'}
                      </button>
                    ) : (
                      <div style={{ display: 'flex', gap: 6 }}>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => {
                            const r = gameStore.buyOrEquipTitle(tl.id, 'diamond');
                            if (!r.ok) setErr(r.reason);
                          }}
                        >
                          💎 {tl.diamondCost}
                        </button>
                        <button
                          type="button"
                          className="btn btn-accent btn-sm"
                          onClick={() => {
                            const r = gameStore.buyOrEquipTitle(tl.id, 'cash');
                            if (!r.ok) setErr(r.reason);
                          }}
                        >
                          {formatShortRp(tl.cashCost)}
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function PesanModal({ initialPropertyId = null, initialRoomId = null, onClose }) {
  const state = useGameStore((s) => s);
  const [err, setErr] = useState('');
  const [selectedChatId, setSelectedChatId] = useState(() => {
    if (initialRoomId) {
      const found = (state.chats || []).find(
        (c) =>
          c.roomId === initialRoomId &&
          (!initialPropertyId || (c.propertyId || 'kos_utama') === initialPropertyId)
      );
      if (found) return found.id;
    }
    return state.chats?.[0]?.id || null;
  });

  const chats = state.chats || [];
  const unreadCount = chats.filter((c) => !c.replied).length;
  const activeChat = chats.find((c) => c.id === selectedChatId) || chats[0] || null;

  let rawAffinity = 1;
  if (activeChat) {
    const prop = state.properties[activeChat.propertyId];
    const room = prop?.rooms?.find((r) => r.id === activeChat.roomId);
    if (room?.tenant) rawAffinity = room.tenant.hearts ?? room.tenant.affinity ?? 1;
  }
  const affinity = Math.max(0, Math.min(5, Math.round(Number(rawAffinity) || 0)));

  const handleBulkAction = (res) => {
    if (res && !res.ok && res.reason) {
      setErr(res.reason);
      sfx.play('warn');
    } else {
      setErr('');
    }
  };

  return (
    <ModalFrame title="Pesan Penghuni" icon="💬" onClose={onClose} maxWidth={680}>
      {err && <div className="pill-tag neg">⚠️ {err}</div>}

      {/* Bulk Chat Toolbar (matching papikos) */}
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="card-meta" style={{ fontSize: 12 }}>
          {unreadCount > 0 ? `${unreadCount} pesan menunggu balasanmu.` : 'Semua pesan sudah terbaca.'}
        </span>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={unreadCount === 0}
            onClick={() => handleBulkAction(gameStore.replyAllChats())}
          >
            ✅ Balas semua otomatis
          </button>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => handleBulkAction(gameStore.chatAllTenants())}
          >
            💬 Ajak ngobrol semua
          </button>
        </div>
      </div>

      {chats.length === 0 ? (
        <div className="info-card" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: 36 }}>💬</div>
          <p className="card-meta">Belum ada pesan masuk. Penghuni baru akan menyapamu di sini setelah menempati kamar!</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(170px, 220px) 1fr', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxHeight: 380, overflowY: 'auto' }}>
            {chats.map((c) => (
              <button
                key={c.id}
                type="button"
                className={`info-card ${activeChat?.id === c.id ? 'active' : ''}`}
                style={{
                  padding: 9,
                  textAlign: 'left',
                  cursor: 'pointer',
                  borderColor: activeChat?.id === c.id ? 'var(--brand)' : 'var(--border-subtle)',
                  background: activeChat?.id === c.id ? 'var(--brand-soft)' : '#fff',
                }}
                onClick={() => setSelectedChatId(c.id)}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7, minWidth: 0 }}>
                    <ChibiAvatar name={c.tenantName} size={30} />
                    <strong style={{ fontSize: 12.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {c.tenantName}
                    </strong>
                  </div>
                  {!c.replied && (
                    <span className="pill-tag neg" style={{ fontSize: 9.5 }}>
                      Baru
                    </span>
                  )}
                </div>
                <div className="card-meta" style={{ fontSize: 11 }}>
                  Kamar {c.roomCode} · Bln {c.createdAtMonth} H{c.createdAtDay}
                </div>
              </button>
            ))}
          </div>

          {activeChat && (
            <div className="info-card" style={{ justifyContent: 'space-between', minHeight: 280 }}>
              <div>
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    borderBottom: '1px solid var(--border-subtle)',
                    paddingBottom: 8,
                    marginBottom: 10,
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <ChibiAvatar name={activeChat.tenantName} size={38} />
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 14 }}>
                        {activeChat.tenantName} (Kamar {activeChat.roomCode})
                      </div>
                      <div style={{ fontSize: 11.5 }}>
                        Keakraban: {'❤️'.repeat(affinity)}
                        {'🤍'.repeat(5 - affinity)}
                      </div>
                    </div>
                  </div>
                </div>

                <div
                  style={{
                    background: 'var(--surface-soft)',
                    padding: '10px 13px',
                    borderRadius: '14px 14px 14px 4px',
                    fontSize: 13,
                    lineHeight: 1.45,
                    marginBottom: 12,
                  }}
                >
                  {activeChat.text}
                </div>

                {activeChat.replied && (
                  <div
                    style={{
                      background: 'var(--brand)',
                      color: '#fff',
                      padding: '10px 13px',
                      borderRadius: '14px 14px 4px 14px',
                      fontSize: 13,
                      marginLeft: 'auto',
                      maxWidth: '85%',
                    }}
                  >
                    {activeChat.replyChosen}
                  </div>
                )}
              </div>

              {!activeChat.replied ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
                  <div style={{ fontSize: 11.5, fontWeight: 800, color: 'var(--text-secondary)' }}>
                    Pilih balasanmu:
                  </div>
                  {activeChat.replies.map((rep, idx) => (
                    <button
                      key={idx}
                      type="button"
                      className="btn btn-ghost"
                      style={{ justifyContent: 'space-between', textAlign: 'left', fontSize: 12.5 }}
                      onClick={() => {
                        const res = gameStore.replyChat(activeChat.id, idx);
                        if (res && !res.ok && res.reason) {
                          setErr(res.reason);
                          sfx.play('warn');
                        } else {
                          setErr('');
                        }
                      }}
                    >
                      <span>{rep.label}</span>
                      <span
                        style={{
                          fontSize: 11,
                          color: rep.moodDelta >= 0 ? 'var(--brand)' : 'var(--danger)',
                          flexShrink: 0,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {rep.moodDelta >= 0 ? `+${rep.moodDelta} mood` : `${rep.moodDelta} mood`}
                        {rep.cashDelta < 0 ? ` · ${formatShortRp(rep.cashDelta)}` : ''}
                      </span>
                    </button>
                  ))}
                </div>
              ) : (
                <div className="pill-tag pos" style={{ justifyContent: 'center', marginTop: 10 }}>
                  ✓ Pesan sudah dibalas
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </ModalFrame>
  );
}
