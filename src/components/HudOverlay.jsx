import React, { useEffect, useMemo, useState } from 'react';
import {
  ACHIEVEMENTS,
  AD_CAMPAIGNS,
  DAILY_LOGIN_REWARDS,
  getScaledMissions,
  KOS_JOGJA_TEASER,
  LEVEL_TITLES,
  MISSION_SCOPE_CHESTS,
  TIME_CONFIG,
  WARUNG_PRODUCTS,
  WARUNG_TIERS,
} from '../game/data.js';
import {
  calculateNetWorth,
  computeMonthlyBills,
  computeMonthlyProjection,
  countTotalOccupiedRooms,
  formatClockDot,
  formatShortRp,
  gameStore,
  useGameStore,
} from '../game/store.js';
import { sfx } from '../audio/sfx.js';

function formatCountdown(hours) {
  const totalSec = Math.max(0, Math.floor(hours * 3600));
  const days = Math.floor(totalSec / 86400);
  const remH = Math.floor((totalSec % 86400) / 3600);
  const remM = Math.floor((totalSec % 3600) / 60);
  if (days > 0) return `${days}h ${String(remH).padStart(2, '0')}:${String(remM).padStart(2, '0')}`;
  return `${String(remH).padStart(2, '0')}:${String(remM).padStart(2, '0')}`;
}

function formatJogjaShortCountdown(nowMs) {
  const target = new Date(KOS_JOGJA_TEASER.releaseIso).getTime();
  const diffSec = Math.max(0, Math.floor((target - nowMs) / 1000));
  if (diffSec <= 0) return 'Baru';
  const hrs = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  if (hrs >= 24) return `${Math.floor(hrs / 24)}h ${hrs % 24}j`;
  return `${hrs}j ${mins}m`;
}

export function HudOverlay({
  onOpenModal,
  onSelectRoom,
  onSelectLot,
  activeModal = null,
  hasRoomOpen = false,
  hasBlockingOverlay = false,
  isSetupPreview = false,
}) {
  const state = useGameStore((s) => s);
  const [welcomeDismissed, setWelcomeDismissed] = useState(false);
  const [loanMenuOpen, setLoanMenuOpen] = useState(false);
  const [promoAnchorMs] = useState(() => Date.now());
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);

  const netWorth = useMemo(() => calculateNetWorth(state), [state]);
  const bills = useMemo(() => computeMonthlyBills(state), [state]);
  const proj = useMemo(() => computeMonthlyProjection(state), [state]);
  const occupiedCount = useMemo(() => countTotalOccupiedRooms(state), [state]);

  // XP progress to next level (safe against NaN / division by zero across Lv 1..60)
  const curLvIdx = Math.max(0, Math.min(LEVEL_TITLES.length - 1, (Number(state.level) || 1) - 1));
  const curLvCfg = LEVEL_TITLES[curLvIdx] || LEVEL_TITLES[0];
  const nextLvCfg = LEVEL_TITLES[curLvIdx + 1] || null;
  const curXp = Math.max(0, Number(state.xp) || 0);
  const xpPct = !nextLvCfg
    ? 100
    : Math.min(
        100,
        Math.max(
          0,
          Math.round(
            ((curXp - (curLvCfg.xpRequired || 0)) /
              Math.max(1, (nextLvCfg.xpRequired || 60) - (curLvCfg.xpRequired || 0))) *
              100
          )
        )
      );

  // Tukang free count
  const busyTukang = (state.tukangQueue || []).length;
  const maxTukang = state.tukangSlots || 2;
  const freeTukang = Math.max(0, maxTukang - busyTukang);

  // 5-star reputation display with half-star precision (0..5 in 0.5 steps)
  const starUnits = Math.max(
    0,
    Math.min(5, Math.round(((Number(state.reputation) || 0) / 20) * 2) / 2)
  );

  // Promo 72h timer fallback when active boost is 0
  const promoElapsedHrs = Math.max(0, (nowMs - promoAnchorMs) / 3_600_000);
  const promoCountdownHours =
    state.bonus2xHoursRemaining > 0
      ? state.bonus2xHoursRemaining
      : Math.max(0.02, 71.99 - (promoElapsedHrs % 72));

  // Notification badges: Misi (daily login + missions + scope chests) vs Kos (achievements)
  const todayNum = (state.month - 1) * TIME_CONFIG.daysPerMonth + state.day;
  const dailyLoginReady = (state.dailyLogin?.lastClaimedDay || 0) < todayNum && DAILY_LOGIN_REWARDS.length > 0;
  const missionBadge = useMemo(() => {
    const scaled = getScaledMissions(state.level);
    const claimed = state.missions?.claimed || [];
    const chestsClaimed = state.missions?.chestsClaimed || [];
    const stats = state.missions?.stats || {};
    const allMissions = [...(scaled.daily || []), ...(scaled.weekly || []), ...(scaled.monthly || [])];
    const claimableMissions = allMissions.filter(
      (m) => !claimed.includes(m.id) && (stats[m.metric] || 0) >= m.target
    ).length;
    const claimableChests = Object.keys(MISSION_SCOPE_CHESTS).filter((scope) => {
      if (chestsClaimed.includes(scope)) return false;
      const scopeList = scaled[scope] || [];
      return scopeList.length > 0 && scopeList.every((m) => claimed.includes(m.id));
    }).length;
    return (dailyLoginReady ? 1 : 0) + claimableMissions + claimableChests;
  }, [state.level, state.missions, dailyLoginReady]);

  const claimableAchievements = useMemo(() => {
    const stats = state.missions?.stats || {};
    return ACHIEVEMENTS.filter(
      (a) => !(state.achievementsClaimed || []).includes(a.id) && (stats[a.metric] || 0) >= a.target
    ).length;
  }, [state.missions, state.achievementsClaimed]);

  const unreadChats = (state.chats || []).filter((c) => !c.replied).length;
  const applicantCount = (state.applicants || []).length;
  const eventCount = (state.eventQueue || []).length;
  const bellCount = eventCount + (state.pendingLevelUps?.length || 0);

  // Warung out-of-stock count when opened
  const warungOutCount = useMemo(() => {
    if (!state.warung?.opened) return 0;
    const tierCfg = WARUNG_TIERS[Math.max(0, (state.warung.tier || 1) - 1)];
    if (!tierCfg) return 0;
    return WARUNG_PRODUCTS.filter(
      (p) => p.category <= tierCfg.unlockedCategories && (state.warung.stock?.[p.id] || 0) === 0
    ).length;
  }, [state.warung]);

  // Total collectible drops: legacy moneyDrops + room.accrued (>= 1000, non-delinquent) + lot.accrued (>= 1000)
  const dropsTotal = useMemo(() => {
    let total = (state.moneyDrops || []).reduce((sum, d) => sum + Math.round(d.amount || 0), 0);
    for (const prop of Object.values(state.properties || {})) {
      if (!prop.owned) continue;
      for (const room of prop.rooms || []) {
        if (!room.unlocked || !room.tenant) continue;
        if ((room.tenant.arrears || 0) > 0 || room.tenant.menunggak) continue;
        const amt = Math.round(room.accrued || 0);
        if (amt >= 1000) total += amt;
      }
    }
    for (const lot of state.landLots || []) {
      if (!lot.owned || !lot.businessId) continue;
      const amt = Math.round(lot.accrued || 0);
      if (amt >= 1000) total += amt;
    }
    return total;
  }, [state.moneyDrops, state.properties, state.landLots]);

  // Clock ring dashoffset
  const dayFraction = ((state.gameHour % 24) / 24) * 100;
  const showWelcome =
    !isSetupPreview &&
    !hasBlockingOverlay &&
    !hasRoomOpen &&
    !activeModal &&
    !state.lastOfflineReport &&
    !state.lastMonthlyReport &&
    !welcomeDismissed &&
    state.month === 1 &&
    state.day === 1 &&
    occupiedCount === 0;
  const jogjaBadge = formatJogjaShortCountdown(nowMs);

  const open = (modalId) => {
    if (isSetupPreview) return;
    setLoanMenuOpen(false);
    sfx.play('click');
    onOpenModal(modalId);
  };

  const repArrow =
    state.reputationTrend === 'up' ? '▲' : state.reputationTrend === 'down' ? '▼' : '•';
  const repArrowColor =
    state.reputationTrend === 'up'
      ? '#16a34a'
      : state.reputationTrend === 'down'
        ? '#dc2626'
        : '#6b7280';

  return (
    <div
      className={`hud-layer ${hasRoomOpen ? 'has-room' : ''} ${isSetupPreview ? 'is-setup-preview' : ''}`.trim()}
    >
      {/* Screen-reader & Keyboard Accessible World Lists (1:1 PapiKos DOM + Accessibility) */}
      {!isSetupPreview && (
        <div className="sr-only">
          <ul aria-label="Daftar kamar">
            {(state.properties?.kos_utama?.rooms || []).map((r) => (
              <li key={r.id}>
                <button
                  type="button"
                  onClick={() => onSelectRoom?.('kos_utama', r.id)}
                >
                  Kamar {r.code}, {!r.unlocked ? 'gudang' : r.tenant ? r.tenant.name : 'kosong'}
                </button>
              </li>
            ))}
            <li>
              <button type="button" onClick={() => open('floors')}>
                Bangun lantai berikutnya
              </button>
            </li>
          </ul>
          <ul aria-label="Daftar gedung dan tanah">
            <li>
              <button type="button" onClick={() => open('expansion')}>
                Kos kedua (gedung belakang)
              </button>
            </li>
            <li>
              <button type="button" onClick={() => open('expansion')}>
                Kos ketiga di Blok C
              </button>
            </li>
            {(state.landLots || []).map((lot) => (
              <li key={lot.id}>
                <button type="button" onClick={() => onSelectLot?.(lot.id)}>
                  {lot.name}, {lot.owned ? 'milikmu' : 'dijual'}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Top Translucent Frosted Topbar + Inner Pill Chips + Sub-Pills */}
      <div className="hud-top-wrapper">
        <header className="topbar">
          {/* Left Asymmetric Yellow-Green Signboard */}
          <button
            type="button"
            className="signboard"
            data-frame={state.cosmetics?.activeFrame || 'classic'}
            onClick={() => open('kos')}
            title="Info Kos & Level"
          >
            <div className="hud-kos-name">
              {state.isJuragan ? '👑 ' : ''}
              {state.kosName}
            </div>
            <div className="hud-kos-owner">{state.ownerName}</div>
            <div className="hud-kos-lv-row">
              <span className="hud-kos-lv">Lv {state.level}</span>
              <div className="hud-xp-track">
                <div className="hud-xp-fill" style={{ width: `${Math.max(4, xpPct)}%` }} />
              </div>
            </div>
          </button>

          {/* Center Calendar, Finance & 5-Star Reputation Cluster */}
          <div className="hud-center-stats">
            <div className="hud-time-rep">
              <span>
                Bulan {state.month}, Hari {state.day}
              </span>
              <span className="hud-clock-pill" title={`Jam di kos (${state.weather})`}>
                {state.isNight ? (
                  <span style={{ fontSize: 12.5, lineHeight: 1 }} aria-hidden="true">
                    🌙
                  </span>
                ) : (
                  <svg width="15" height="15" viewBox="0 0 20 20" aria-hidden="true">
                    <circle cx="10" cy="10" r="7.5" fill="none" stroke="#dbe5df" strokeWidth="2.4" />
                    <circle
                      cx="10"
                      cy="10"
                      r="7.5"
                      fill="none"
                      stroke="#1f5c4a"
                      strokeWidth="2.4"
                      strokeDasharray="47.1"
                      strokeDashoffset={47.1 - (47.1 * dayFraction) / 100}
                      transform="rotate(-90 10 10)"
                    />
                  </svg>
                )}
                <span>{formatClockDot(state.gameHour)}</span>
              </span>
              <button
                type="button"
                className="hud-rep-pill"
                onClick={() => open('reputasi')}
                title="Detail Reputasi Kos"
              >
                <span>⭐ {state.reputation}</span>
                <span style={{ fontSize: 10, color: repArrowColor }}>{repArrow}</span>
              </button>
            </div>

            {/* Finance Pill (1:1 2-line papikos horizontal chip) */}
            <div
              className="hud-finance-cluster"
              onClick={() => open('keuangan')}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  open('keuangan');
                }
              }}
            >
              <div className="hud-fin-row">
                <span className="hud-fin-cash">💰 {formatShortRp(state.cash)}</span>
                <span className="hud-fin-networth">🏦 {formatShortRp(netWorth)}</span>
                <span className={`hud-fin-profit ${proj.netProfit >= 0 ? 'pos' : 'neg'}`}>
                  {proj.netProfit >= 0 ? '📈 +' : '📉 '}
                  {formatShortRp(proj.netProfit)}/bln
                </span>
              </div>
              <button
                type="button"
                className="hud-fin-bills-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  open('tips');
                }}
                title="Buka tips tagihan bulanan"
              >
                🧾 Tagihan {formatShortRp(bills)}/bln
              </button>
            </div>

            {/* 5-Star Reputation Chip with Half-Star Support (1:1 papikos topbar) */}
            <button
              type="button"
              className="hud-stars-chip"
              onClick={() => open('reputasi')}
              title={`Reputasi ${state.reputation}/100`}
              aria-label={`Reputasi ${starUnits} dari 5 bintang`}
            >
              {[1, 2, 3, 4, 5].map((n) => {
                if (starUnits >= n) {
                  return (
                    <span key={n} className="hud-star-full">
                      ★
                    </span>
                  );
                }
                if (starUnits >= n - 0.5) {
                  return (
                    <span key={n} className="hud-star-half" aria-hidden="true">
                      <span className="hud-star-half-bg">★</span>
                      <span className="hud-star-half-fg">★</span>
                    </span>
                  );
                }
                return (
                  <span key={n} className="hud-star-empty">
                    ★
                  </span>
                );
              })}
            </button>
          </div>

          {/* Local Account & Notification Bell */}
          <div className="hud-actions-cluster">
            <button
              type="button"
              className="hud-pill-btn"
              onClick={() => open('kos:akun')}
              title="Simpan / Muat Data Kos Lokal"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              <span>Akun</span>
            </button>
            <button
              type="button"
              className={`hud-circle-btn ${activeModal === 'kabar' ? 'is-active' : ''}`.trim()}
              onClick={() => open('kabar')}
              title="Kabar & Kejadian Kos"
              aria-label="Kabar Kos"
            >
              <span>🔔</span>
              {bellCount > 0 && <span className="notif-badge">{bellCount}</span>}
            </button>
          </div>
        </header>

        {/* Sub-Pills Row (Tips, Tukang, Bonus 2x, Diamond + User Custom Speed/HD/Dev Pill) */}
        <div className="hud-sub-pills">
          <button type="button" className="sub-pill tips" onClick={() => open('tips')}>
            <span>💡</span>
            <span>Tips</span>
          </button>

          <button type="button" className="sub-pill tukang" onClick={() => open('tukang')}>
            <span>👷</span>
            <span>
              {freeTukang}/{maxTukang}
            </span>
          </button>

          <button
            type="button"
            className="sub-pill bonus"
            onClick={() => open('toko')}
            title={
              state.bonus2xHoursRemaining > 0
                ? 'Bonus Sewa 2x sedang aktif!'
                : 'Promo Bonus Sewa 2x di Toko'
            }
          >
            <span className="bonus-line-top">🔥 Bonus 2×</span>
            <span className="bonus-line-time">{formatCountdown(promoCountdownHours)}</span>
          </button>

          <button type="button" className="sub-pill diamond" onClick={() => open('toko')}>
            <span>💎</span>
            <span>{state.diamonds}</span>
            <span className="plus-dot">＋</span>
          </button>

          {/* Unified Compact Control Pill (User Custom Feature: Speed + HD + Dev) */}
          <div className="sub-pill controls-group" role="group" aria-label="Kontrol Kecepatan dan Grafik">
            {[
              { v: 0, label: '⏸', title: 'Jeda simulasi' },
              { v: 1, label: '1x', title: 'Kecepatan 1x' },
              { v: 2, label: '2x', title: 'Kecepatan 2x' },
              { v: 5, label: '5x', title: 'Kecepatan 5x' },
              { v: 10, label: '10x', title: 'Kecepatan 10x' },
            ].map((sp) => (
              <button
                key={sp.v}
                type="button"
                className={`ctrl-chip-btn ${state.speed === sp.v ? 'active' : ''}`}
                onClick={() => !isSetupPreview && gameStore.setSpeed(sp.v)}
                title={sp.title}
                aria-label={sp.title}
                aria-pressed={state.speed === sp.v}
              >
                {sp.label}
              </button>
            ))}

            <span className="ctrl-divider" aria-hidden="true" />

            <button
              type="button"
              className={`ctrl-chip-btn ${state.visualHD ? 'active' : ''}`}
              onClick={() => !isSetupPreview && gameStore.toggleVisualHD()}
              title="Toggle Visual HD"
              aria-pressed={state.visualHD}
            >
              ✨ HD
            </button>

            <span className="ctrl-divider" aria-hidden="true" />

            <button
              type="button"
              className="ctrl-chip-btn"
              onClick={() => open('dev')}
              title="Buka Dev Sandbox Panel"
            >
              🛠️ Dev
            </button>
          </div>
        </div>
      </div>

      {/* Left Floating Vertical 3D Icon Rail (6 tiles exact 1:1 PapiKos incl. Kos Jogja) */}
      <nav className="rail" aria-label="Misi, toko, hias kos, juragan, jogja, dan menu">
        <button type="button" className="rail-tile misi" onClick={() => open('misi')}>
          <span className="rail-tile-icon">🎯</span>
          <span className="rail-tile-label">Misi</span>
          {missionBadge > 0 && <span className="notif-badge">{missionBadge}</span>}
        </button>

        <button type="button" className="rail-tile toko" onClick={() => open('toko')}>
          <span className="rail-tile-icon">🛒</span>
          <span className="rail-tile-label">Toko</span>
        </button>

        <button type="button" className="rail-tile hias" onClick={() => open('hias')}>
          <span className="rail-tile-icon">✨</span>
          <span className="rail-tile-label">Hias kos</span>
        </button>

        <button type="button" className="rail-tile juragan" onClick={() => open('juragan')}>
          <span className="rail-tile-icon">👑</span>
          <span className="rail-tile-label">Juragan</span>
        </button>

        <button
          type="button"
          className="rail-tile jogja"
          onClick={() => open('jogja')}
          title={KOS_JOGJA_TEASER.releaseLabel}
          aria-label={`Kos Jogja: ${KOS_JOGJA_TEASER.releaseLabel}`}
        >
          <span className="rail-tile-icon" aria-hidden="true">
            <svg className="jogja-icon" viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
              <rect x="7" y="19" width="10" height="3.2" rx="0.6" fill="#d9e2dd" stroke="#1d2a26" strokeWidth="1" />
              <path d="M9.2 19v-8h5.6v8Z" fill="#ffffff" stroke="#1d2a26" strokeWidth="1" strokeLinejoin="round" />
              <path d="M10.3 11V6h3.4v5Z" fill="#ffffff" stroke="#1d2a26" strokeWidth="1" strokeLinejoin="round" />
              <path d="M10.3 6 12 1.5 13.7 6Z" fill="#f2c230" stroke="#1d2a26" strokeWidth="1" strokeLinejoin="round" />
              <path d="M10.8 14h2.4" stroke="#f2c230" strokeWidth="1.4" />
            </svg>
          </span>
          <span className="rail-tile-label">Jogja</span>
          <span className="rail-soon-badge">{jogjaBadge}</span>
        </button>

        <button type="button" className="rail-tile menu" onClick={() => open('menu')}>
          <span className="rail-tile-icon">☰</span>
          <span className="rail-tile-label">Menu</span>
        </button>
      </nav>

      {/* Right Floating Frosted FAB Column (Dynamic Drops + Pesan + Warung + Pinjaman Popover + User Judol + Investasi) */}
      <nav className="fab-column" aria-label="Pesan, warung, pinjaman, judol, dan investasi">
        {dropsTotal > 0 && (
          <button
            type="button"
            className="fab-card ambil-pulse"
            onClick={() => !isSetupPreview && gameStore.collectAllDrops()}
            title="Kumpulkan semua koin di peta"
          >
            <span className="rail-tile-icon">💰</span>
            <span className="rail-tile-label">{formatShortRp(dropsTotal)}</span>
          </button>
        )}

        <button
          type="button"
          className={`fab-card ${activeModal === 'pesan' ? 'is-active' : ''}`.trim()}
          onClick={() => open('pesan')}
        >
          <span className="rail-tile-icon">💬</span>
          <span className="rail-tile-label">Pesan</span>
          {unreadChats > 0 && <span className="notif-badge">{unreadChats}</span>}
        </button>

        <button
          type="button"
          className={`fab-card ${activeModal === 'warung' ? 'is-active' : ''}`.trim()}
          onClick={() => open('warung')}
          title={
            state.warung?.opened
              ? 'Kelola stok Warung Kopdes'
              : 'Buka Warung Kopdes di Level 1 (Rp 5jt instan + 1 pak gratis!)'
          }
        >
          <span className="rail-tile-icon">🏪</span>
          <span className="rail-tile-label">{state.warung?.opened ? 'Stok' : 'Warung'}</span>
          {warungOutCount > 0 && <span className="notif-badge">{warungOutCount}</span>}
        </button>

        <div className="loan-fab-wrap">
          <button
            type="button"
            className={`fab-card ${activeModal === 'pinjaman' || loanMenuOpen ? 'is-active' : ''}`.trim()}
            aria-expanded={loanMenuOpen}
            aria-haspopup="true"
            onClick={() => {
              if (isSetupPreview) return;
              sfx.play('click');
              setLoanMenuOpen((v) => !v);
            }}
          >
            <span className="rail-tile-icon">💳</span>
            <span className="rail-tile-label">Pinjaman</span>
          </button>
          {loanMenuOpen && (
            <div className="loan-popover" role="menu">
              <button
                type="button"
                className="loan-popover-item"
                role="menuitem"
                onClick={() => open('pinjaman:bank')}
              >
                <span style={{ fontSize: 20 }}>🏦</span>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 13 }}>Bank</div>
                  <div className="card-meta" style={{ fontSize: 11 }}>
                    Bunga rendah, ada syarat
                  </div>
                </div>
              </button>
              <button
                type="button"
                className="loan-popover-item"
                role="menuitem"
                onClick={() => open('pinjaman:pinjol')}
              >
                <span style={{ fontSize: 20 }}>📲</span>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 13 }}>Pinjol</div>
                  <div className="card-meta" style={{ fontSize: 11 }}>
                    Cepat cair, bunga tinggi
                  </div>
                </div>
              </button>
            </div>
          )}
        </div>

        {/* User Custom Feature: Judol Satir */}
        <button
          type="button"
          className={`fab-card ${activeModal === 'judol' ? 'is-active' : ''}`.trim()}
          onClick={() => open('judol')}
        >
          <span className="rail-tile-icon">🎰</span>
          <span className="rail-tile-label">Judol</span>
        </button>

        <button
          type="button"
          className={`fab-card ${activeModal === 'investasi' ? 'is-active' : ''}`.trim()}
          onClick={() => open('investasi')}
        >
          <span className="rail-tile-icon">📈</span>
          <span className="rail-tile-label">Investasi</span>
        </button>
      </nav>

      {/* Welcome Empty Kos Onboarding Modal (Exact 1:1 PapiKos Ad Card Modal!) */}
      {showWelcome && !hasRoomOpen && !activeModal && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Kos masih kosong"
          onClick={(e) => {
            if (e.target === e.currentTarget) setWelcomeDismissed(true);
          }}
        >
          <div className="modal-card welcome-ad-card">
            <div className="welcome-ad-hero" aria-hidden="true">
              📣
            </div>
            <div className="modal-body" style={{ padding: '18px 20px 16px', gap: 11 }}>
              <div style={{ textAlign: 'center' }}>
                <h2 style={{ margin: '0 0 6px', fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>
                  Kos masih kosong!
                </h2>
                <p className="card-meta" style={{ fontSize: 13 }}>
                  3 kamar siap disewa, tapi belum ada yang tahu. Pasang iklan supaya calon penghuni cepat datang. Tanpa iklan, mereka datang pelan dari mulut ke mulut.
                </p>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {AD_CAMPAIGNS.map((ad) => {
                  const isActive = Boolean(state.activeAds?.[ad.id]);
                  const isPermActive = ad.permanent && isActive;
                  const canAfford = state.cash >= ad.cost;
                  return (
                    <button
                      key={ad.id}
                      type="button"
                      className="welcome-ad-option"
                      disabled={isPermActive || !canAfford}
                      onClick={() => {
                        gameStore.startAdCampaign(ad.id);
                        setWelcomeDismissed(true);
                      }}
                    >
                      <span style={{ fontSize: 28, lineHeight: 1, flexShrink: 0 }}>{ad.icon}</span>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ fontWeight: 800, fontSize: 13.5, color: 'var(--text-primary)' }}>
                          {ad.fullTitle || ad.name}
                        </div>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 4 }}>
                          <span className="pill-tag gold">
                            {isPermActive ? '✓ Sudah aktif' : `Bayar ${formatShortRp(ad.cost)}`}
                          </span>
                          <span className="pill-tag pos">{ad.paceLabel || `+${ad.applicantsAdded} calon`}</span>
                        </div>
                        <div className="card-meta" style={{ fontSize: 11.5, marginTop: 4 }}>
                          {ad.audienceNote || ad.desc}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                className="btn btn-ghost"
                style={{ borderColor: 'transparent', color: 'var(--text-secondary)', marginTop: 2 }}
                onClick={() => setWelcomeDismissed(true)}
              >
                Nanti saja (bisa dari tab Calon penghuni)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Centered 5-Tile Dock (Center Gold Peringkat Tile Elevated) */}
      <nav className="dock" aria-label="Manajemen kos">
        <button
          type="button"
          className={`dock-tile ${activeModal === 'kos' ? 'is-active' : ''}`.trim()}
          onClick={() => open('kos')}
        >
          <span className="dock-tile-icon">🏠</span>
          <span className="dock-tile-label">Kos</span>
          {claimableAchievements > 0 && <span className="notif-badge">{claimableAchievements}</span>}
        </button>

        <button
          type="button"
          className={`dock-tile ${activeModal === 'applicants' ? 'is-active' : ''}`.trim()}
          onClick={() => open('applicants')}
        >
          <span className="dock-tile-icon">📋</span>
          <span className="dock-tile-label">Calon penghuni</span>
          {applicantCount > 0 && <span className="notif-badge">{applicantCount}</span>}
        </button>

        <button
          type="button"
          className={`dock-tile center-gold ${activeModal === 'peringkat' ? 'is-active' : ''}`.trim()}
          onClick={() => open('peringkat')}
        >
          <span className="dock-tile-icon">🏆</span>
          <span className="dock-tile-label">Peringkat</span>
        </button>

        <button
          type="button"
          className={`dock-tile ${activeModal === 'facilities' ? 'is-active' : ''}`.trim()}
          onClick={() => open('facilities')}
        >
          <span className="dock-tile-icon">🛠️</span>
          <span className="dock-tile-label">Aset &amp; fasilitas</span>
        </button>

        <button
          type="button"
          className={`dock-tile ${activeModal === 'keuangan' ? 'is-active' : ''}`.trim()}
          onClick={() => open('keuangan')}
        >
          <span className="dock-tile-icon">💵</span>
          <span className="dock-tile-label">Keuangan</span>
        </button>
      </nav>
    </div>
  );
}

export default HudOverlay;
