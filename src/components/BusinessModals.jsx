import React, { useState } from 'react';
import {
  APARTMENT_CONVERSION,
  FLOOR_BUILD_CONFIG,
  INITIAL_CONFIG,
  KEEPER_COLLECT_MODES,
  LAKE_COTTAGES,
  LOT_BUSINESS_MAP,
  LOT_BUSINESS_MAX_LEVEL,
  LOT_BUSINESS_MAX_PER_TYPE,
  LOT_BUSINESSES,
  MEGA_FACILITIES,
  PROPERTIES_CATALOG,
  PULAU_TOWER_FLOOR_CONFIG,
  PULAU_WISATA_PROJECTS,
  RIVAL_CONFIG,
  SHARED_FACILITIES,
  SHARED_FACILITY_CAMERA_HINTS,
  STAFF_TEAMS,
  WARUNG_OPEN_COST,
  WARUNG_PRODUCTS,
  WARUNG_TIERS,
} from '../game/data.js';
import { KOS_KETIGA_PURCHASE } from '../game/wallet.js';
import {
  computeKeeperSalary,
  computeLotMonthlyIncome,
  computePulauTowerMonthlyIncome,
  computeShopkeeperSalary,
  countTotalOccupiedRooms,
  formatShortRp,
  gameStore,
  useGameStore,
} from '../game/store.js';
import { ModalFrame } from './ModalFrame.jsx';
import { sfx } from '../audio/sfx.js';

export function FacilitiesModal({ onClose, onOpenWarung }) {
  const state = useGameStore((s) => s);
  const [filter, setFilter] = useState('all');
  const [err, setErr] = useState('');

  const handleRes = (res) => {
    if (res && !res.ok && res.reason) {
      setErr(res.reason);
      sfx.play('warn');
    } else {
      setErr('');
    }
  };

  const occupiedTenants = countTotalOccupiedRooms(state);
  const cleanerTeam = state.staffTeams?.cleaner || { count: 0, level: 1 };
  const cleanerLvCfg = STAFF_TEAMS.cleaner.levels[Math.max(0, cleanerTeam.level - 1)] || STAFF_TEAMS.cleaner.levels[0];
  const cleanerNextLv = STAFF_TEAMS.cleaner.levels[cleanerTeam.level] || null;

  const guardTeam = state.staffTeams?.guard || { count: 0, level: 1 };
  const guardLvCfg = STAFF_TEAMS.guard.levels[Math.max(0, guardTeam.level - 1)] || STAFF_TEAMS.guard.levels[0];
  const guardNextLv = STAFF_TEAMS.guard.levels[guardTeam.level] || null;

  const keeperHired = Boolean(state.staff?.keeper || state.staff?.mandor);
  const keeperSalary = computeKeeperSalary(state);
  const shopkeeperHired = Boolean(state.warung?.keeperHired || state.staff?.shopkeeper);
  const shopkeeperSalary = computeShopkeeperSalary(state);
  const mainAndBranchApt = Boolean(state.properties.kos_utama?.isApartment && state.properties.kos_cabang?.isApartment);

  return (
    <ModalFrame title="Fasilitas & Staf" icon="🛠️" onClose={onClose} maxWidth={780} variant="dock">
      {err && <div className="pill-tag neg">⚠️ {err}</div>}

      {/* Filter Chips */}
      <div className="tab-row" style={{ flexWrap: 'wrap' }}>
        {[
          { id: 'all', label: 'Semua' },
          { id: 'rawat', label: 'Rawat kamar' },
          { id: 'warung', label: 'Warung' },
          { id: 'shared', label: 'Fasilitas bersama' },
          { id: 'cs', label: 'Tim CS' },
          { id: 'security', label: 'Tim security' },
          { id: 'staff', label: 'Pegawai' },
          { id: 'mega', label: 'Megafasilitas' },
        ].map((f) => (
          <button
            key={f.id}
            type="button"
            className={`tab-btn ${filter === f.id ? 'brand-active' : ''}`}
            style={{ flex: '0 1 auto', padding: '6px 11px', fontSize: 11.5 }}
            onClick={() => setFilter(f.id)}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Rawat kamar & Warung Shortcuts */}
      {(filter === 'all' || filter === 'rawat' || filter === 'warung') && (
        <div className="stat-grid-2">
          {(filter === 'all' || filter === 'rawat') && (
            <div className="info-card">
              <div style={{ fontWeight: 800, fontSize: 13.5 }}>🔧 Rawat semua kamar</div>
              <p className="card-meta">Perbaiki kondisi & kerusakan seluruh kamar terbuka secara instan.</p>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => handleRes(gameStore.repairAllRooms())}
              >
                Rawat Semua
              </button>
            </div>
          )}
          {(filter === 'all' || filter === 'warung') && (
            <div className="info-card">
              <div style={{ fontWeight: 800, fontSize: 13.5 }}>🏪 Warung Kopdes</div>
              <p className="card-meta">
                {state.warung.opened
                  ? `${WARUNG_TIERS[state.warung.tier - 1]?.name} aktif beroperasi (Tier ${state.warung.tier}/5).`
                  : 'Buka langsung di Level 1 dengan Rp 5jt (instan + 1 pak gratis tiap item)!'}
              </p>
              <button type="button" className="btn btn-accent btn-sm" onClick={() => onOpenWarung?.()}>
                {state.warung.opened ? 'Kelola Warung' : 'Buka Warung (Lv 1)'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* 10 Exact Shared Facilities (9 Instant x 5 Lv + Lift 1 Lv 60m Tukang) */}
      {(filter === 'all' || filter === 'shared') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h3 className="font-display" style={{ margin: '4px 0 0', fontSize: 16 }}>
            🏡 Fasilitas Bersama (9 Instan · 5 Level + Lift 60m Tukang)
          </h3>
          {SHARED_FACILITIES.map((fac) => {
            const curLv = Number(state.sharedFacilities?.[fac.id]) || 0;
            const maxLv = fac.levels.length;
            const next = fac.levels[curLv];
            const queued = (state.tukangQueue || []).some(
              (t) => (t.type === 'lift' || t.type === 'upgradeSharedFacility') && t.facilityId === fac.id
            );
            const floorLock =
              fac.requiresFloors && (state.properties.kos_utama?.floors || 1) < fac.requiresFloors;

            return (
              <div
                key={fac.id}
                className="info-card"
                style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: 13.5, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span>
                      {fac.icon} {fac.name}
                    </span>
                    <span className="pill-tag pos">
                      Lv {curLv}/{maxLv}
                    </span>
                    {fac.usesTukang ? (
                      <span className="pill-tag gold">🔨 {fac.levels[0]?.buildMinutes || 60}m Tukang</span>
                    ) : (
                      <span className="pill-tag pos">⚡ Instan</span>
                    )}
                  </div>
                  <p className="card-meta" style={{ fontSize: 12 }}>
                    {next
                      ? `${next.label} · Opex ${formatShortRp(next.upkeep)}/bln${
                          fac.id === 'lift'
                            ? ' · +3 mood, +5% sewa semua kamar (butuh >= 2 lantai)'
                            : ` · +${next.moodBonus || 0} mood${next.securityBonus ? `, +${next.securityBonus} aman` : ''}${next.repBonus ? `, +${next.repBonus} rep` : ''}`
                        }`
                      : 'Sudah level maksimal!'}
                  </p>
                  {SHARED_FACILITY_CAMERA_HINTS[fac.id] && (
                    <div style={{ fontSize: 11.5, color: 'var(--text-secondary)', marginTop: 3 }}>
                      📍 Nanti muncul di {SHARED_FACILITY_CAMERA_HINTS[fac.id].place} ·{' '}
                      <button
                        type="button"
                        style={{
                          border: 'none',
                          background: 'transparent',
                          padding: 0,
                          color: 'var(--brand)',
                          fontWeight: 800,
                          fontSize: 11.5,
                          cursor: 'pointer',
                          textDecoration: 'underline',
                        }}
                        onClick={() => {
                          sfx.play('click');
                          gameStore.setCameraTarget(SHARED_FACILITY_CAMERA_HINTS[fac.id].cameraTarget);
                          onClose?.();
                        }}
                      >
                        Lihat
                      </button>
                    </div>
                  )}
                </div>
                {next && (
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={queued || floorLock || state.cash < next.cost}
                    onClick={() => handleRes(gameStore.upgradeSharedFacility(fac.id))}
                  >
                    {queued ? '🔨 Proses' : floorLock ? '🔒 Min 2 Lt' : formatShortRp(next.cost)}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Tim CS (cleanerTeam: 0..15 + 3-level training) */}
      {(filter === 'all' || filter === 'cs') && (
        <div className="info-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 14.5 }}>
                🧹 Tim CS ({cleanerLvCfg.label} · Lv {cleanerTeam.level}/3)
              </div>
              <p className="card-meta" style={{ fontSize: 12 }}>
                Cakupan: <strong>{cleanerTeam.count * cleanerLvCfg.capacity}</strong> penghuni (saat ini {occupiedTenants} penghuni) · Gaji{' '}
                <strong>{formatShortRp(cleanerTeam.count * cleanerLvCfg.salary)}/bln</strong> ({formatShortRp(cleanerLvCfg.salary)}/org)
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={cleanerTeam.count <= 0}
                onClick={() => handleRes(gameStore.setStaffTeamCount('cleaner', cleanerTeam.count - 1))}
              >
                −
              </button>
              <strong style={{ minWidth: 36, textAlign: 'center', fontSize: 14 }}>
                {cleanerTeam.count}/15
              </strong>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={cleanerTeam.count >= STAFF_TEAMS.cleaner.maxCount}
                onClick={() => handleRes(gameStore.setStaffTeamCount('cleaner', cleanerTeam.count + 1))}
              >
                +
              </button>
            </div>
          </div>

          {cleanerNextLv ? (
            <button
              type="button"
              className="btn btn-accent btn-sm"
              disabled={cleanerTeam.count <= 0 || state.cash < cleanerNextLv.trainCostPerPerson * cleanerTeam.count}
              onClick={() => handleRes(gameStore.trainStaffTeam('cleaner'))}
            >
              🎓 Latih ke {cleanerNextLv.label} ({cleanerNextLv.capacity} tn/org) ·{' '}
              {formatShortRp(cleanerNextLv.trainCostPerPerson * Math.max(1, cleanerTeam.count))}
            </button>
          ) : (
            <span className="pill-tag pos">✓ Tim CS sudah level Profesional</span>
          )}
        </div>
      )}

      {/* Tim Security (guardTeam: 0..15 + 3-level training) */}
      {(filter === 'all' || filter === 'security') && (
        <div className="info-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 14.5 }}>
                💂 Tim Security ({guardLvCfg.label} · Lv {guardTeam.level}/3)
              </div>
              <p className="card-meta" style={{ fontSize: 12 }}>
                Cakupan: <strong>{guardTeam.count * guardLvCfg.capacity}</strong> penghuni · Gaji{' '}
                <strong>{formatShortRp(guardTeam.count * guardLvCfg.salary)}/bln</strong> ({formatShortRp(guardLvCfg.salary)}/org)
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                disabled={guardTeam.count <= 0}
                onClick={() => handleRes(gameStore.setStaffTeamCount('guard', guardTeam.count - 1))}
              >
                −
              </button>
              <strong style={{ minWidth: 36, textAlign: 'center', fontSize: 14 }}>
                {guardTeam.count}/15
              </strong>
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={guardTeam.count >= STAFF_TEAMS.guard.maxCount}
                onClick={() => handleRes(gameStore.setStaffTeamCount('guard', guardTeam.count + 1))}
              >
                +
              </button>
            </div>
          </div>

          {guardNextLv ? (
            <button
              type="button"
              className="btn btn-accent btn-sm"
              disabled={guardTeam.count <= 0 || state.cash < guardNextLv.trainCostPerPerson * guardTeam.count}
              onClick={() => handleRes(gameStore.trainStaffTeam('guard'))}
            >
              🎓 Latih ke {guardNextLv.label} ({guardNextLv.capacity} tn/org) ·{' '}
              {formatShortRp(guardNextLv.trainCostPerPerson * Math.max(1, guardTeam.count))}
            </button>
          ) : (
            <span className="pill-tag pos">✓ Tim Security sudah level Profesional</span>
          )}
        </div>
      )}

      {/* Pegawai Khusus: Penjaga Kos & Penjaga Toko */}
      {(filter === 'all' || filter === 'staff') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h3 className="font-display" style={{ margin: '4px 0 0', fontSize: 16 }}>
            👷 Pegawai Khusus
          </h3>

          {/* Penjaga Kos (Keeper) */}
          <div className="info-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 14 }}>🧾 Penjaga Kos</div>
                <p className="card-meta" style={{ fontSize: 12 }}>
                  Gaji <strong>{formatShortRp(keeperSalary)}/bln</strong> (Rp 2,5jt + Rp 1jt per apartemen) · Auto-pungut sewa & usaha kavling + auto-rawat kamar (menjaga buffer kas minimal Rp 2jt).
                </p>
              </div>
              {keeperHired ? (
                <button type="button" className="btn btn-danger btn-sm" onClick={() => gameStore.fireStaff('keeper')}>
                  Pecat
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => handleRes(gameStore.hireStaff('keeper'))}
                >
                  Rekrut
                </button>
              )}
            </div>

            {keeperHired && (
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 8,
                  borderTop: '1px solid var(--border-subtle)',
                  paddingTop: 8,
                }}
              >
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  <span style={{ fontSize: 12, fontWeight: 700 }}>Cara menagih uang kos:</span>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {KEEPER_COLLECT_MODES.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        className={`btn btn-sm ${(state.keeperCollectMode || 'auto') === m.id ? 'btn-primary' : 'btn-ghost'}`}
                        title={m.desc}
                        onClick={() => handleRes(gameStore.setKeeperCollectMode(m.id))}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                  <span style={{ fontSize: 12, fontWeight: 700 }}>Ambang auto-rawat:</span>
                  {INITIAL_CONFIG.keeperRepairThresholds.map((th) => (
                    <button
                      key={th}
                      type="button"
                      className={`btn btn-sm ${state.keeperRepairThreshold === th ? 'btn-primary' : 'btn-ghost'}`}
                      onClick={() => handleRes(gameStore.setKeeperThreshold(th))}
                    >
                      &lt; {th}%
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Penjaga Toko (Shopkeeper) */}
          <div className="info-card" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <div>
              <div style={{ fontWeight: 800, fontSize: 14 }}>🧑‍💼 Penjaga Toko</div>
              <p className="card-meta" style={{ fontSize: 12 }}>
                Gaji <strong>{formatShortRp(shopkeeperSalary)}/bln</strong> (menyesuaikan tier warung) · Auto-restok barang Warung Kopdes setiap pagi.
              </p>
            </div>
            {shopkeeperHired ? (
              <button type="button" className="btn btn-danger btn-sm" onClick={() => gameStore.fireStaff('shopkeeper')}>
                Pecat
              </button>
            ) : (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                disabled={!state.warung?.opened}
                onClick={() => handleRes(gameStore.hireStaff('shopkeeper'))}
              >
                {state.warung?.opened ? 'Rekrut' : 'Buka Warung Dulu'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Megafasilitas: Sky Pool & Bar (toggleable), Bioskop & Foodcourt, Kos Terapung */}
      {(filter === 'all' || filter === 'mega') && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <h3 className="font-display" style={{ margin: '4px 0 0', fontSize: 16 }}>
            🌟 Megafasilitas & Kos Terapung
          </h3>
          {MEGA_FACILITIES.map((m) => {
            const built = Boolean(state.megaFacilities?.[m.id]);
            const queued = (state.tukangQueue || []).some(
              (t) => t.type === 'buildMegaFacility' && t.facilityId === m.id
            );
            const reqLocked = m.requiresMainAndBranchApt ? !mainAndBranchApt : state.level < m.minLevel;

            return (
              <div
                key={m.id}
                className="info-card"
                style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}
              >
                <div style={{ flex: 1, minWidth: 220 }}>
                  <div style={{ fontWeight: 800, fontSize: 13.5 }}>
                    {m.icon} {m.name}{' '}
                    <span className="pill-tag gold">
                      {m.requiresMainAndBranchApt ? 'Main+Kos2 Apt' : `Lv ${m.minLevel}+`} · {m.buildMinutes}m Tukang
                    </span>
                  </div>
                  <p className="card-meta" style={{ fontSize: 12 }}>
                    {m.desc}
                  </p>
                </div>
                {built ? (
                  m.toggleable ? (
                    <button
                      type="button"
                      className={`btn btn-sm ${state.skyPoolActive !== false ? 'btn-primary' : 'btn-ghost'}`}
                      onClick={() => handleRes(gameStore.toggleSkyPool())}
                    >
                      {state.skyPoolActive !== false ? '✓ Buka (+5% Sewa)' : '⏸️ Tutup'}
                    </button>
                  ) : (
                    <span className="pill-tag pos">✓ Aktif</span>
                  )
                ) : (
                  <button
                    type="button"
                    className="btn btn-accent btn-sm"
                    disabled={queued || reqLocked || state.cash < m.cost}
                    onClick={() => handleRes(gameStore.buildMegaFacility(m.id))}
                  >
                    {queued ? '🔨 Dibangun' : formatShortRp(m.cost)}
                  </button>
                )}
              </div>
            );
          })}

          <div className="stat-grid-2">
            {LAKE_COTTAGES.map((cot) => {
              const owned = Boolean(state.lakeCottages?.[cot.id]);
              const queued = (state.tukangQueue || []).some(
                (t) => t.type === 'buyLakeCottage' && t.cottageId === cot.id
              );
              const prereqOk = !cot.requires || Boolean(state.lakeCottages?.[cot.requires]);
              return (
                <div key={cot.id} className="info-card" style={{ padding: 10 }}>
                  <div style={{ fontWeight: 800, fontSize: 13 }}>
                    ⛵ {cot.name} <span className="pill-tag gold">6 Kmr · 360m</span>
                  </div>
                  <p className="card-meta" style={{ fontSize: 11.5 }}>
                    +{formatShortRp(cot.rooms * cot.rentPerRoom)}/bln · +{cot.xpReward} XP
                  </p>
                  {owned ? (
                    <span className="pill-tag pos">✓ Beroperasi</span>
                  ) : (
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={queued || !mainAndBranchApt || !prereqOk || state.cash < cot.cost}
                      onClick={() => handleRes(gameStore.buyLakeCottage(cot.id))}
                    >
                      {queued ? '🔨 Dibangun' : formatShortRp(cot.cost)}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </ModalFrame>
  );
}

export function WarungModal({ onClose }) {
  const state = useGameStore((s) => s);
  const [openCat, setOpenCat] = useState(1);
  const [err, setErr] = useState('');

  const handleRes = (res) => {
    if (res && !res.ok && res.reason) {
      setErr(res.reason);
      sfx.play('warn');
    } else {
      setErr('');
    }
  };

  if (!state.warung.opened) {
    return (
      <ModalFrame title="Warung Kopdes" icon="🏪" onClose={onClose} maxWidth={560} variant="dock">
        {err && <div className="pill-tag neg">⚠️ {err}</div>}
        <div className="info-card" style={{ textAlign: 'center', alignItems: 'center' }}>
          <div style={{ fontSize: 48 }}>🏪</div>
          <h3 className="font-display" style={{ margin: 0, fontSize: 20 }}>
            Buka Warung Kopdes Depan Kos
          </h3>
          <p className="card-meta">
            Buka langsung sejak <strong>Level 1</strong> (100% INSTAN tanpa tunggu Tukang)! Langsung dapat <strong>1 pak starter gratis</strong> untuk seluruh 7 item Tier 1 dan membuka pencapaian <strong>Juragan warung (+80 XP)</strong>!
          </p>
          <div className="stat-grid-2" style={{ width: '100%' }}>
            <div className="stat-card">
              <div className="stat-card-value">{formatShortRp(WARUNG_OPEN_COST)}</div>
              <div className="stat-card-label">Modal Awal (Instan)</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-value">Level 1</div>
              <div className="stat-card-label">Langsung Terbuka</div>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            style={{ width: '100%' }}
            disabled={state.cash < WARUNG_OPEN_COST}
            onClick={() => handleRes(gameStore.openWarung())}
          >
            🏪 Buka Warung Kopdes · {formatShortRp(WARUNG_OPEN_COST)} (Instan!)
          </button>
        </div>
      </ModalFrame>
    );
  }

  const curTier = WARUNG_TIERS[state.warung.tier - 1] || WARUNG_TIERS[0];
  const nextTier = WARUNG_TIERS[state.warung.tier] || null;
  const shopkeeperSalary = computeShopkeeperSalary(state);
  const categories = [1, 2, 3];

  return (
    <ModalFrame title={curTier.name} icon={curTier.icon} onClose={onClose} maxWidth={760} variant="dock">
      {err && <div className="pill-tag neg">⚠️ {err}</div>}

      {/* 3 KPI */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        <div className="stat-card">
          <div className="stat-card-value" style={{ color: 'var(--brand)' }}>
            {formatShortRp(state.warung.todayRevenue)}
          </div>
          <div className="stat-card-label">Omzet Hari Ini</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-value">{formatShortRp(state.warung.monthRevenue)}</div>
          <div className="stat-card-label">Omzet Bulan Ini</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-value">Tier {curTier.level}/5</div>
          <div className="stat-card-label">Kapasitas {curTier.stockCap}/rak</div>
        </div>
      </div>

      {/* Penjaga Toko & Upgrade Tier (INSTAN) */}
      <div className="stat-grid-2">
        <div className="info-card">
          <div style={{ fontWeight: 800, fontSize: 13 }}>🧑‍💼 Penjaga Toko Kopdes</div>
          <p className="card-meta" style={{ fontSize: 11.5 }}>
            Gaji <strong>{formatShortRp(shopkeeperSalary)}/bln</strong> (Tier {curTier.level}) · auto-restok tiap pagi.
          </p>
          {state.warung.keeperHired ? (
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              <button
                type="button"
                className={`btn btn-sm ${state.warung.autoRestock ? 'btn-primary' : 'btn-ghost'}`}
                onClick={() => gameStore.toggleWarungAutoRestock()}
              >
                {state.warung.autoRestock ? '✅ Auto-Restok Aktif' : '⏸️ Auto-Restok Jeda'}
              </button>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => gameStore.fireWarungKeeper()}
              >
                Pecat
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => handleRes(gameStore.hireWarungKeeper())}
            >
              Rekrut ({formatShortRp(shopkeeperSalary)}/bln)
            </button>
          )}
        </div>

        <div className="info-card">
          <div style={{ fontWeight: 800, fontSize: 13 }}>
            {nextTier ? `⬆️ Upgrade ke ${nextTier.name} (Instan)` : '🏆 Hyper Kopdes Maksimal'}
          </div>
          <p className="card-meta" style={{ fontSize: 11.5 }}>
            {nextTier
              ? `Syarat Lv ${nextTier.minLevel} · kapasitas ${nextTier.stockCap}/rak + 1 pak gratis tiap item baru.`
              : 'Seluruh 15 produk dan kapasitas maksimal sudah terbuka!'}
          </p>
          {nextTier && (
            <button
              type="button"
              className="btn btn-accent btn-sm"
              disabled={state.level < nextTier.minLevel || state.cash < nextTier.cost}
              onClick={() => handleRes(gameStore.upgradeWarung())}
            >
              Upgrade · {formatShortRp(nextTier.cost)}
            </button>
          )}
        </div>
      </div>

      {/* 3 Product Tiers (15 Exact Pack Products) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {categories.map((cat) => {
          const items = WARUNG_PRODUCTS.filter((p) => p.category === cat);
          const unlocked = cat <= curTier.unlockedCategories;
          const isOpen = openCat === cat;
          const catTitle = items[0]?.categoryName || `Tier ${cat}`;
          return (
            <div key={cat} className="info-card" style={{ padding: 10 }}>
              <button
                type="button"
                onClick={() => setOpenCat(isOpen ? 0 : cat)}
                style={{
                  background: 'transparent',
                  border: 'none',
                  padding: 0,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  cursor: 'pointer',
                  fontWeight: 800,
                  fontSize: 13.5,
                  color: unlocked ? 'var(--text-primary)' : 'var(--text-muted)',
                }}
              >
                <span>
                  {unlocked ? '📂' : '🔒'} Tier {cat}: {catTitle} ({items.length} item)
                </span>
                <span>{isOpen ? '▲' : '▼'}</span>
              </button>

              {isOpen && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
                  {!unlocked ? (
                    <p className="card-meta">Upgrade warung ke Tier {cat} untuk membuka produk kategori ini.</p>
                  ) : (
                    items.map((p) => {
                      const stock = state.warung.stock?.[p.id] || 0;
                      const margin = p.sellPrice - p.buyPrice;
                      return (
                        <div
                          key={p.id}
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            gap: 8,
                            borderTop: '1px solid var(--border-subtle)',
                            paddingTop: 8,
                            flexWrap: 'wrap',
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 800, fontSize: 13 }}>
                              {p.icon} {p.name}{' '}
                              <span className={`pill-tag ${stock === 0 ? 'neg' : 'pos'}`}>
                                Stok {stock}/{curTier.stockCap}
                              </span>
                            </div>
                            <div className="card-meta" style={{ fontSize: 11.5 }}>
                              1 {p.packUnit} ({p.packSize} pcs) = <strong>{formatShortRp(p.packCost)}</strong> · Jual {formatShortRp(p.sellPrice)}/pcs (Laba +{formatShortRp(margin)})
                            </div>
                          </div>
                          <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                            {[1, 5, 10].map((packs) => (
                              <button
                                key={packs}
                                type="button"
                                className="btn btn-primary btn-sm"
                                disabled={
                                  stock + p.packSize * packs > curTier.stockCap ||
                                  state.cash < p.packCost * packs
                                }
                                onClick={() => handleRes(gameStore.restockProduct(p.id, packs))}
                                title={`Beli ${packs} ${p.packUnit} (${packs * p.packSize} pcs) seharga ${formatShortRp(p.packCost * packs)}`}
                              >
                                {packs === 1 ? `+1 ${p.packUnit} · ${formatShortRp(p.packCost)}` : `+${packs}`}
                              </button>
                            ))}
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </ModalFrame>
  );
}

export function LandLotModal({ initialLotId = null, onClose }) {
  const state = useGameStore((s) => s);
  const [selectedLotId, setSelectedLotId] = useState(initialLotId || state.landLots[0]?.id);
  const [err, setErr] = useState('');

  const lot = state.landLots.find((l) => l.id === selectedLotId) || state.landLots[0];
  const biz = lot?.businessId ? LOT_BUSINESS_MAP[lot.businessId] : null;
  const lotTask = (state.tukangQueue || []).find(
    (t) => (t.type === 'buildLotBusiness' || t.type === 'upgradeLotBusiness') && t.lotId === lot?.id
  );
  const monthlyInc = lot && biz ? computeLotMonthlyIncome(lot) : 0;
  const upgradeCost = lot && biz ? Math.round(biz.buildCost * 0.6 * (lot.level || 1)) : 0;
  const upgradeMins = biz ? (biz.upgradeMinutes || Math.ceil(biz.buildMinutes * 0.5)) : 0;

  const handleRes = (res) => {
    if (res && !res.ok && res.reason) {
      setErr(res.reason);
      sfx.play('warn');
    } else {
      setErr('');
    }
  };

  return (
    <ModalFrame title="Kavling & 18 Bisnis Komersial" icon="🏗️" onClose={onClose} maxWidth={780} variant="dock">
      {err && <div className="pill-tag neg">⚠️ {err}</div>}

      {/* 15 Land Lots Selector Strip */}
      <div style={{ display: 'flex', gap: 6, overflowX: 'auto', paddingBottom: 4 }}>
        {state.landLots.map((l) => (
          <button
            key={l.id}
            type="button"
            className={`tab-btn ${l.id === lot?.id ? 'brand-active' : ''}`}
            style={{ flex: '0 0 auto', padding: '6px 10px', fontSize: 11.5 }}
            onClick={() => setSelectedLotId(l.id)}
          >
            {l.businessId ? LOT_BUSINESS_MAP[l.businessId]?.icon : l.owned ? '🟢' : '🏷️'} {l.name}
          </button>
        ))}
      </div>

      {lot && (
        <div className="info-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
            <div>
              <div className="font-display" style={{ fontSize: 18 }}>
                {lot.name}{' '}
                {lot.zone === 'tepiDanau' && <span className="pill-tag gold">⛵ Tepi Danau</span>}
                {lot.mortgaged && <span className="pill-tag neg">🏦 Digadai</span>}
              </div>
              <div className="card-meta">
                {lot.minLevel <= 1 ? 'Bebas level' : `Syarat Level ${lot.minLevel}`} · Multiplier x{lot.mult} · Hasil cair tiap 6 jam game
              </div>
            </div>

            {!lot.owned ? (
              <button
                type="button"
                className="btn btn-primary"
                disabled={state.level < lot.minLevel || state.cash < lot.price}
                onClick={() => handleRes(gameStore.buyLandLot(lot.id))}
              >
                Beli Kavling · {formatShortRp(lot.price)} (Instan)
              </button>
            ) : lotTask ? (
              <span className="pill-tag gold">🔨 Tukang: {lotTask.label}</span>
            ) : biz ? (
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {(lot.accrued || 0) >= 1000 && (
                  <button
                    type="button"
                    className="btn btn-accent btn-sm"
                    onClick={() => handleRes(gameStore.collectLotAccrued(lot.id))}
                  >
                    💰 Pungut {formatShortRp(lot.accrued)}
                  </button>
                )}
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={lot.level >= LOT_BUSINESS_MAX_LEVEL || state.cash < upgradeCost}
                  onClick={() => handleRes(gameStore.upgradeLotBusiness(lot.id))}
                >
                  {lot.level >= LOT_BUSINESS_MAX_LEVEL
                    ? `✓ Maksimal (Lv ${LOT_BUSINESS_MAX_LEVEL})`
                    : `⬆️ Lv ${lot.level + 1} · ${formatShortRp(upgradeCost)} (${upgradeMins}m)`}
                </button>
              </div>
            ) : (
              <span className="pill-tag pos">✓ Tanah Dimiliki · Pilih Usaha (Maks 2/Jenis)</span>
            )}
          </div>

          {lot.owned && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid var(--border-subtle)', paddingTop: 8 }}>
              {biz ? (
                <div className="pill-tag pos">
                  {biz.icon} {biz.name} Lv {lot.level}/{LOT_BUSINESS_MAX_LEVEL} · {formatShortRp(monthlyInc)}/bln ({formatShortRp(Math.round(monthlyInc / 120))}/6j)
                </div>
              ) : (
                <span className="card-meta" style={{ fontSize: 12 }}>
                  Harga tanah: {formatShortRp(lot.price)}
                </span>
              )}

              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                {!lot.mortgaged && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => handleRes(gameStore.mortgageLandLot(lot.id))}
                  >
                    🏦 Gadai 50% ({formatShortRp(Math.round(lot.price * 0.5))})
                  </button>
                )}
                {biz && !lotTask && (
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleRes(gameStore.demolishLotBusiness(lot.id))}
                  >
                    🧨 Bongkar (refund 10%)
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Preview Business Choices & Cash Progress before buying (exact 1:1 papikos steps/362!) */}
      {lot && !lot.owned && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div className="info-card" style={{ gap: 6 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 12.5 }}>
              <span style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>
                Kas {formatShortRp(state.cash)} / {formatShortRp(lot.price)}
              </span>
              <span className={`pill-tag ${state.cash >= lot.price ? 'pos' : 'neg'}`}>
                {state.cash >= lot.price
                  ? '✓ Kas cukup'
                  : `kurang ${formatShortRp(lot.price - state.cash)}`}
              </span>
            </div>
            <div className="meter-bar">
              <div
                className="meter-fill"
                style={{ width: `${Math.min(100, Math.max(0, Math.round((state.cash / Math.max(1, lot.price)) * 100)))}%` }}
              />
            </div>
            <button
              type="button"
              className="btn btn-primary"
              style={{ width: '100%', padding: 11, marginTop: 4 }}
              disabled={state.level < lot.minLevel || state.cash < lot.price}
              onClick={() => handleRes(gameStore.buyLandLot(lot.id))}
            >
              {state.level < lot.minLevel
                ? `🔒 Butuh Level ${lot.minLevel} · ${formatShortRp(lot.price)}`
                : `Beli tanah · ${formatShortRp(lot.price)}`}
            </button>
          </div>

          <div className="info-card" style={{ gap: 6 }}>
            <div style={{ fontWeight: 800, fontSize: 13 }}>
              Usaha yang bisa dibangun di kavling ini ({LOT_BUSINESSES.filter((b) => !b.lakeOnly || lot.zone === 'tepiDanau').length} pilihan)
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {LOT_BUSINESSES.filter((b) => !b.lakeOnly || lot.zone === 'tepiDanau').map((b) => (
                <div
                  key={b.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '6px 8px',
                    borderRadius: 10,
                    background: '#f7faf8',
                    fontSize: 12.5,
                    gap: 8,
                  }}
                >
                  <span style={{ fontWeight: 700 }}>
                    {b.icon} {b.name}
                  </span>
                  <span className="card-meta" style={{ fontSize: 11.5, whiteSpace: 'nowrap' }}>
                    {formatShortRp(b.buildCost)} · ⏱ {b.buildMinutes >= 60 ? `${(b.buildMinutes / 60).toFixed(b.buildMinutes % 60 === 0 ? 0 : 1)} jam` : `${b.buildMinutes} mnt`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* 18 Businesses Catalog when lot is owned & empty */}
      {lot && lot.owned && !lot.businessId && !lotTask && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(205px, 1fr))', gap: 8 }}>
          {LOT_BUSINESSES.map((b) => {
            const lakeMismatch = b.lakeOnly && lot.zone !== 'tepiDanau';
            const sameTypeCount =
              state.landLots.filter((l) => l.businessId === b.id).length +
              (state.tukangQueue || []).filter((t) => t.type === 'buildLotBusiness' && t.businessId === b.id).length;
            const maxedType = sameTypeCount >= LOT_BUSINESS_MAX_PER_TYPE;

            return (
              <div key={b.id} className="info-card" style={{ padding: 10 }}>
                <div style={{ fontWeight: 800, fontSize: 13 }}>
                  {b.icon} {b.name}
                </div>
                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                  <span className="pill-tag">{b.buildMinutes}m Tukang</span>
                  {b.lakeOnly && <span className="pill-tag gold">⛵ Khusus Tepi Danau</span>}
                  {sameTypeCount > 0 && (
                    <span className="pill-tag">
                      {sameTypeCount}/{LOT_BUSINESS_MAX_PER_TYPE}
                    </span>
                  )}
                </div>
                <div className="card-meta" style={{ fontSize: 11.5 }}>
                  Hasil ~{formatShortRp(Math.round(b.monthlyIncome * lot.mult))}/bln
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={lakeMismatch || maxedType || state.cash < b.buildCost}
                  onClick={() => handleRes(gameStore.buildLotBusiness(lot.id, b.id))}
                >
                  {lakeMismatch
                    ? '🔒 Khusus Danau'
                    : maxedType
                      ? 'Maks 2 Unit'
                      : `Bangun · ${formatShortRp(b.buildCost)}`}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ModalFrame>
  );
}

export function ExpansionModal({ onClose, onSelectRoom, onClickLockedFloor }) {
  const state = useGameStore((s) => s);
  const [err, setErr] = useState('');

  const handleRes = (res) => {
    if (res && !res.ok && res.reason) {
      setErr(res.reason);
      sfx.play('warn');
    } else {
      setErr('');
    }
  };

  const kos2Cat = PROPERTIES_CATALOG.find((p) => p.id === 'kos_cabang');
  const kos3Cat = PROPERTIES_CATALOG.find((p) => p.id === 'kos_ketiga');
  const kos2 = state.properties.kos_cabang;
  const kos3 = state.properties.kos_ketiga;
  const annexRenovating = (state.tukangQueue || []).some((t) => t.type === 'renovateAnnex');
  const mainAndBranchApt = Boolean(state.properties.kos_utama?.isApartment && state.properties.kos_cabang?.isApartment);

  return (
    <ModalFrame title="Ekspansi Properti & Pulau Wisata" icon="🏙️" onClose={onClose} maxWidth={780} variant="dock">
      {err && <div className="pill-tag neg">⚠️ {err}</div>}

      {/* Kos Kedua (Blok B, Lv 18): Step 1 Beli 180jt (Instan) -> Step 2 Renovasi 90jt (30m Tukang) */}
      <h3 className="font-display" style={{ margin: 0, fontSize: 16 }}>
        🏢 Cabang Kos (Blok B & Blok C)
      </h3>

      <div className="info-card" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 230 }}>
          <div style={{ fontWeight: 800, fontSize: 14 }}>
            {kos2Cat.name} <span className="pill-tag gold">Lv {kos2Cat.minLevel}+</span>
            {kos2.owned && (
              <span className="pill-tag pos" style={{ marginLeft: 6 }}>
                {kos2.renovated
                  ? `${kos2.floors}/${kos2.maxFloors} Lt · ${(kos2.rooms || []).filter((r) => r.tenant).length}/${(kos2.rooms || []).filter((r) => r.unlocked).length} Terisi`
                  : 'Perlu Renovasi (30m)'}
              </span>
            )}
          </div>
          <p className="card-meta">{kos2Cat.desc}</p>
        </div>

        {!kos2.owned ? (
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={state.level < kos2Cat.minLevel || state.cash < kos2Cat.buyCost}
            onClick={() => handleRes(gameStore.buyProperty('kos_cabang'))}
          >
            Beli Gedung ({formatShortRp(kos2Cat.buyCost)})
          </button>
        ) : !kos2.renovated ? (
          <button
            type="button"
            className="btn btn-accent btn-sm"
            disabled={annexRenovating || state.cash < kos2Cat.renovateCost}
            onClick={() => handleRes(gameStore.renovateAnnex())}
          >
            {annexRenovating ? '🔨 Merenovasi...' : `🔨 Renovasi · ${formatShortRp(kos2Cat.renovateCost)} (30m)`}
          </button>
        ) : (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {kos2.rooms?.[0] && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  onClose();
                  onSelectRoom?.('kos_cabang', kos2.rooms[0].id);
                }}
              >
                🚪 Kelola Kamar
              </button>
            )}
            {kos2.floors < kos2.maxFloors && (
              <button
                type="button"
                className="btn btn-accent btn-sm"
                onClick={() => {
                  onClose();
                  onClickLockedFloor?.('kos_cabang', kos2.floors + 1);
                }}
              >
                🏗️ Bangun Lantai {kos2.floors + 1}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Kos Ketiga (Blok C, Lv 15): Beli Rp 1M ATAU 1.000 Diamond (Instan, buka C101-C106) */}
      <div className="info-card" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 230 }}>
          <div style={{ fontWeight: 800, fontSize: 14 }}>
            {kos3Cat.name} <span className="pill-tag gold">Lv {kos3Cat.minLevel}+</span>
            {kos3.owned && (
              <span className="pill-tag pos" style={{ marginLeft: 6 }}>
                {kos3.floors}/{kos3.maxFloors} Lt · {(kos3.rooms || []).filter((r) => r.tenant).length}/{(kos3.rooms || []).filter((r) => r.unlocked).length} Terisi
              </span>
            )}
          </div>
          <p className="card-meta">{kos3Cat.desc}</p>
        </div>

        {kos3.owned ? (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {kos3.rooms?.[0] && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={() => {
                  onClose();
                  onSelectRoom?.('kos_ketiga', kos3.rooms[0].id);
                }}
              >
                🚪 Kelola Kamar
              </button>
            )}
            {kos3.floors < kos3.maxFloors && (
              <button
                type="button"
                className="btn btn-accent btn-sm"
                onClick={() => {
                  onClose();
                  onClickLockedFloor?.('kos_ketiga', kos3.floors + 1);
                }}
              >
                🏗️ Bangun Lantai {kos3.floors + 1}
              </button>
            )}
          </div>
        ) : (
          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={state.level < kos3Cat.minLevel || state.cash < KOS_KETIGA_PURCHASE.cashCost}
              onClick={() => handleRes(gameStore.buyProperty('kos_ketiga', 'cash'))}
            >
              Beli {formatShortRp(KOS_KETIGA_PURCHASE.cashCost)}
            </button>
            <button
              type="button"
              className="btn btn-accent btn-sm"
              disabled={state.diamonds < KOS_KETIGA_PURCHASE.diamondCost}
              onClick={() => handleRes(gameStore.buyProperty('kos_ketiga', 'diamond'))}
            >
              💎 {KOS_KETIGA_PURCHASE.diamondCost}
            </button>
          </div>
        )}
      </div>

      {/* Konversi Apartemen (Main Lv18, Side Lv30, 4 lantai, Rp 120jt / 800D, 240m Tukang) */}
      <h3 className="font-display" style={{ margin: '4px 0 0', fontSize: 16 }}>
        🏙️ Konversi Apartemen 8 Lantai (Sewa x1,6 · 240m Tukang)
      </h3>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {['kos_utama', 'kos_cabang', 'kos_ketiga'].map((pid) => {
          const prop = state.properties[pid];
          if (!prop?.owned) return null;
          const minLv = pid === 'kos_utama' ? APARTMENT_CONVERSION.minLevelMain : APARTMENT_CONVERSION.minLevelBranch;
          const queued = (state.tukangQueue || []).some(
            (t) => t.type === 'convertToApartment' && t.propertyId === pid
          );
          const readyFloors = (prop.floors || 1) >= APARTMENT_CONVERSION.minFloors;
          return (
            <div key={pid} className="info-card" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <div>
                <div style={{ fontWeight: 800, fontSize: 13.5 }}>
                  {prop.name} <span className="pill-tag gold">Lv {minLv}+ · Min 4 Lt</span>
                </div>
                <div className="card-meta" style={{ fontSize: 12 }}>
                  Saat ini: {prop.floors}/{prop.maxFloors} Lantai · {prop.isApartment ? 'Sudah Apartemen (sewa x1,6)' : 'Gedung Kos Standar'}
                </div>
              </div>
              {prop.isApartment ? (
                <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                  <span className="pill-tag pos">✓ Apartemen</span>
                  {prop.floors < prop.maxFloors && (
                    <button
                      type="button"
                      className="btn btn-accent btn-sm"
                      onClick={() => {
                        onClose();
                        onClickLockedFloor?.(pid, prop.floors + 1);
                      }}
                    >
                      🏗️ Bangun Lantai {prop.floors + 1}
                    </button>
                  )}
                </div>
              ) : (
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    disabled={queued || !readyFloors || state.level < minLv || state.cash < APARTMENT_CONVERSION.cost}
                    onClick={() => handleRes(gameStore.convertToApartment(pid, 'cash'))}
                  >
                    {queued ? '🔨 Konversi...' : formatShortRp(APARTMENT_CONVERSION.cost)}
                  </button>
                  <button
                    type="button"
                    className="btn btn-accent btn-sm"
                    disabled={queued || !readyFloors || state.level < minLv || state.diamonds < APARTMENT_CONVERSION.diamondCost}
                    onClick={() => handleRes(gameStore.convertToApartment(pid, 'diamond'))}
                  >
                    💎 {APARTMENT_CONVERSION.diamondCost}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* 4 Kos Terapung (2.4M / 3.2M / 4.2M / 5.6M, urut 1-4, req Main+Kos2 Apt) */}
      <h3 className="font-display" style={{ margin: '4px 0 0', fontSize: 16 }}>
        ⛵ 4 Kos Terapung Tepi Danau (Butuh Kos 1 & 2 Apartemen)
      </h3>
      <div className="stat-grid-2">
        {LAKE_COTTAGES.map((cot) => {
          const cotState = state.lakeCottages?.[cot.id];
          const owned = Boolean(cotState);
          const maxRooms = cot.rooms || 6;
          const unlockedRooms = owned
            ? typeof cotState === 'object'
              ? (cotState.unlockedRooms ?? 2)
              : maxRooms
            : 2;
          const queued = (state.tukangQueue || []).some(
            (t) => t.type === 'buyLakeCottage' && t.cottageId === cot.id
          );
          const queuedUnlock = (state.tukangQueue || []).filter(
            (t) => t.type === 'unlockCottageRoom' && t.cottageId === cot.id
          ).length;
          const prereqOk = !cot.requires || Boolean(state.lakeCottages?.[cot.requires]);
          const roomUnlockCost = FLOOR_BUILD_CONFIG.terapungPulauRoomUnlockCost;
          return (
            <div key={cot.id} className="info-card" style={{ padding: 10 }}>
              <div style={{ fontWeight: 800, fontSize: 13 }}>
                {cot.name} <span className="pill-tag gold">360m Tukang</span>
              </div>
              <div className="card-meta" style={{ fontSize: 11.5 }}>
                {owned ? `${unlockedRooms}/${maxRooms} kamar aktif` : `${maxRooms} kamar (2 awal)`} · +{formatShortRp(unlockedRooms * cot.rentPerRoom)}/bln
              </div>
              {owned ? (
                unlockedRooms >= maxRooms ? (
                  <span className="pill-tag pos">
                    ✓ {unlockedRooms}/{maxRooms} Kamar Penuh
                  </span>
                ) : unlockedRooms + queuedUnlock >= maxRooms ? (
                  <span className="pill-tag gold">🔨 Membuka kamar...</span>
                ) : (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={state.cash < roomUnlockCost}
                    onClick={() => handleRes(gameStore.unlockCottageRoom(cot.id))}
                  >
                    ➕ Buka Kamar (Rp 60jt · 2m)
                  </button>
                )
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={queued || !mainAndBranchApt || !prereqOk || state.cash < cot.cost}
                  onClick={() => handleRes(gameStore.buyLakeCottage(cot.id))}
                >
                  {queued ? '🔨 Dibangun' : `Bangun (${formatShortRp(cot.cost)})`}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Rival Lv 40 Standard (Koh Hendra Kos Primadona) */}
      <h3 className="font-display" style={{ margin: '4px 0 0', fontSize: 16 }}>
        ⚔️ Rival Kos Primadona (Level 40)
      </h3>
      <div className="info-card" style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <div style={{ flex: 1, minWidth: 220 }}>
          <div style={{ fontWeight: 800, fontSize: 14 }}>
            {RIVAL_CONFIG.kosName} ({RIVAL_CONFIG.ownerName})
          </div>
          <p className="card-meta">
            {RIVAL_CONFIG.desc} Hasil pasif +{formatShortRp(RIVAL_CONFIG.monthlyIncomeAfterBuyout)}/bln.
          </p>
        </div>
        {state.rival.buyoutOwned ? (
          <span className="pill-tag pos">👑 Kos Keempat Aktif</span>
        ) : (
          <button
            type="button"
            className="btn btn-danger btn-sm"
            disabled={state.level < RIVAL_CONFIG.minLevel || state.cash < RIVAL_CONFIG.buyoutCost}
            onClick={() => handleRes(gameStore.buyoutRival())}
          >
            Akuisisi ({formatShortRp(RIVAL_CONFIG.buyoutCost)})
          </button>
        )}
      </div>

      {/* Pulau Wisata Lv 50 */}
      <h3 className="font-display" style={{ margin: '4px 0 0', fontSize: 16 }}>
        🏝️ Pulau Wisata (Level 50)
      </h3>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))', gap: 8 }}>
        {PULAU_WISATA_PROJECTS.map((proj) => {
          const built = Boolean(state.pulauProjects?.[proj.id]);
          const prereqOk = !proj.requires || Boolean(state.pulauProjects?.[proj.requires]);
          const queued = (state.tukangQueue || []).some(
            (t) => (t.type === 'buildPulauProject' || t.type === 'buildPulauTower') && t.projectId === proj.id
          );
          const towerFloors = Math.max(1, Number(state.pulauTowerFloors?.[proj.id]) || 1);
          const maxTowerRooms = towerFloors * PULAU_TOWER_FLOOR_CONFIG.roomsPerFloor;
          const towerRooms = Number(state.pulauTowerUnlockedRooms?.[proj.id]) || towerFloors * 2;
          const queuedTowerRooms = (state.tukangQueue || []).filter(
            (t) => t.type === 'unlockPulauRoom' && t.towerId === proj.id
          ).length;
          const queuedTowerFloor = (state.tukangQueue || []).some(
            (t) => t.type === 'buildPulauTowerFloor' && t.towerId === proj.id
          );
          const liveMonthlyIncome =
            built && proj.kind === 'tower' ? computePulauTowerMonthlyIncome(proj, state) : proj.monthlyIncome;

          return (
            <div key={proj.id} className="info-card" style={{ padding: 10 }}>
              <div style={{ fontWeight: 800, fontSize: 13 }}>
                {proj.icon} {proj.name}
              </div>
              <div className="card-meta" style={{ fontSize: 11.5 }}>
                Lv {proj.minLevel} · {proj.buildMinutes}m Tukang · +{formatShortRp(liveMonthlyIncome)}/bln
                {proj.rentBonusPct ? ' · +5% sewa global' : ''}
              </div>
              {built ? (
                proj.kind === 'tower' ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span className="pill-tag pos">
                      ✓ Lt {towerFloors}/{PULAU_TOWER_FLOOR_CONFIG.maxFloors} · {towerRooms}/{maxTowerRooms} kmr
                    </span>
                    {towerFloors < PULAU_TOWER_FLOOR_CONFIG.maxFloors && (
                      <button
                        type="button"
                        className="btn btn-accent btn-sm"
                        disabled={queuedTowerFloor || state.cash < PULAU_TOWER_FLOOR_CONFIG.cost}
                        onClick={() => handleRes(gameStore.buildPulauTowerFloor(proj.id))}
                      >
                        {queuedTowerFloor ? '🔨 Bangun Lantai...' : `🏗️ Lt ${towerFloors + 1} (1,2M · 240m)`}
                      </button>
                    )}
                    {towerRooms >= maxTowerRooms ? (
                      <span className="pill-tag gold">
                        {towerFloors < PULAU_TOWER_FLOOR_CONFIG.maxFloors
                          ? 'Kamar penuh · Bangun Lt baru'
                          : '✓ Semua Kamar Penuh'}
                      </span>
                    ) : towerRooms + queuedTowerRooms >= maxTowerRooms ? (
                      <span className="pill-tag gold">🔨 Membuka kamar...</span>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        disabled={state.cash < PULAU_TOWER_FLOOR_CONFIG.roomUnlockCost}
                        onClick={() => handleRes(gameStore.unlockPulauRoom(proj.id))}
                      >
                        ➕ Kamar (60jt · 2m)
                      </button>
                    )}
                  </div>
                ) : (
                  <span className="pill-tag pos">✓ Selesai</span>
                )
              ) : (
                <button
                  type="button"
                  className="btn btn-accent btn-sm"
                  disabled={queued || !prereqOk || state.level < proj.minLevel || state.cash < proj.cost}
                  onClick={() => handleRes(gameStore.buildPulauProject(proj.id))}
                >
                  {queued ? '🔨 Dibangun' : formatShortRp(proj.cost)}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </ModalFrame>
  );
}
