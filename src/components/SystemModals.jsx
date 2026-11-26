import React, { useEffect, useMemo, useState } from 'react';
import {
  CAMERA_TARGETS,
  CHANGELOG_ITEMS,
  DAILY_LOGIN_REWARDS,
  getScaledMissions,
  INITIAL_CONFIG,
  KOS_JOGJA_TEASER,
  LEVEL_TITLES,
  MISSION_SCOPE_CHESTS,
  TIME_CONFIG,
  TIPS_LIST,
} from '../game/data.js';
import {
  CASH_TO_DIAMOND_PACKS,
  DIAMOND_TO_CASH_PACKS,
  INSTANT_BOOSTS,
  PAKET_JURAGAN,
} from '../game/wallet.js';
import { buildLeaderboard } from '../game/localApi.js';
import {
  calculateNetWorth,
  computeEffectiveSecurity,
  computeMonthlyBillsBreakdown,
  computeReputationTarget,
  formatRp,
  formatShortRp,
  gameStore,
  getTukangSpeedupCost,
  useGameStore,
} from '../game/store.js';
import { bgm, RADIO_CHANNELS } from '../audio/bgm.js';
import { sfx } from '../audio/sfx.js';
import { ModalFrame } from './ModalFrame.jsx';

function formatTukangRemaining(seconds) {
  const s = Math.max(0, Math.ceil(Number(seconds) || 0));
  if (s < 60) return `${s}d`;
  const totalMin = Math.floor(s / 60);
  const remSec = s % 60;
  if (totalMin < 60) {
    return remSec > 0 ? `${totalMin}m ${remSec}d` : `${totalMin}m`;
  }
  const hrs = Math.floor(totalMin / 60);
  const remMin = totalMin % 60;
  return remMin > 0 ? `${hrs}j ${remMin}m` : `${hrs}j`;
}

export function MisiModal({ onClose }) {
  const state = useGameStore((s) => s);
  const [tab, setTab] = useState('daily');
  const [err, setErr] = useState('');

  const todayNum = (state.month - 1) * TIME_CONFIG.daysPerMonth + state.day;
  const canClaimDaily = (state.dailyLogin?.lastClaimedDay || 0) < todayNum;
  const currentStreak = state.dailyLogin?.streak || 0;

  const scaled = useMemo(() => getScaledMissions(state.level), [state.level]);
  const list = scaled[tab] || [];
  const claimedIds = state.missions?.claimed || [];
  const chestsClaimed = state.missions?.chestsClaimed || [];
  const stats = state.missions?.stats || {};

  const scopeChest = scaled.chests?.[tab] || MISSION_SCOPE_CHESTS[tab];
  const claimedInTab = list.filter((m) => claimedIds.includes(m.id)).length;
  const totalInTab = list.length;
  const chestClaimed = chestsClaimed.includes(tab);
  const chestReady = totalInTab > 0 && claimedInTab >= totalInTab && !chestClaimed;
  const chestPct = Math.min(100, Math.round((claimedInTab / Math.max(1, totalInTab)) * 100));

  const countTabReady = (scope) => {
    const scopeList = scaled[scope] || [];
    const readyMissions = scopeList.filter(
      (m) => !claimedIds.includes(m.id) && (stats[m.metric] || 0) >= m.target
    ).length;
    const scopeChestReady =
      !chestsClaimed.includes(scope) &&
      scopeList.length > 0 &&
      scopeList.every((m) => claimedIds.includes(m.id));
    return readyMissions + (scopeChestReady ? 1 : 0);
  };

  const handleAction = (res) => {
    if (res && !res.ok && res.reason) {
      setErr(res.reason);
      sfx.play('warn');
    } else {
      setErr('');
    }
  };

  return (
    <ModalFrame
      title="Misi & Login Harian"
      icon="🎯"
      subtitle={`Skala Misi: ${scaled.tier?.label || 'Pemula (Lv 1-9)'}`}
      onClose={onClose}
      maxWidth={640}
    >
      {err && <div className="pill-tag neg">⚠️ {err}</div>}

      {/* 7-Day Daily Diamond Login Strip */}
      <div className="info-card" style={{ background: 'var(--accent-soft)', borderColor: 'var(--accent)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: 14 }}>🎁 Hadiah Login 7 Hari</div>
            <div className="card-meta" style={{ fontSize: 12 }}>
              Klaim Diamond gratis setiap hari game tanpa paywall!
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!canClaimDaily}
            onClick={() => handleAction(gameStore.claimDailyLogin())}
          >
            {canClaimDaily ? '✨ Klaim Hari Ini' : '✓ Sudah Diklaim'}
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6, marginTop: 6 }}>
          {DAILY_LOGIN_REWARDS.map((d) => {
            const claimed = d.day <= currentStreak;
            const isNext = d.day === (currentStreak % 7) + 1 && canClaimDaily;
            return (
              <div
                key={d.day}
                style={{
                  borderRadius: 11,
                  padding: '7px 4px',
                  textAlign: 'center',
                  background: claimed ? 'var(--brand)' : isNext ? '#fff' : 'rgba(255,255,255,0.72)',
                  color: claimed ? '#fff' : 'var(--text-primary)',
                  border: isNext ? '2px solid var(--brand)' : '1px solid rgba(0,0,0,0.08)',
                }}
              >
                <div style={{ fontSize: 10, fontWeight: 800 }}>H{d.day}</div>
                <div style={{ fontSize: 12.5, fontWeight: 800 }}>💎{d.diamonds}</div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mission Category Tabs */}
      <div className="tab-row">
        {[
          { id: 'daily', label: 'Harian' },
          { id: 'weekly', label: 'Mingguan' },
          { id: 'monthly', label: 'Bulanan' },
        ].map((t) => {
          const readyCount = countTabReady(t.id);
          return (
            <button
              key={t.id}
              type="button"
              className={`tab-btn ${tab === t.id ? 'brand-active' : ''}`}
              onClick={() => {
                sfx.play('click');
                setTab(t.id);
                setErr('');
              }}
            >
              <span>{t.label}</span>
              {readyCount > 0 && (
                <span
                  className="pill-tag gold"
                  style={{ marginLeft: 6, padding: '1px 6px', fontSize: 10.5 }}
                >
                  {readyCount}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Scope Bonus Chest Card */}
      {scopeChest && (
        <div
          className="info-card"
          style={{
            background: chestReady
              ? 'linear-gradient(135deg, #fff6d1 0%, #fce08b 100%)'
              : 'var(--brand-soft)',
            borderColor: chestReady ? '#e5a31d' : 'var(--brand)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div style={{ flex: 1, minWidth: 200 }}>
              <div style={{ fontWeight: 800, fontSize: 14, color: chestReady ? '#472c03' : 'var(--brand-dark)' }}>
                🎁 {scopeChest.name} ({claimedInTab}/{totalInTab})
              </div>
              <div className="card-meta" style={{ fontSize: 12, color: chestReady ? '#5c3c05' : 'var(--text-secondary)' }}>
                Bonus penyelesaian penuh: +{formatShortRp(scopeChest.cash)} · +{scopeChest.diamonds}💎 · +{scopeChest.xp} XP
              </div>
              <div className="meter-bar" style={{ marginTop: 6 }}>
                <div className={`meter-fill ${chestReady ? 'accent' : ''}`} style={{ width: `${chestPct}%` }} />
              </div>
            </div>
            {chestClaimed ? (
              <span className="pill-tag pos">✓ Peti Diklaim</span>
            ) : (
              <button
                type="button"
                className={`btn btn-sm ${chestReady ? 'btn-accent' : 'btn-primary'}`}
                disabled={!chestReady}
                onClick={() => handleAction(gameStore.claimScopeChest(tab))}
              >
                {chestReady ? '🎁 Klaim Peti' : `${claimedInTab}/${totalInTab}`}
              </button>
            )}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {list.map((m) => {
          const prog = stats[m.metric] || 0;
          const pct = Math.min(100, Math.round((prog / Math.max(1, m.target)) * 100));
          const claimed = claimedIds.includes(m.id);
          const ready = prog >= m.target && !claimed;

          return (
            <div key={m.id} className="info-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 800, fontSize: 13.5 }}>{m.title}</div>
                  <div className="card-meta" style={{ fontSize: 12 }}>
                    Hadiah: +{m.xp} XP · +{m.diamonds}💎 · +{formatShortRp(m.cash)}
                  </div>
                  <div className="meter-bar" style={{ marginTop: 6 }}>
                    <div className="meter-fill" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                {claimed ? (
                  <span className="pill-tag pos">✓ Selesai</span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={!ready}
                    onClick={() => handleAction(gameStore.claimMission(m.id))}
                  >
                    {ready ? 'Klaim' : `${Math.min(prog, m.target)}/${m.target}`}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </ModalFrame>
  );
}

export function TokoModal({ onClose, onOpenJuragan }) {
  const state = useGameStore((s) => s);
  const [err, setErr] = useState('');
  const [newKosName, setNewKosName] = useState(state.kosName || 'Kos Sejahtera');
  const [newOwnerName, setNewOwnerName] = useState(state.ownerName || 'Papi Budi');

  useEffect(() => {
    setNewKosName(state.kosName || 'Kos Sejahtera');
    setNewOwnerName(state.ownerName || 'Papi Budi');
  }, [state.kosName, state.ownerName]);

  const handleRes = (res) => {
    if (res && !res.ok && res.reason) {
      setErr(res.reason);
      sfx.play('warn');
    } else {
      setErr('');
    }
  };

  return (
    <ModalFrame
      title="Toko & Penukaran Diamond"
      icon="🛒"
      subtitle="100% bebas paywall QRIS! Semua item bisa didapat dengan mata uang dalam game."
      onClose={onClose}
      maxWidth={680}
      rightSlot={<span className="pill-tag gold">💎 {state.diamonds}</span>}
    >
      {err && <div className="pill-tag neg">⚠️ {err}</div>}

      {/* Paket Juragan Banner */}
      {!state.isJuragan && (
        <div
          className="info-card"
          style={{
            background: 'linear-gradient(135deg, #fff6d1 0%, #fce08b 100%)',
            borderColor: '#e5a31d',
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
          }}
        >
          <div>
            <div className="font-display" style={{ fontSize: 17, color: '#472c03' }}>
              👑 Paket Juragan (Bebas Paywall!)
            </div>
            <p className="card-meta" style={{ color: '#5c3c05' }}>
              Modal Rp 50jt + 500 Diamond + Idle 2 bulan game + Badge Juragan. Bisa diklaim via Uang Kos, Diamond, atau GRATIS di Lv 10!
            </p>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => onOpenJuragan?.()}>
            Lihat Paket
          </button>
        </div>
      )}

      {/* Gunakan Kartu Ganti Nama (muncul jika inventaris kartu > 0) */}
      {(state.renameCards || 0) > 0 && (
        <div className="info-card" style={{ background: 'var(--brand-soft)', borderColor: 'var(--brand)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ fontWeight: 800, fontSize: 14.5, color: 'var(--brand-dark)' }}>
              🪪 Gunakan Kartu Ganti Nama
            </div>
            <span className="pill-tag pos">Tersedia: {state.renameCards} kartu</span>
          </div>
          <div className="stat-grid-2">
            <div>
              <label className="stat-card-label" style={{ display: 'block', marginBottom: 4 }}>
                Nama Kos Baru
              </label>
              <input
                type="text"
                className="input-field"
                maxLength={28}
                value={newKosName}
                onChange={(e) => setNewKosName(e.target.value)}
                placeholder="Contoh: Kos Maharaja"
              />
            </div>
            <div>
              <label className="stat-card-label" style={{ display: 'block', marginBottom: 4 }}>
                Nama Juragan Baru
              </label>
              <input
                type="text"
                className="input-field"
                maxLength={24}
                value={newOwnerName}
                onChange={(e) => setNewOwnerName(e.target.value)}
                placeholder="Contoh: Papi Budi"
              />
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={!newKosName.trim() && !newOwnerName.trim()}
            onClick={() => handleRes(gameStore.renameKos(newKosName, newOwnerName))}
          >
            🪪 Ganti Nama Kos & Juragan (Pakai 1 Kartu)
          </button>
        </div>
      )}

      {/* Bantuan Instan (8 item) */}
      <h3 className="font-display" style={{ margin: 0, fontSize: 16 }}>
        ⚡ Bantuan Instan ({INSTANT_BOOSTS.length} Item)
      </h3>
      <div className="stat-grid-2">
        {INSTANT_BOOSTS.map((b) => (
          <div key={b.id} className="info-card" style={{ padding: 11 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
              <div style={{ fontWeight: 800, fontSize: 13.5 }}>
                {b.icon} {b.name}
              </div>
              {b.id === 'rent_boost_2x' && (state.bonus2xHoursRemaining || 0) > 0 && (
                <span className="pill-tag gold">Aktif {Math.ceil(state.bonus2xHoursRemaining)}j</span>
              )}
              {b.id === 'rival_shield' && (state.rivalShieldDays || 0) > 0 && (
                <span className="pill-tag pos">Aktif {state.rivalShieldDays}h</span>
              )}
              {b.id === 'rename_card' && (state.renameCards || 0) > 0 && (
                <span className="pill-tag pos">Punya {state.renameCards}</span>
              )}
            </div>
            <p className="card-meta" style={{ fontSize: 11.5 }}>
              {b.desc}
            </p>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={state.diamonds < b.diamondCost}
              onClick={() => handleRes(gameStore.useInstantBoost(b.id))}
            >
              Pakai (💎 {b.diamondCost})
            </button>
          </div>
        ))}
      </div>

      {/* Tukar Uang Kos -> Diamond */}
      <h3 className="font-display" style={{ margin: '4px 0 0', fontSize: 16 }}>
        💎 Tukar Uang Kos jadi Diamond
      </h3>
      <div className="stat-grid-2">
        {CASH_TO_DIAMOND_PACKS.map((pack) => (
          <div key={pack.id} className="info-card" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 10 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 13.5 }}>💎 {pack.label}</div>
              <span className="pill-tag gold">{pack.tag}</span>
            </div>
            <button
              type="button"
              className="btn btn-accent btn-sm"
              disabled={state.cash < pack.cashCost}
              onClick={() => handleRes(gameStore.exchangeCashToDiamonds(pack.id))}
            >
              {formatShortRp(pack.cashCost)}
            </button>
          </div>
        ))}
      </div>

      {/* Tukar Diamond -> Uang Kos (1D = Rp 100rb) */}
      <h3 className="font-display" style={{ margin: '4px 0 0', fontSize: 16 }}>
        💵 Tukar Diamond jadi Uang Kos (1 💎 = Rp 100rb)
      </h3>
      <div className="stat-grid-2">
        {DIAMOND_TO_CASH_PACKS.map((pack) => (
          <div key={pack.id} className="info-card" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 10 }}>
            <div style={{ fontWeight: 800, fontSize: 13 }}>+{formatShortRp(pack.cashGain)}</div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={state.diamonds < pack.diamonds}
              onClick={() => handleRes(gameStore.exchangeDiamondsToCash(pack.id))}
            >
              💎 {pack.diamonds}
            </button>
          </div>
        ))}
      </div>
    </ModalFrame>
  );
}

export function PaketJuraganModal({ onClose }) {
  const state = useGameStore((s) => s);
  const [err, setErr] = useState('');

  const claim = (method) => {
    const res = gameStore.buyPaketJuragan(method);
    if (!res.ok) {
      setErr(res.reason);
      sfx.play('warn');
    } else {
      setErr('');
    }
  };

  return (
    <ModalFrame
      title="Paket Juragan"
      icon="👑"
      onClose={onClose}
      maxWidth={540}
      headerStyle={{ background: 'linear-gradient(135deg, #ffe27a 0%, #f1b72e 100%)' }}
    >
      {err && <div className="pill-tag neg">{err}</div>}
      <div className="info-card" style={{ background: '#fffdf2', borderColor: '#f1c644' }}>
        <p className="card-meta" style={{ fontWeight: 700, color: '#5c3c05' }}>
          {PAKET_JURAGAN.subtitle}
        </p>
        <ul style={{ margin: '4px 0', paddingLeft: 18, display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13 }}>
          {PAKET_JURAGAN.benefitList.map((b, idx) => (
            <li key={idx} style={{ fontWeight: 600 }}>
              {b}
            </li>
          ))}
        </ul>
      </div>

      {state.isJuragan ? (
        <div className="pill-tag pos" style={{ padding: 12, justifyContent: 'center', fontSize: 14 }}>
          👑 Status Paket Juragan Sudah Aktif!
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={state.level < PAKET_JURAGAN.freeUnlockLevel}
            onClick={() => claim('level')}
          >
            🎁 Klaim GRATIS (Syarat Level {PAKET_JURAGAN.freeUnlockLevel} · Kamu Lv {state.level})
          </button>
          <button
            type="button"
            className="btn btn-accent"
            disabled={state.cash < PAKET_JURAGAN.cashCost}
            onClick={() => claim('cash')}
          >
            💵 Beli pakai Uang Kos ({formatShortRp(PAKET_JURAGAN.cashCost)})
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={state.diamonds < PAKET_JURAGAN.diamondCost}
            onClick={() => claim('diamond')}
          >
            💎 Beli pakai Diamond ({PAKET_JURAGAN.diamondCost} 💎)
          </button>
        </div>
      )}
    </ModalFrame>
  );
}

export function PeringkatModal({ onClose }) {
  const state = useGameStore((s) => s);
  const [sortBy, setSortBy] = useState('netWorth');
  const [visitedId, setVisitedId] = useState(null);

  const netWorth = useMemo(() => calculateNetWorth(state), [state]);
  const totalFloors = Object.values(state.properties)
    .filter((p) => p.owned)
    .reduce((sum, p) => sum + (p.floors || 1), 0);

  const likedIds = state.likedNpcIds || [];

  const entries = useMemo(() => {
    const raw = buildLeaderboard(
      {
        kosName: state.kosName,
        ownerName: state.ownerName,
        isJuragan: state.isJuragan,
        level: state.level,
        floors: totalFloors,
        netWorth,
        likes: state.likes,
        rating: Math.min(5, 3.8 + state.reputation / 80),
      },
      sortBy
    );
    return raw.map((e) => ({
      ...e,
      likedByMe: !e.isPlayer && likedIds.includes(e.id),
      displayLikes: e.likes + (!e.isPlayer && likedIds.includes(e.id) ? 1 : 0),
    }));
  }, [state, netWorth, totalFloors, sortBy, likedIds]);

  const visitedEntry = entries.find((e) => e.id === visitedId) || null;
  const medalForRank = (rank) => (rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : `${rank}`);
  const [shareNote, setShareNote] = useState('');

  const handleShareRank = () => {
    const myRank = entries.find((e) => e.isPlayer)?.rank || 1;
    const text = `🏆 ${state.kosName} (${state.ownerName}) peringkat #${myRank} CEO Kos terkaya · Aset ${formatShortRp(netWorth)} · Lv ${state.level}!`;
    if (navigator.clipboard) navigator.clipboard.writeText(text).catch(() => {});
    sfx.play('good');
    setShareNote('Kartu peringkat disalin! Siap dipamerin ke medsos.');
  };

  return (
    <ModalFrame
      title="Mami & Papi CEO Kos terkaya"
      icon="🏆"
      subtitle="Diurutkan dari total kekayaan 🏦 (uang tunai + nilai gedung + bisnis)."
      onClose={onClose}
      maxWidth={660}
      headerStyle={{ borderBottom: 'none', paddingBottom: 6 }}
    >
      <div className="seg" role="tablist" aria-label="Urutan peringkat">
        {[
          { id: 'netWorth', label: '🏦 Kekayaan' },
          { id: 'level', label: '⭐ Level' },
          { id: 'likes', label: '❤️ Keren' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={sortBy === t.id}
            className={`seg-btn ${sortBy === t.id ? 'is-active' : ''}`}
            onClick={() => setSortBy(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div
        style={{
          background: '#dff2e7',
          color: 'var(--brand-dark)',
          borderRadius: 12,
          padding: '8px 12px',
          fontSize: 12.5,
          fontWeight: 700,
          textAlign: 'center',
        }}
      >
        👀 Ketuk kos mana saja untuk berkunjung &amp; kasih ❤️ Keren!
      </div>

      {shareNote && <div className="pill-tag pos" style={{ justifyContent: 'center' }}>📣 {shareNote}</div>}

      {/* Interactive Kunjungi Preview Card */}
      {visitedEntry && (
        <div className="info-card" style={{ background: '#f5fbf7', borderColor: 'var(--brand)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 15, color: 'var(--brand-dark)' }}>
                🏠 Mengunjungi {visitedEntry.juragan ? '👑 ' : ''}{visitedEntry.kosName}
              </div>
              <div className="card-meta" style={{ fontSize: 12 }}>
                Pemilik: <strong>{visitedEntry.ownerName}</strong> · Level {visitedEntry.level} · {visitedEntry.floors} Lantai · ⭐ {visitedEntry.rating} · Aset {formatShortRp(visitedEntry.netWorth)}
              </div>
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                type="button"
                className={`btn btn-sm ${visitedEntry.likedByMe ? 'btn-accent' : 'btn-primary'}`}
                onClick={() => gameStore.toggleLikeNpc(visitedEntry.id)}
              >
                {visitedEntry.likedByMe ? '❤️ Sudah Keren!' : '❤️ Keren!'} ({visitedEntry.displayLikes})
              </button>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setVisitedId(null)}>
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
        {entries.map((entry) => (
          <div
            key={entry.id}
            className="info-card"
            onClick={() => {
              if (!entry.isPlayer) {
                sfx.play('click');
                setVisitedId(entry.id);
              }
            }}
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '10px 13px',
              background: entry.isPlayer ? '#fff9e3' : '#fff',
              borderColor: entry.isPlayer ? '#f2c230' : 'var(--border-subtle)',
              cursor: entry.isPlayer ? 'default' : 'pointer',
              gap: 8,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
              <div
                className="font-display"
                style={{
                  width: 32,
                  height: 32,
                  borderRadius: '50%',
                  background: entry.rank <= 3 ? '#fff3c4' : 'var(--surface-soft)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: entry.rank <= 3 ? 16 : 12.5,
                  flexShrink: 0,
                }}
              >
                {medalForRank(entry.rank)}
              </div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 800, fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                  <span>
                    {entry.juragan ? '👑 ' : ''}
                    {entry.kosName}
                  </span>
                  {entry.juragan && <span className="pill-tag gold">Juragan</span>}
                  {entry.isPlayer && <span className="pill-tag pos">Kamu</span>}
                </div>
                <div className="card-meta" style={{ fontSize: 11.5 }}>
                  {entry.ownerName} · Lv {entry.level} · {entry.floors} lantai
                </div>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
              <div style={{ textAlign: 'right' }}>
                <div className="font-mono" style={{ fontWeight: 800, color: 'var(--brand)', fontSize: 13.5 }}>
                  {formatShortRp(entry.netWorth)}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 700 }}>
                  ❤️ {entry.displayLikes}
                </div>
              </div>
              {!entry.isPlayer && (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  style={{ borderRadius: 999, padding: '5px 11px', fontSize: 11.5 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    sfx.play('click');
                    setVisitedId(entry.id);
                  }}
                >
                  Kunjungi ›
                </button>
              )}
            </div>
          </div>
        ))}
      </div>

      <div
        style={{
          position: 'sticky',
          bottom: -20,
          margin: '4px -18px -20px',
          padding: '10px 18px 14px',
          background: '#ffffff',
          borderTop: '1px solid #e6ece9',
          display: 'flex',
          gap: 8,
        }}
      >
        <button type="button" className="btn btn-primary" style={{ flex: 1 }} onClick={handleShareRank}>
          📣 Pamerin kosku ke medsos
        </button>
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Tutup
        </button>
      </div>
    </ModalFrame>
  );
}

export function TukangModal({ onClose }) {
  const state = useGameStore((s) => s);
  const [err, setErr] = useState('');

  const queue = state.tukangQueue || [];
  const busy = queue.length;
  const max = state.tukangSlots || INITIAL_CONFIG.tukangBaseSlots;
  const free = Math.max(0, max - busy);
  const extraBought = state.tukangExtraBought || 0;
  const maxExtraPurchases = INITIAL_CONFIG.tukangMaxExtraPurchases || 2;
  const canBuyMore = extraBought < maxExtraPurchases && max < INITIAL_CONFIG.tukangMaxSlots;
  const freeSlotLv = INITIAL_CONFIG.tukangFreeSlotLevel || 10;
  const nextDiamondCost = INITIAL_CONFIG.extraTukangDiamondCosts[extraBought] ?? 300;
  const nextCashCost = extraBought === 0 ? INITIAL_CONFIG.extraTukangCashCostLv10 : null;
  const canUseCashForSlot = extraBought === 0 && (state.level || 1) >= freeSlotLv;

  const handleRes = (r) => {
    if (r && !r.ok && r.reason) {
      setErr(r.reason);
      sfx.play('warn');
    } else {
      setErr('');
    }
  };

  return (
    <ModalFrame title="Tukang bangunan" icon="👷" onClose={onClose} maxWidth={560}>
      {err && <div className="pill-tag neg">⚠️ {err}</div>}
      <div className="stat-grid-2">
        <div className="stat-card">
          <div className="stat-card-value">
            {free}/{max}
          </div>
          <div className="stat-card-label">Tukang siap kerja</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-value">{busy}</div>
          <div className="stat-card-label">Sedang bekerja</div>
        </div>
      </div>

      {/* Per-Worker Slot List matching papikos */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {Array.from({ length: max }).map((_, idx) => {
          const task = queue[idx] || null;
          if (!task) {
            return (
              <div
                key={`worker_${idx}`}
                className="info-card"
                style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: '10px 13px' }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: 13.5 }}>
                    👷 Tukang {idx + 1} · <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>😴 Nganggur</span>
                  </div>
                  <div className="card-meta" style={{ fontSize: 11.5 }}>
                    Siap buka kamar gudang, bangun lantai, lift, atau kavling usaha.
                  </div>
                </div>
                <span className="pill-tag pos">Siap</span>
              </div>
            );
          }

          const remSec = task.remainingSec ?? (task.remainingHours || 0) * 3600;
          const totSec = task.totalSec ?? (task.totalHours || 1) * 3600;
          const pct = Math.min(100, Math.max(0, Math.round(((totSec - remSec) / Math.max(1, totSec)) * 100)));
          const speedCost = getTukangSpeedupCost(remSec);
          return (
            <div key={task.id} className="info-card" style={{ borderColor: '#f2c230', background: '#fffdf5' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: 200 }}>
                  <div style={{ fontWeight: 800, fontSize: 13.5 }}>
                    👷 Tukang {idx + 1} · 🔨 {task.label}
                  </div>
                  <div className="card-meta">
                    Sisa {formatTukangRemaining(remSec)} ({pct}%)
                  </div>
                  <div className="meter-bar" style={{ marginTop: 6 }}>
                    <div className="meter-fill accent" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-accent btn-sm"
                  disabled={state.diamonds < speedCost}
                  onClick={() => handleRes(gameStore.speedUpTukang(task.id))}
                >
                  ⚡ Selesai (💎 {speedCost})
                </button>
              </div>
            </div>
          );
        })}
      </div>

      <div className="pill-tag" style={{ justifyContent: 'center', padding: '7px 10px', fontSize: 11.5 }}>
        💡 Tukang tetap bekerja secara real-time walaupun game ditutup. Upgrade fasilitas kamar & Warung instan tanpa tukang!
      </div>

      {(state.level || 1) < freeSlotLv && !state.tukangLv10Granted && (
        <div className="info-card" style={{ background: 'var(--brand-soft)', borderColor: 'var(--brand)' }}>
          <div style={{ fontWeight: 800, fontSize: 13, color: 'var(--brand-dark)' }}>
            🎁 Slot tukang ke-3 terbuka GRATIS saat mencapai Level {freeSlotLv}!
          </div>
          <p className="card-meta" style={{ fontSize: 12 }}>
            Kamu mulai dengan 2 slot tukang dasar, mendapat +1 slot gratis di Level 10, dan bisa menambah hingga total maksimal {INITIAL_CONFIG.tukangMaxSlots} slot.
          </p>
        </div>
      )}

      {canBuyMore && (
        <div className="info-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ fontWeight: 800, fontSize: 14 }}>
              ➕ Tambah tukang #{extraBought + 1} (Maks {INITIAL_CONFIG.tukangMaxSlots} Slot)
            </div>
            <span className="pill-tag gold">
              Dibeli {extraBought}/{maxExtraPurchases}
            </span>
          </div>
          <p className="card-meta" style={{ fontSize: 12 }}>
            {extraBought === 0
              ? `Slot tambahan pertama seharga ${nextDiamondCost} Diamond, atau ${formatShortRp(nextCashCost)} dengan uang kas setelah mencapai Level ${freeSlotLv}.`
              : `Slot tambahan kedua membutuhkan ${nextDiamondCost} Diamond untuk membuka kapasitas tukang maksimal.`}
          </p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {extraBought === 0 && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                style={{ flex: 1 }}
                disabled={!canUseCashForSlot || state.cash < nextCashCost}
                onClick={() => handleRes(gameStore.addExtraTukang('cash'))}
              >
                {canUseCashForSlot
                  ? `💵 ${formatShortRp(nextCashCost)}`
                  : `🔒 💵 ${formatShortRp(nextCashCost)} (Lv ${freeSlotLv}+)`}
              </button>
            )}
            <button
              type="button"
              className="btn btn-accent btn-sm"
              style={{ flex: 1 }}
              disabled={state.diamonds < nextDiamondCost}
              onClick={() => handleRes(gameStore.addExtraTukang('diamond'))}
            >
              💎 {nextDiamondCost}
            </button>
          </div>
        </div>
      )}
    </ModalFrame>
  );
}

export function ReputasiModal({ onClose }) {
  const state = useGameStore((s) => s);
  const target = computeReputationTarget(state);
  const sec = computeEffectiveSecurity(state);

  return (
    <ModalFrame title="Reputasi Kos" icon="⭐" onClose={onClose} maxWidth={480}>
      <div className="stat-grid-2">
        <div className="stat-card">
          <div className="stat-card-value">⭐ {state.reputation}</div>
          <div className="stat-card-label">Reputasi Saat Ini</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-value" style={{ color: target >= state.reputation ? 'var(--brand)' : 'var(--danger)' }}>
            🎯 {target}
          </div>
          <div className="stat-card-label">Target Akhir Bulan</div>
        </div>
      </div>

      <div className="info-card">
        <div style={{ fontWeight: 800, fontSize: 13.5 }}>Faktor Penentu Reputasi</div>
        <p className="card-meta">• Kebersihan gedung: <strong>{state.cleanliness}/100</strong></p>
        <p className="card-meta">• Keamanan gedung: <strong>{sec}/100</strong></p>
        <p className="card-meta">• Rata-rata kebahagiaan penghuni, fasilitas bersama, dan dekorasi halaman mendongkrak reputasi.</p>
        <p className="card-meta">• Pinjol aktif atau menunggak cicilan menurunkan reputasi secara drastis.</p>
      </div>
    </ModalFrame>
  );
}

export function TipsModal({ onClose }) {
  const state = useGameStore((s) => s);
  const billBd = useMemo(() => computeMonthlyBillsBreakdown(state), [state]);
  const totalLoanPay = (state.loans || []).reduce((sum, l) => sum + (l.monthlyPayment || 0), 0);
  const totalObligation = billBd.total + totalLoanPay;
  const daysLeft = Math.max(1, TIME_CONFIG.daysPerMonth - (state.day || 1) + 1);
  const diff = state.cash - totalObligation;
  const isSafe = diff >= 0;

  return (
    <ModalFrame title="Tips & Tagihan Bulanan" icon="💡" onClose={onClose} maxWidth={560}>
      {/* Dynamic Monthly Bill Readiness Card (matching papikos Tips Tagihan!) */}
      <div
        className="info-card"
        style={{
          background: isSafe ? '#f1faf4' : '#fef2f2',
          borderColor: isSafe ? '#86efac' : '#fca5a5',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div style={{ fontWeight: 800, fontSize: 14.5, color: isSafe ? 'var(--brand-dark)' : '#991b1b' }}>
            🧾 Tips tagihan bulanan
          </div>
          <span className={`pill-tag ${isSafe ? 'pos' : 'neg'}`}>
            {isSafe
              ? `✅ Aman, lebih ${formatShortRp(diff)}`
              : `⚠️ Kurang ${formatShortRp(Math.abs(diff))}`}
          </span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
          <div className="stat-card" style={{ padding: '8px 10px' }}>
            <div className="stat-card-value" style={{ fontSize: 15, color: 'var(--danger)' }}>
              {formatShortRp(totalObligation)}
            </div>
            <div className="stat-card-label" style={{ fontSize: 11 }}>Tagihan bulanan</div>
          </div>
          <div className="stat-card" style={{ padding: '8px 10px' }}>
            <div className="stat-card-value" style={{ fontSize: 15, color: 'var(--brand)' }}>
              {formatShortRp(state.cash)}
            </div>
            <div className="stat-card-label" style={{ fontSize: 11 }}>Kas sekarang</div>
          </div>
          <div className="stat-card" style={{ padding: '8px 10px' }}>
            <div className="stat-card-value" style={{ fontSize: 15 }}>
              {daysLeft} hari
            </div>
            <div className="stat-card-label" style={{ fontSize: 11 }}>Menuju tanggal 1</div>
          </div>
        </div>
        <p className="card-meta" style={{ fontSize: 12 }}>
          Tagihan mencakup utilitas gedung, PBB, perawatan kamar, listrik fasilitas, gaji staf, dan cicilan aktif yang otomatis dipotong tiap tanggal 1.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {TIPS_LIST.map((tip) => (
          <div key={tip.id} className="info-card" style={{ padding: 12 }}>
            <div style={{ fontWeight: 800, fontSize: 14, color: 'var(--brand-dark)' }}>
              💡 {tip.title}
            </div>
            <p className="card-meta">{tip.body}</p>
          </div>
        ))}
      </div>
    </ModalFrame>
  );
}

export function EventDecisionModal({ eventItem, onClose }) {
  const [err, setErr] = useState('');
  if (!eventItem) return null;
  return (
    <ModalFrame title="Kejadian di Kos!" icon={eventItem.icon || '📣'} onClose={onClose} maxWidth={520}>
      {err && <div className="pill-tag neg">⚠️ {err}</div>}
      <div className="info-card" style={{ background: 'var(--bg-cream)' }}>
        <h3 className="font-display" style={{ margin: 0, fontSize: 19 }}>
          {eventItem.icon} {eventItem.title}
        </h3>
        <p className="card-meta" style={{ fontSize: 13.5, color: 'var(--text-primary)' }}>
          {eventItem.desc}
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {eventItem.choices.map((ch, idx) => (
          <button
            key={idx}
            type="button"
            className={`btn ${idx === 0 ? 'btn-primary' : 'btn-ghost'}`}
            style={{ justifyContent: 'space-between', padding: '12px 14px', textAlign: 'left' }}
            onClick={() => {
              const res = gameStore.resolveEvent(eventItem.instanceId, idx);
              if (res.ok) {
                setErr('');
                onClose();
              } else if (res.reason) {
                setErr(res.reason);
                sfx.play('warn');
              }
            }}
          >
            <span>{ch.label}</span>
            <span style={{ fontSize: 11.5, opacity: 0.9, flexShrink: 0, whiteSpace: 'nowrap' }}>
              {ch.repDelta ? `Rep ${ch.repDelta > 0 ? `+${ch.repDelta}` : ch.repDelta}` : ''}
            </span>
          </button>
        ))}
      </div>
    </ModalFrame>
  );
}

export function KabarModal({ onClose, onSelectEvent }) {
  const state = useGameStore((s) => s);
  const events = state.eventQueue || [];

  return (
    <ModalFrame title="Kabar & Kejadian Kos" icon="🔔" onClose={onClose} maxWidth={620} variant="dock">
      {(state.pendingLevelUps?.length || 0) > 0 && (
        <div className="info-card" style={{ background: 'var(--accent-soft)', borderColor: 'var(--accent)', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <strong>🎉 Hadiah Naik Level Menunggu!</strong>
            <div className="card-meta">Klaim bonus kas dan Diamond sekarang.</div>
          </div>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => gameStore.claimLevelUp()}>
            Klaim
          </button>
        </div>
      )}

      {events.length === 0 ? (
        <div className="info-card" style={{ textAlign: 'center' }}>
          <p className="card-meta">Suasana kos sedang tenang dan kondusif. Tidak ada kejadian mendesak saat ini.</p>
        </div>
      ) : (
        events.map((ev) => (
          <div key={ev.instanceId} className="info-card" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 14 }}>
                {ev.icon} {ev.title}
              </div>
              <p className="card-meta">{ev.desc}</p>
            </div>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => onSelectEvent?.(ev)}
            >
              Putuskan
            </button>
          </div>
        ))
      )}
    </ModalFrame>
  );
}

export function LevelUpModal({ pendingLevelUps = [], onClaim }) {
  if (!pendingLevelUps || pendingLevelUps.length === 0) return null;
  const latest = pendingLevelUps[pendingLevelUps.length - 1];
  const totalCash = pendingLevelUps.reduce((s, x) => s + (x.cashReward || 0), 0);
  const totalDiamonds = pendingLevelUps.reduce((s, x) => s + (x.diamondReward || 0), 0);

  return (
    <ModalFrame
      title="Naik level!"
      onClose={onClaim}
      maxWidth={400}
      noHeader
      cardClassName="welcome-ad-card"
    >
      <div
        style={{
          background: 'linear-gradient(180deg, #d7f3cd 0%, #aae09c 100%)',
          padding: '24px 20px 18px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <div
          className="font-display"
          style={{
            width: 88,
            height: 88,
            borderRadius: '50%',
            background: '#f2c230',
            border: '3px solid #1f5c4a',
            boxShadow: '0 4px 0 #1f5c4a',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#1f5c4a',
          }}
        >
          <span style={{ fontSize: 10.5, letterSpacing: 0.6 }}>LEVEL</span>
          <span style={{ fontSize: 32, lineHeight: 1 }}>{latest.level}</span>
        </div>
      </div>

      <div style={{ padding: '18px 20px 20px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>
          Naik level!
        </h2>
        <div className="font-display" style={{ fontSize: 21, color: 'var(--brand)', textTransform: 'uppercase' }}>
          {latest.title}
        </div>

        <div
          style={{
            width: '100%',
            background: '#f5f9f7',
            border: '1px solid #dce5e0',
            borderRadius: 14,
            padding: '10px 14px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 4,
          }}
        >
          <span style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: 0.5 }}>
            Hadiah
          </span>
          <div className="font-display" style={{ fontSize: 22, color: 'var(--brand)' }}>
            +{formatShortRp(totalCash).toUpperCase()}
          </div>
          {totalDiamonds > 0 && (
            <span className="pill-tag gold">+{totalDiamonds} 💎 Diamond</span>
          )}
        </div>

        <button
          type="button"
          className="btn btn-primary"
          style={{ width: '100%', padding: 12, fontSize: 14, marginTop: 4 }}
          onClick={onClaim}
        >
          Ambil hadiah
        </button>
      </div>
    </ModalFrame>
  );
}

export function MonthlyReportModal({ report, onClose }) {
  if (!report) return null;
  const bd = report.billBreakdown || {};
  const isProfit = (report.profit || 0) >= 0;
  const cashDelta = (report.cashEnd ?? 0) - (report.cashStart ?? 0);
  const stars = Math.max(1, Math.min(5, Math.round((report.reputation || 40) / 20)));
  const infMult = bd.inflationMult || 1;
  const listrikPln = Math.round(INITIAL_CONFIG.baseUtilityListrik * infMult);
  const airPdam = Math.round(INITIAL_CONFIG.baseUtilityAir * infMult);
  const iuranSampah = Math.round(INITIAL_CONFIG.baseUtilitySampah * infMult);
  const iuranRt = Math.round(INITIAL_CONFIG.baseUtilityKeamananRt * infMult);

  const tipsMsg =
    (report.occupiedRooms || 0) === 0
      ? 'Kamar belum ada penghuni. Buka Calon penghuni di bawah untuk mulai menerima penyewa.'
      : isProfit
        ? 'Arus kas kos bulan ini positif! Pertimbangkan tambah kamar, upgrade fasilitas, atau buka usaha kavling.'
        : 'Pengeluaran bulan ini lebih besar dari pemasukan. Isi kamar kosong atau naikkan fasilitas agar sewa lebih tinggi.';

  return (
    <ModalFrame
      title={`Laporan bulan ${report.month}`}
      onClose={onClose}
      maxWidth={460}
      noHeader
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: 0.8, color: 'var(--text-secondary)', textTransform: 'uppercase' }}>
            TUTUP BUKU · 06.00
          </div>
          <h2 style={{ margin: '2px 0 0', fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>
            Laporan bulan {report.month}
          </h2>
        </div>

        {/* Lined Thermal Receipt Paper (1:1 papikos .receipt) */}
        <div className="receipt">
          <div className="receipt-section-title">PEMASUKAN BULAN INI</div>
          <div className="receipt-row">
            <span>🏠 Sewa kamar</span>
            <span className="pos">+{formatRp(report.rentIncome || 0)}</span>
          </div>
          {(report.warungIncome || 0) > 0 && (
            <div className="receipt-row">
              <span>🏪 Warung Kopdes</span>
              <span className="pos">+{formatRp(report.warungIncome)}</span>
            </div>
          )}
          {(report.lotIncome || 0) > 0 && (
            <div className="receipt-row">
              <span>🏗️ Usaha kavling</span>
              <span className="pos">+{formatRp(report.lotIncome)}</span>
            </div>
          )}
          {(report.otherIncome || 0) > 0 && (
            <div className="receipt-row">
              <span>📈 Properti &amp; dividen</span>
              <span className="pos">+{formatRp(report.otherIncome)}</span>
            </div>
          )}

          <div className="receipt-divider" />
          <div className="receipt-section-title">TAGIHAN &amp; BIAYA RUTIN</div>
          <div className="receipt-row">
            <span>⚡ Listrik PLN</span>
            <span className="neg">-{formatRp(listrikPln)}</span>
          </div>
          <div className="receipt-row">
            <span>🚰 Air PDAM</span>
            <span className="neg">-{formatRp(airPdam)}</span>
          </div>
          <div className="receipt-row">
            <span>🗑️ Iuran sampah</span>
            <span className="neg">-{formatRp(iuranSampah)}</span>
          </div>
          <div className="receipt-row">
            <span>🛡️ Iuran keamanan RT</span>
            <span className="neg">-{formatRp(iuranRt)}</span>
          </div>
          <div className="receipt-row">
            <span>🏘️ PBB &amp; retribusi</span>
            <span className="neg">-{formatRp(bd.pbb || 45_000)}</span>
          </div>
          <div className="receipt-row">
            <span>🧱 Perawatan gedung &amp; usaha</span>
            <span className="neg">
              -{formatRp((bd.buildingMaintenance || 0) + (bd.facilityPower || 0) + (bd.sharedUpkeep || 0) + (bd.tenantUtility || 0))}
            </span>
          </div>
          {(report.staffPaid || 0) > 0 && (
            <div className="receipt-row">
              <span>👷 Gaji staf kos</span>
              <span className="neg">-{formatRp(report.staffPaid)}</span>
            </div>
          )}
          {(report.loanPaid || 0) > 0 && (
            <div className="receipt-row">
              <span>💳 Cicilan pinjaman</span>
              <span className="neg">-{formatRp(report.loanPaid)}</span>
            </div>
          )}
          {(report.taxPaid || 0) > 0 && (
            <div className="receipt-row">
              <span>🏛️ Pajak krisis</span>
              <span className="neg">-{formatRp(report.taxPaid)}</span>
            </div>
          )}

          <div className="receipt-total">
            <span>{cashDelta >= 0 ? 'Kas bulan ini naik' : 'Kas bulan ini turun'}</span>
            <span className={cashDelta >= 0 ? 'pos' : 'neg'}>
              {cashDelta >= 0 ? `+${formatRp(cashDelta)}` : formatRp(cashDelta)}
            </span>
          </div>
          <div className="receipt-row muted">
            <span>Kas awal {formatShortRp(report.cashStart || 0)}</span>
            <span>Kas akhir {formatShortRp(report.cashEnd || 0)}</span>
          </div>
        </div>

        <div className="report-note">{tipsMsg}</div>

        <div style={{ textAlign: 'center', fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>
          Terisi {report.occupiedRooms || 0} dari {report.unlockedRooms || 3} kamar · Reputasi{' '}
          <span style={{ color: '#eab308' }}>{'★'.repeat(stars)}</span>
          <span style={{ color: '#cbd5d0' }}>{'★'.repeat(5 - stars)}</span>
        </div>

        <button type="button" className="btn btn-primary" style={{ width: '100%', padding: 12, fontSize: 14 }} onClick={onClose}>
          Lanjut
        </button>
      </div>
    </ModalFrame>
  );
}

export function OfflineReportModal({ report, onClose }) {
  if (!report) return null;
  const hoursLabel =
    report.gameHoursSimulated >= 24
      ? `${Math.floor(report.gameHoursSimulated / 24)} hari ${Math.round(report.gameHoursSimulated % 24)} jam berlalu di kos`
      : `${Math.max(1, Math.round(report.gameHoursSimulated || 0))} jam berlalu di kos`;
  const rentDelta = report.rentDelta ?? Math.max(0, report.cashDelta || 0);
  const bizDelta = report.businessDelta ?? 0;

  return (
    <ModalFrame title="Selamat Datang Kembali" onClose={onClose} maxWidth={440} noHeader>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, textAlign: 'center', paddingTop: 4 }}>
        <div style={{ fontSize: 44, lineHeight: 1 }}>🌙</div>
        <div>
          <div style={{ fontSize: 11.5, fontWeight: 800, letterSpacing: 0.8, color: 'var(--brand)', textTransform: 'uppercase' }}>
            SELAMAT DATANG KEMBALI
          </div>
          <h2 style={{ margin: '4px 0 0', fontSize: 21, fontWeight: 800, color: 'var(--text-primary)' }}>
            {hoursLabel}
          </h2>
        </div>

        <div className="offline-summary-grid">
          <div className="offline-summary-tile">
            <div style={{ fontSize: 22 }}>🏠</div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>Setoran kamar</div>
            <div className="font-mono" style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--brand)' }}>
              +{formatShortRp(rentDelta)}
            </div>
          </div>
          <div className="offline-summary-tile">
            <div style={{ fontSize: 22 }}>🏪</div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>Usaha</div>
            <div className="font-mono" style={{ fontSize: 13.5, fontWeight: 800, color: 'var(--brand)' }}>
              +{formatShortRp(bizDelta)}
            </div>
          </div>
          <div className="offline-summary-tile">
            <div style={{ fontSize: 22 }}>👛</div>
            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>Kas berubah</div>
            <div
              className="font-mono"
              style={{
                fontSize: 13.5,
                fontWeight: 800,
                color: (report.cashDelta || 0) >= 0 ? 'var(--brand)' : 'var(--danger)',
              }}
            >
              {(report.cashDelta || 0) >= 0 ? `+${formatShortRp(report.cashDelta || 0)}` : formatShortRp(report.cashDelta || 0)}
            </div>
          </div>
        </div>

        {(report.notes || []).length > 0 && (
          <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {report.notes.map((n, idx) => (
              <div
                key={idx}
                style={{
                  background: '#f4f7f5',
                  borderRadius: 12,
                  padding: '9px 12px',
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: 'var(--text-primary)',
                  textAlign: 'left',
                }}
              >
                🚶 {n}
              </div>
            ))}
          </div>
        )}

        <p className="card-meta" style={{ fontSize: 11.5, lineHeight: 1.45 }}>
          Saat app ditutup, kos tetap jalan sampai 12 jam nyata: setara 30 hari game. Paket Juragan: 60 hari.
        </p>

        <button type="button" className="btn btn-primary" style={{ width: '100%', padding: 12, fontSize: 14 }} onClick={onClose}>
          Lanjut
        </button>
      </div>
    </ModalFrame>
  );
}

export function BankruptcyModal({ onOpenDev }) {
  return (
    <ModalFrame title="Kos Dinyatakan Bangkrut" icon="📉" maxWidth={440}>
      <div className="info-card" style={{ textAlign: 'center', alignItems: 'center' }}>
        <div style={{ fontSize: 46 }}>🏚️</div>
        <p className="card-meta">
          Kas minus di bawah -Rp 3jt selama 2 bulan berturut-turut disertai tanggungan utang. Kamu bisa mulai dari awal dengan strategi lebih matang atau gunakan Dev Sandbox.
        </p>
        <div style={{ display: 'flex', gap: 8, width: '100%' }}>
          <button
            type="button"
            className="btn btn-primary"
            style={{ flex: 1 }}
            onClick={() => gameStore.resetGame()}
          >
            🔄 Mulai Baru
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            style={{ flex: 1 }}
            onClick={() => {
              gameStore.devBailout(25_000_000);
              onOpenDev?.();
            }}
          >
            🛠️ Bailout Dev
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}

export function MenuModal({ onClose, onOpenModal }) {
  const state = useGameStore((s) => s);
  const [bgmState, setBgmState] = useState(() => bgm.getState());
  const [sfxState, setSfxState] = useState(() => sfx.getState());
  const [audioOpen, setAudioOpen] = useState(false);

  return (
    <ModalFrame
      title="MENU"
      onClose={onClose}
      maxWidth={470}
      headerStyle={{ borderBottom: 'none', paddingBottom: 6 }}
    >
      {/* Jelajah Peta Soft Mint Pill Box (exact 1:1 papikos steps/352!) */}
      <div className="menu-map-box">
        <div style={{ fontWeight: 800, fontSize: 12.5, color: 'var(--brand-dark)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>🗺️</span>
          <span>Jelajah peta</span>
        </div>
        <div className="menu-map-pills">
          {CAMERA_TARGETS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`menu-map-pill ${state.cameraTarget === t.id ? 'active' : ''}`}
              onClick={() => {
                sfx.play('click');
                gameStore.setCameraTarget(t.id);
                onClose();
              }}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Stacked Clean White Menu Cards (exact 1:1 papikos steps/352 + all user custom features preserved!) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button type="button" className="menu-stack-card" onClick={() => onOpenModal?.('peringkat')}>
          <span className="menu-stack-icon">🏆</span>
          <div className="menu-stack-text">
            <div className="menu-stack-title">Peringkat</div>
            <div className="menu-stack-sub">Mami &amp; Papi CEO Kos terkaya minggu ini.</div>
          </div>
        </button>

        <button type="button" className="menu-stack-card" onClick={() => onOpenModal?.('yangbaru')}>
          <span className="menu-stack-icon">✨</span>
          <div className="menu-stack-text">
            <div className="menu-stack-title">Yang baru</div>
            <div className="menu-stack-sub">Fitur terbaru di Papi Kos.</div>
          </div>
        </button>

        {/* Suara & 4-Channel Procedural Radio (User Custom Feature preserved inside clean expandable card) */}
        <div className="menu-stack-card-wrap">
          <button
            type="button"
            className="menu-stack-card"
            style={{ border: 'none', boxShadow: 'none' }}
            onClick={() => {
              sfx.play('click');
              setAudioOpen((v) => !v);
            }}
          >
            <span className="menu-stack-icon">🔊</span>
            <div className="menu-stack-text">
              <div className="menu-stack-title">Suara</div>
              <div className="menu-stack-sub">
                Musik, efek suara &amp; Radio Kos ({RADIO_CHANNELS.find((c) => c.id === state.radioChannel)?.name || 'Classic'}).
              </div>
            </div>
            <span className="pill-tag">{audioOpen ? '▾' : '▸'}</span>
          </button>

          {audioOpen && (
            <div style={{ padding: '0 14px 12px', display: 'flex', flexDirection: 'column', gap: 8, borderTop: '1px solid #edf2ef', paddingTop: 10 }}>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className={`btn btn-sm ${bgmState.muted ? 'btn-ghost' : 'btn-primary'}`}
                  style={{ flex: 1 }}
                  onClick={() => {
                    bgm.init();
                    if (!bgmState.isPlaying) bgm.play(state.isNight ? 'night' : 'day');
                    bgm.setMuted(!bgmState.muted);
                    setBgmState(bgm.getState());
                  }}
                >
                  {bgmState.muted ? '🔇 BGM Mati' : '🎵 BGM Nyala'}
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${sfxState.muted ? 'btn-ghost' : 'btn-primary'}`}
                  style={{ flex: 1 }}
                  onClick={() => {
                    sfx.setMuted(!sfxState.muted);
                    setSfxState(sfx.getState());
                  }}
                >
                  {sfxState.muted ? '🔇 SFX Mati' : '🔔 SFX Nyala'}
                </button>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
                {RADIO_CHANNELS.map((ch) => (
                  <button
                    key={ch.id}
                    type="button"
                    className={`btn btn-sm ${state.radioChannel === ch.id ? 'btn-accent' : 'btn-ghost'}`}
                    style={{ justifyContent: 'flex-start' }}
                    onClick={() => {
                      bgm.init();
                      if (!bgm.getState().isPlaying) bgm.play(state.isNight ? 'night' : 'day');
                      gameStore.setRadioChannel(ch.id);
                      setBgmState(bgm.getState());
                    }}
                  >
                    {ch.icon} {ch.name} ({ch.bpm})
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <button type="button" className="menu-stack-card" onClick={() => gameStore.toggleVisualHD()}>
          <span className="menu-stack-icon">🎨</span>
          <div className="menu-stack-text">
            <div className="menu-stack-title">Grafik</div>
            <div className="menu-stack-sub">
              Sekarang: {state.visualHD ? 'Tajam (Visual HD)' : 'Ringan'}. Pilih ringan kalau perangkat terasa berat.
            </div>
          </div>
          <span className={`pill-tag ${state.visualHD ? 'pos' : ''}`}>{state.visualHD ? 'HD' : 'Ringan'}</span>
        </button>

        <button type="button" className="menu-stack-card" onClick={() => onOpenModal?.('expansion')}>
          <span className="menu-stack-icon">🏙️</span>
          <div className="menu-stack-text">
            <div className="menu-stack-title">Ekspansi &amp; Pulau Wisata</div>
            <div className="menu-stack-sub">Kos kedua, Kos ketiga, Kos Terapung &amp; Pantai Indah.</div>
          </div>
        </button>

        <button type="button" className="menu-stack-card" onClick={() => onOpenModal?.('kos:akun')}>
          <span className="menu-stack-icon">💾</span>
          <div className="menu-stack-text">
            <div className="menu-stack-title">Simpan / Muat Save Offline</div>
            <div className="menu-stack-sub">Multi-slot lokal &amp; Export/Import file JSON.</div>
          </div>
        </button>

        <button type="button" className="menu-stack-card" onClick={() => onOpenModal?.('dev')}>
          <span className="menu-stack-icon">🛠️</span>
          <div className="menu-stack-text">
            <div className="menu-stack-title">Dev Sandbox Panel</div>
            <div className="menu-stack-sub">Uji cepat uang, diamond, level, waktu &amp; tukang.</div>
          </div>
        </button>

        <button
          type="button"
          className="menu-stack-card danger"
          onClick={() => {
            if (window.confirm('Yakin ingin mereset sesi permainan saat ini ke awal?')) {
              gameStore.resetGame();
              onClose();
            }
          }}
        >
          <span className="menu-stack-icon">🔄</span>
          <div className="menu-stack-text">
            <div className="menu-stack-title" style={{ color: 'var(--danger)' }}>Mulai ulang kos</div>
            <div className="menu-stack-sub">Reset sesi permainan saat ini kembali ke Bulan 1.</div>
          </div>
        </button>
      </div>
    </ModalFrame>
  );
}

function formatCountdownHms(targetIso) {
  const diffMs = Math.max(0, new Date(targetIso).getTime() - Date.now());
  const totalSec = Math.floor(diffMs / 1000);
  const hrs = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return `${String(hrs).padStart(2, '0')} : ${String(mins).padStart(2, '0')} : ${String(secs).padStart(2, '0')}`;
}

export function KosJogjaModal({ onClose }) {
  const [countdown, setCountdown] = useState(() => formatCountdownHms(KOS_JOGJA_TEASER.releaseIso));

  useEffect(() => {
    const id = setInterval(() => {
      setCountdown(formatCountdownHms(KOS_JOGJA_TEASER.releaseIso));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <ModalFrame
      title={KOS_JOGJA_TEASER.title}
      onClose={onClose}
      maxWidth={470}
      noHeader
      cardClassName="welcome-ad-card"
    >
      {/* Illustrated Merapi + Tugu Jogja Banner */}
      <div className="jogja-banner">
        <svg
          viewBox="0 0 470 166"
          aria-hidden="true"
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%' }}
        >
          <circle cx="385" cy="36" r="24" fill="#fde088" opacity="0.85" />
          <path d="M 190 166 L 285 48 L 385 166 Z" fill="#89b5a6" />
          <path d="M 255 85 L 285 48 L 312 81 L 296 78 L 285 88 L 273 79 Z" fill="#f7faf8" opacity="0.85" />
          <path d="M 0 166 L 90 96 L 195 166 Z" fill="#a5c7b4" />
          <path d="M 320 166 L 415 92 L 470 142 L 470 166 Z" fill="#9bc2b0" />
          {/* Tugu Jogja Monument */}
          <rect x="225" y="138" width="22" height="28" fill="#f8fafc" stroke="#1f5c4a" strokeWidth="1.5" />
          <rect x="229" y="106" width="14" height="32" fill="#ffffff" stroke="#1f5c4a" strokeWidth="1.5" />
          <polygon points="236,84 229,106 243,106" fill="#f2c230" stroke="#1f5c4a" strokeWidth="1.5" />
          <circle cx="236" cy="80" r="3" fill="#f2c230" stroke="#1f5c4a" strokeWidth="1.2" />
          {/* Joglo roofline silhouette */}
          <path d="M 40 166 L 40 132 L 108 132 L 108 166 Z" fill="#f4e6cc" stroke="#7d5c3b" strokeWidth="1.5" />
          <polygon points="30,134 74,106 118,134" fill="#c2593f" stroke="#7d5c3b" strokeWidth="1.5" />
        </svg>

        <div className="jogja-sign-pill">
          <div style={{ fontSize: 10, fontWeight: 800, color: '#1f5c4a', textTransform: 'uppercase', letterSpacing: 0.6 }}>
            {KOS_JOGJA_TEASER.badge}
          </div>
          <div className="font-display" style={{ fontSize: 21, color: '#1f5c4a', lineHeight: 1.05 }}>
            KOS JOGJA
          </div>
        </div>

        <span
          style={{
            position: 'absolute',
            right: 14,
            bottom: 12,
            zIndex: 2,
            background: '#c8463d',
            color: '#ffffff',
            fontSize: 11,
            fontWeight: 800,
            padding: '4px 10px',
            borderRadius: 999,
            boxShadow: '0 2px 6px rgba(200, 70, 61, 0.35)',
          }}
        >
          {KOS_JOGJA_TEASER.statusLabel}
        </span>
      </div>

      <div style={{ padding: '16px 18px 20px', display: 'flex', flexDirection: 'column', gap: 12, alignItems: 'center' }}>
        <div className="jogja-countdown-box" style={{ width: '100%' }}>
          <div style={{ fontSize: 12, fontWeight: 700, opacity: 0.92 }}>
            {KOS_JOGJA_TEASER.releaseLabel}
          </div>
          <div className="jogja-countdown-time">{countdown}</div>
        </div>

        <p className="card-meta" style={{ textAlign: 'center', fontSize: 13.5, color: 'var(--text-primary)', fontWeight: 600 }}>
          {KOS_JOGJA_TEASER.subtitle}
        </p>

        <div className="stat-grid-2" style={{ width: '100%' }}>
          {KOS_JOGJA_TEASER.features.map((f, idx) => (
            <div key={idx} className="jogja-feature-card">
              <div style={{ fontWeight: 800, fontSize: 13 }}>
                {f.icon} {f.title}
              </div>
              <div className="card-meta" style={{ fontSize: 11.5 }}>
                {f.desc}
              </div>
            </div>
          ))}
        </div>

        <span className="pill-tag pos" style={{ fontSize: 12 }}>
          🎓 Segera hadir
        </span>

        <button
          type="button"
          className="btn btn-primary"
          style={{ width: '100%', padding: 12, fontSize: 14 }}
          onClick={onClose}
        >
          Nggak sabar!
        </button>
      </div>
    </ModalFrame>
  );
}

export function YangBaruModal({ onClose }) {
  return (
    <ModalFrame title="Yang baru di Papi Kos" icon="✨" onClose={onClose} maxWidth={540}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
        {CHANGELOG_ITEMS.map((item) => (
          <div
            key={item.id}
            className="info-card"
            style={
              item.featured
                ? { background: '#fffdf2', borderColor: '#f2c230' }
                : undefined
            }
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ fontSize: 20, lineHeight: 1 }}>{item.icon}</span>
              <strong style={{ fontSize: 14, color: 'var(--text-primary)' }}>{item.title}</strong>
              {item.featured && <span className="pill-tag gold">Baru</span>}
            </div>
            <p className="card-meta" style={{ fontSize: 12.5 }}>
              {item.desc}
            </p>
          </div>
        ))}
      </div>

      <button
        type="button"
        className="btn btn-primary"
        style={{ width: '100%', padding: 11 }}
        onClick={onClose}
      >
        Mantap, ayo main!
      </button>
    </ModalFrame>
  );
}

export function DevSandboxModal({ onClose, onOpenSave }) {
  const state = useGameStore((s) => s);

  return (
    <ModalFrame
      title="Dev Sandbox & QoL Testing"
      icon="🛠️"
      subtitle={`Lv ${state.level} (${LEVEL_TITLES[state.level - 1]?.title}) · Bln ${state.month} H${state.day} · Kas ${formatShortRp(state.cash)}`}
      onClose={onClose}
      maxWidth={600}
    >
      <div className="info-card">
        <div style={{ fontWeight: 800, fontSize: 13.5 }}>💰 Suntik Uang & Diamond</div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => gameStore.devAddCash(10_000_000)}>
            +Rp 10jt
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => gameStore.devAddCash(100_000_000)}>
            +Rp 100jt
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => gameStore.devAddCash(1_000_000_000)}>
            +Rp 1M
          </button>
          <button type="button" className="btn btn-accent btn-sm" onClick={() => gameStore.devAddDiamonds(200)}>
            +200 💎
          </button>
          <button type="button" className="btn btn-accent btn-sm" onClick={() => gameStore.devToggleVip()}>
            👑 {state.isJuragan ? 'Matikan Juragan' : 'Aktifkan Paket Juragan'}
          </button>
        </div>
      </div>

      <div className="info-card">
        <div style={{ fontWeight: 800, fontSize: 13.5 }}>⏩ Progres Level & Lompat Waktu</div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => gameStore.devAddLevels(1)}>
            +1 Level
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => gameStore.devAddLevels(5)}>
            +5 Level
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => gameStore.devAddLevels(10)}>
            +10 Level
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => gameStore.devSkipTime(6)}>
            +6 Jam Game (Drop Sewa)
          </button>
          <button type="button" className="btn btn-accent btn-sm" onClick={() => gameStore.devSkipSeconds(60)}>
            +60 Detik Tukang
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => gameStore.devSkipTime(24)}>
            Lompat +24 Jam
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => gameStore.devSkipTime(720)}>
            Lompat +1 Bulan
          </button>
        </div>
      </div>

      <div className="info-card">
        <div style={{ fontWeight: 800, fontSize: 13.5 }}>⚡ Utilitas Cepat</div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => gameStore.devFinishAllTukang()}>
            👷 Selesaikan Semua Tukang
          </button>
          <button type="button" className="btn btn-primary btn-sm" onClick={() => gameStore.devRepairCleanAll()}>
            ✨ Rawat & Bersihkan Semua
          </button>
          <button type="button" className="btn btn-accent btn-sm" onClick={() => gameStore.devSpawnEvent()}>
            📣 Picu Kejadian Acak
          </button>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onOpenSave?.()}>
            📦 Export / Import JSON
          </button>
        </div>
      </div>
    </ModalFrame>
  );
}
