import React, { useEffect, useMemo, useState } from 'react';
import { BANK_LOANS, CASINO_BETS, INVESTMENTS, PINJOL_LOANS, PINJOL_MAX_TOTAL } from '../game/data.js';
import {
  calculateNetWorth,
  computeMonthlyBillsBreakdown,
  computeMonthlyProjection,
  formatRp,
  formatShortRp,
  gameStore,
  useGameStore,
} from '../game/store.js';
import { ModalFrame } from './ModalFrame.jsx';
import { sfx } from '../audio/sfx.js';

function computeLoanPayoff(loan) {
  const interestPerMo =
    loan.interestPerMonth ??
    Math.round((loan.principal || loan.remainingBalance) * (loan.monthlyRate || 0.015));
  const remainingInterest = interestPerMo * (loan.remainingMonths || 0);
  return Math.round((loan.remainingBalance || 0) + remainingInterest * 0.5);
}

function MiniLineChart({ values = [], color = '#2a6b4e', height = 90 }) {
  if (!values || values.length < 2) {
    return (
      <div className="card-meta" style={{ textAlign: 'center', padding: 16 }}>
        Grafik muncul setelah minimal 2 titik data tercatat.
      </div>
    );
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = Math.max(1, max - min);
  const w = 320;
  const pts = values
    .map((v, idx) => {
      const x = (idx / (values.length - 1)) * (w - 16) + 8;
      const y = height - 10 - ((v - min) / span) * (height - 20);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return (
    <svg viewBox={`0 0 ${w} ${height}`} style={{ width: '100%', height: `${height}px`, display: 'block' }}>
      <polyline fill="none" stroke={color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" points={pts} />
    </svg>
  );
}

export function KeuanganModal({ onClose, onOpenPinjaman }) {
  const state = useGameStore((s) => s);
  const [tab, setTab] = useState('keuangan');
  const [err, setErr] = useState('');

  const handleAction = (res) => {
    if (res && !res.ok && res.reason) {
      setErr(res.reason);
      sfx.play('warn');
    } else {
      setErr('');
    }
  };

  const netWorth = useMemo(() => calculateNetWorth(state), [state]);
  const proj = useMemo(() => computeMonthlyProjection(state), [state]);
  const billBd = useMemo(() => computeMonthlyBillsBreakdown(state), [state]);
  const totalDebt = (state.loans || []).reduce((sum, l) => sum + (l.remainingBalance || 0), 0);

  const arrearsList = useMemo(() => {
    const out = [];
    for (const prop of Object.values(state.properties)) {
      if (!prop.owned) continue;
      for (const room of prop.rooms) {
        if (room.tenant && (room.tenant.arrears || 0) > 0) {
          out.push({ propertyId: prop.id, propName: prop.name, room });
        }
      }
    }
    return out;
  }, [state]);

  return (
    <ModalFrame title="Keuangan" icon="💵" onClose={onClose} maxWidth={780} variant="dock">
      <div className="seg" role="tablist" aria-label="Menu keuangan">
        {[
          { id: 'keuangan', icon: '📊', label: 'Keuangan' },
          { id: 'tagih', icon: '🧾', label: `Tagih hutang (${arrearsList.length})` },
          { id: 'catatan', icon: '📒', label: 'Catatan' },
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

      {tab === 'keuangan' && (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
            <div className="stat-card">
              <div className="stat-card-value">{formatShortRp(netWorth)}</div>
              <div className="stat-card-label">TOTAL ASET BERSIH</div>
            </div>
            <div className="stat-card">
              <div className="stat-card-value" style={{ color: 'var(--brand)' }}>
                {formatShortRp(state.cash)}
              </div>
              <div className="stat-card-label">KAS TUNAI</div>
            </div>
            <div className={`stat-card ${totalDebt > 0 ? 'danger' : ''}`}>
              <div className="stat-card-value" style={{ color: totalDebt > 0 ? 'var(--danger)' : 'var(--text-primary)' }}>
                {formatShortRp(totalDebt)}
              </div>
              <div className="stat-card-label">UTANG AKTIF</div>
            </div>
          </div>

          {/* Sejauh ini bulan ini (live monthLedger) */}
          <div className="info-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 className="font-display" style={{ margin: 0, fontSize: 15 }}>
                Sejauh ini bulan ini (Bln {state.month} · Hari {state.day})
              </h3>
              <span className="pill-tag pos">Catatan berjalan</span>
            </div>
            {[
              { label: 'Setoran kamar masuk', val: state.monthLedger?.rentIncome || 0 },
              { label: 'Omzet Warung Kopdes', val: state.monthLedger?.warungIncome || 0 },
              { label: 'Hasil usaha kavling', val: state.monthLedger?.lotIncome || 0 },
              { label: 'Pendapatan lain & dividen', val: state.monthLedger?.otherIncome || 0 },
              {
                label: 'Tagihan, gaji & cicilan terbayar',
                val: -(
                  (state.monthLedger?.billsPaid || 0) +
                  (state.monthLedger?.staffPaid || 0) +
                  (state.monthLedger?.loanPaid || 0) +
                  (state.monthLedger?.taxPaid || 0)
                ),
              },
            ].map((row, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                <span style={{ color: 'var(--text-secondary)' }}>{row.label}</span>
                <span style={{ fontWeight: 700, color: row.val >= 0 ? 'var(--brand)' : 'var(--danger)' }}>
                  {row.val >= 0 ? `+${formatRp(row.val)}` : formatRp(row.val)}
                </span>
              </div>
            ))}
          </div>

          <div className="info-card">
            <h3 className="font-display" style={{ margin: 0, fontSize: 15.5 }}>
              Proyeksi Arus Kas Bulanan
            </h3>
            {[
              { label: 'Sewa kamar aktif', val: proj.rentIncome },
              { label: 'Estimasi Warung Kopdes', val: proj.warungEstimate },
              { label: 'Estimasi Kavling Bisnis', val: proj.lotEstimate },
              { label: 'Pendapatan Properti Pasif', val: proj.passivePropertyIncome },
              { label: 'Total Tagihan & Gaji Staf', val: -proj.bills },
              { label: 'Cicilan Bank, Gadai & Pinjol', val: -proj.loanInstallments },
              { label: 'Pajak Krisis (Lv 35+, laba > 500jt)', val: -proj.tax },
            ].map((row, idx) => (
              <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13 }}>
                <span style={{ color: 'var(--text-secondary)' }}>{row.label}</span>
                <span style={{ fontWeight: 800, color: row.val >= 0 ? 'var(--brand)' : 'var(--danger)' }}>
                  {row.val >= 0 ? `+${formatRp(row.val)}` : formatRp(row.val)}
                </span>
              </div>
            ))}
            <div
              style={{
                borderTop: '1.5px solid var(--border-subtle)',
                paddingTop: 8,
                marginTop: 4,
                display: 'flex',
                justifyContent: 'space-between',
                fontWeight: 800,
                fontSize: 14.5,
              }}
            >
              <span>Estimasi Laba Bersih / Bulan</span>
              <span style={{ color: proj.netProfit >= 0 ? 'var(--brand)' : 'var(--danger)' }}>
                {proj.netProfit >= 0 ? `+${formatRp(proj.netProfit)}` : formatRp(proj.netProfit)}
              </span>
            </div>
          </div>

          {/* Rincian Tagihan Eksak (Collapsible Accordion matching papikos) */}
          <details className="kos-accordion">
            <summary>
              <span>
                🧾 Rincian Tagihan Bulanan ({formatShortRp(billBd.total)}/bln)
              </span>
            </summary>
            <div className="kos-accordion-body">
              {billBd.inflationMult > 1 && (
                <span className="pill-tag gold" style={{ alignSelf: 'flex-start' }}>
                  Inflasi x{billBd.inflationMult.toFixed(2)} (+8%/12bln)
                </span>
              )}
              {[
                { label: 'Utilitas dasar (Listrik 150rb + Air 75rb + Sampah 40rb + RT 35rb)', val: billBd.baseUtility },
                { label: 'PBB (0,3% NJOP gedung)', val: billBd.pbb },
                { label: 'Perawatan gedung (120rb × kamar terbuka)', val: billBd.buildingMaintenance },
                { label: 'Utilitas penghuni (Listrik 80rb + Air 40rb / org)', val: billBd.tenantUtility },
                { label: 'Listrik fasilitas dalam kamar (AC, TV, Kulkas, KM)', val: billBd.facilityPower },
                { label: 'Opex fasilitas bersama (Wi-Fi, Lift, dll.)', val: billBd.sharedUpkeep },
                { label: 'Gaji Tim CS, Security, Penjaga Kos & Penjaga Toko', val: billBd.staffSalaries },
              ].map((item, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5 }}>
                  <span style={{ color: 'var(--text-secondary)' }}>{item.label}</span>
                  <span style={{ fontWeight: 700 }}>{formatRp(item.val)}</span>
                </div>
              ))}
              <div
                style={{
                  borderTop: '1px solid var(--border-subtle)',
                  paddingTop: 6,
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontWeight: 800,
                  fontSize: 13.5,
                }}
              >
                <span>Total Tagihan / Bulan</span>
                <span style={{ color: 'var(--danger)' }}>{formatRp(billBd.total)}</span>
              </div>
            </div>
          </details>

          <div className="info-card">
            <h3 className="font-display" style={{ margin: 0, fontSize: 15 }}>
              📈 GRAFIK KEUANGAN (Total Aset Bersih)
            </h3>
            {(state.financeHistory || []).length === 0 ? (
              <div className="card-meta" style={{ textAlign: 'center', padding: 16 }}>
                Grafik muncul setelah tutup buku pertama.
              </div>
            ) : (
              <MiniLineChart
                values={[135_000_000, ...state.financeHistory.map((h) => h.netWorth), netWorth]}
                color="#1f5c4a"
                height={100}
              />
            )}
          </div>
        </>
      )}

      {tab === 'tagih' && (
        <>
          {err && <div className="pill-tag neg">⚠️ {err}</div>}
          <div className="info-card">
            <div style={{ fontWeight: 800, fontSize: 14 }}>Tunggakan Sewa Penghuni</div>
            {arrearsList.length === 0 ? (
              <p className="card-meta">Semua penghuni tertib membayar sewa, tidak ada tunggakan saat ini.</p>
            ) : (
              arrearsList.map(({ propertyId, propName, room }) => {
                const cd = room.tenant.arrearsCollectCooldownDays || 0;
                return (
                  <div
                    key={`${propertyId}_${room.id}`}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingTop: 8,
                      borderTop: '1px solid var(--border-subtle)',
                      gap: 8,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 13 }}>
                        {room.tenant.name} (Kamar {room.code} · {propName})
                      </div>
                      <div style={{ fontSize: 12, color: 'var(--danger)', fontWeight: 800 }}>
                        Menunggak: {formatRp(room.tenant.arrears)}
                        {cd > 0 ? ` · Cooldown ${cd}h` : ''}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        disabled={cd > 0}
                        onClick={() => handleAction(gameStore.collectTenantArrears(propertyId, room.id, 'soft'))}
                      >
                        🙏 Tagih baik-baik
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={cd > 0}
                        onClick={() => handleAction(gameStore.collectTenantArrears(propertyId, room.id, 'hard'))}
                      >
                        😤 Tagih keras
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="info-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: 800, fontSize: 14 }}>Pinjaman Bank, Gadai & Pinjol Aktif</span>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => onOpenPinjaman?.()}>
                Kelola Pinjaman
              </button>
            </div>
            {(state.loans || []).length === 0 ? (
              <p className="card-meta">Kamu bebas utang! Arus kas sangat sehat.</p>
            ) : (
              state.loans.map((l) => {
                const payoff = computeLoanPayoff(l);
                return (
                  <div
                    key={l.id}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      paddingTop: 8,
                      borderTop: '1px solid var(--border-subtle)',
                      gap: 8,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, fontSize: 13 }}>
                        {l.isPinjol ? '⚠️ ' : '🏦 '}
                        {l.name} ({l.remainingMonths} bln lagi)
                      </div>
                      <div className="card-meta">
                        Cicilan {formatShortRp(l.monthlyPayment)}/bln · Sisa pokok {formatShortRp(l.remainingBalance)} · Diskon 50% sisa bunga
                      </div>
                    </div>
                    <button
                      type="button"
                      className="btn btn-accent btn-sm"
                      disabled={state.cash < payoff}
                      onClick={() => handleAction(gameStore.repayLoan(l.id))}
                    >
                      Lunasi ({formatShortRp(payoff)})
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </>
      )}

      {tab === 'catatan' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {(state.lastRentAdjustments || []).length > 0 && (
            <div className="info-card" style={{ background: '#fffdf2', borderColor: '#f2c230' }}>
              <div style={{ fontWeight: 800, fontSize: 13.5 }}>
                📈 Penyesuaian Sewa Bulan Lalu & Komentar Penghuni
              </div>
              {state.lastRentAdjustments.map((adj, idx) => (
                <div
                  key={idx}
                  style={{
                    fontSize: 12,
                    paddingTop: idx > 0 ? 6 : 0,
                    borderTop: idx > 0 ? '1px solid #f5e6b3' : 'none',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                    <strong>
                      {adj.jobIcon} {adj.tenantName} (Kamar {adj.roomCode})
                    </strong>
                    <span style={{ color: 'var(--brand)', fontWeight: 800 }}>
                      +{formatShortRp(adj.delta)}/bln
                    </span>
                  </div>
                  <div className="card-meta" style={{ fontSize: 11.5 }}>
                    "{adj.comment}" (Betah {adj.happiness}%)
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="info-card">
            <div style={{ fontWeight: 800, fontSize: 14 }}>Arsip Laporan Bulanan (Maks 12 Bulan)</div>
            {(state.financeHistory || []).length === 0 ? (
              <p className="card-meta">Catatan bulanan akan muncul otomatis saat penutupan buku di akhir Bulan 1.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {[...state.financeHistory].reverse().map((h) => (
                  <details key={h.month} className="kos-accordion">
                    <summary style={{ padding: '9px 12px', fontSize: 12.5 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', flex: 1, gap: 8, flexWrap: 'wrap' }}>
                        <strong>Bulan {h.month}</strong>
                        <span style={{ color: 'var(--brand)' }}>Masuk {formatShortRp(h.income)}</span>
                        <span style={{ color: 'var(--danger)' }}>Keluar {formatShortRp(h.expenses)}</span>
                        <strong style={{ color: h.profit >= 0 ? 'var(--brand)' : 'var(--danger)' }}>
                          {h.profit >= 0 ? `+${formatShortRp(h.profit)}` : formatShortRp(h.profit)}
                        </strong>
                      </div>
                    </summary>
                    <div className="kos-accordion-body" style={{ fontSize: 12 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Sewa kamar</span>
                        <strong style={{ color: 'var(--brand)' }}>+{formatRp(h.rentIncome || 0)}</strong>
                      </div>
                      {(h.warungIncome || 0) > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>Warung Kopdes</span>
                          <strong style={{ color: 'var(--brand)' }}>+{formatRp(h.warungIncome)}</strong>
                        </div>
                      )}
                      {(h.lotIncome || 0) > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>Kavling bisnis</span>
                          <strong style={{ color: 'var(--brand)' }}>+{formatRp(h.lotIncome)}</strong>
                        </div>
                      )}
                      {(h.otherIncome || 0) > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>Pendapatan lain & dividen</span>
                          <strong style={{ color: 'var(--brand)' }}>+{formatRp(h.otherIncome)}</strong>
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-secondary)' }}>Tagihan gedung & utilitas</span>
                        <strong style={{ color: 'var(--danger)' }}>-{formatRp(h.billsPaid || 0)}</strong>
                      </div>
                      {(h.staffPaid || 0) > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>Gaji staf</span>
                          <strong style={{ color: 'var(--danger)' }}>-{formatRp(h.staffPaid)}</strong>
                        </div>
                      )}
                      {(h.loanPaid || 0) > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>Cicilan pinjaman</span>
                          <strong style={{ color: 'var(--danger)' }}>-{formatRp(h.loanPaid)}</strong>
                        </div>
                      )}
                      {(h.taxPaid || 0) > 0 && (
                        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                          <span style={{ color: 'var(--text-secondary)' }}>Pajak krisis</span>
                          <strong style={{ color: 'var(--danger)' }}>-{formatRp(h.taxPaid)}</strong>
                        </div>
                      )}
                      {(h.rentAdjustments || []).length > 0 && (
                        <div style={{ borderTop: '1px dashed var(--border-subtle)', paddingTop: 6, marginTop: 4 }}>
                          <div style={{ fontWeight: 800, fontSize: 11.5, marginBottom: 3 }}>
                            Komentar kenaikan sewa:
                          </div>
                          {h.rentAdjustments.map((adj, idx) => (
                            <div key={idx} className="card-meta" style={{ fontSize: 11.5 }}>
                              • {adj.tenantName} ({adj.roomCode}, +{formatShortRp(adj.delta)}): "{adj.comment}"
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </details>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </ModalFrame>
  );
}

export function PinjamanModal({ initialTab = 'bank', onClose }) {
  const state = useGameStore((s) => s);
  const [tab, setTab] = useState(initialTab);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (initialTab) setTab(initialTab);
  }, [initialTab]);

  const handleRes = (res) => {
    if (res && !res.ok && res.reason) {
      setErr(res.reason);
      sfx.play('warn');
    } else {
      setErr('');
    }
  };

  const activePinjolTotal = (state.loans || [])
    .filter((l) => l.isPinjol)
    .reduce((sum, l) => sum + (l.remainingBalance || 0), 0);

  return (
    <ModalFrame title="Pinjaman Modal" icon="💳" onClose={onClose} maxWidth={720} variant="dock">
      {err && <div className="pill-tag neg">⚠️ {err}</div>}

      <div className="tab-row">
        <button
          type="button"
          className={`tab-btn ${tab === 'bank' ? 'brand-active' : ''}`}
          onClick={() => setTab('bank')}
        >
          🏦 Bank Nusantara (1,5%/bln flat)
        </button>
        <button
          type="button"
          className={`tab-btn ${tab === 'pinjol' ? 'active' : ''}`}
          onClick={() => setTab('pinjol')}
        >
          ⚠️ Pinjol (20%/bln · 3 bln)
        </button>
      </div>

      {tab === 'bank' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="pill-tag pos" style={{ justifyContent: 'center' }}>
            Bunga flat 1,5%/bln · Pelunasan cepat mendapat diskon 50% sisa bunga!
          </div>
          {BANK_LOANS.map((l) => {
            const active = state.loans.some((x) => x.productId === l.id);
            const eligible = state.level >= l.minLevel && state.reputation >= l.minReputation;
            const monthly = Math.round(l.principal / l.tenorMonths + l.principal * l.monthlyRate);
            return (
              <div
                key={l.id}
                className="info-card"
                style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: 14 }}>
                    🏦 {l.name} · {formatShortRp(l.principal)}
                  </div>
                  <p className="card-meta" style={{ fontSize: 12 }}>
                    {l.desc} · Cicilan {formatShortRp(monthly)}/bln ({l.tenorMonths} bln) · Syarat Lv {l.minLevel}, Rep {l.minReputation}
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  disabled={active || !eligible}
                  onClick={() => handleRes(gameStore.takeBankLoan(l.id))}
                >
                  {active ? 'Aktif' : eligible ? 'Ajukan' : 'Terkunci'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'pinjol' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <div className="info-card" style={{ background: 'var(--danger-soft)', borderColor: '#f4a3a3' }}>
            <strong style={{ color: '#991b1b', fontSize: 13 }}>
              ⚠️ Peringatan Risiko Pinjol (Plafon terpakai {formatShortRp(activePinjolTotal)} / {formatShortRp(PINJOL_MAX_TOTAL)})
            </strong>
            <p className="card-meta" style={{ color: '#7f1d1d' }}>
              Bunga 20% per bulan tenor 3 bulan (maks total Rp 20jt). Mengambil pinjol menurunkan reputasi, dan menunggak cicilan membuat DC meneror kos (reputasi -12)!
            </p>
          </div>
          {PINJOL_LOANS.map((l) => {
            const overCap = activePinjolTotal + l.principal > PINJOL_MAX_TOTAL;
            const monthly = Math.round(l.principal / l.tenorMonths + l.principal * l.monthlyRate);
            return (
              <div
                key={l.id}
                className="info-card"
                style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: 14 }}>
                    💸 {l.name} · {formatShortRp(l.principal)}
                  </div>
                  <p className="card-meta" style={{ fontSize: 12 }}>
                    {l.desc} · Cicilan {formatShortRp(monthly)}/bln ({l.tenorMonths} bln)
                  </p>
                </div>
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  disabled={overCap}
                  onClick={() => handleRes(gameStore.takePinjol(l.id))}
                >
                  {overCap ? 'Limit Penuh' : 'Cairkan'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {(state.loans || []).length > 0 && (
        <div className="info-card">
          <div style={{ fontWeight: 800, fontSize: 14 }}>Pinjaman Berjalan</div>
          {state.loans.map((loan) => {
            const payoff = computeLoanPayoff(loan);
            return (
              <div
                key={loan.id}
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  borderTop: '1px solid var(--border-subtle)',
                  paddingTop: 8,
                  gap: 8,
                }}
              >
                <div>
                  <div style={{ fontWeight: 800, fontSize: 13 }}>{loan.name}</div>
                  <div className="card-meta">
                    Sisa {loan.remainingMonths} bln · Pokok {formatShortRp(loan.remainingBalance)} · Diskon 50% sisa bunga
                  </div>
                </div>
                <button
                  type="button"
                  className="btn btn-accent btn-sm"
                  disabled={state.cash < payoff}
                  onClick={() => handleRes(gameStore.repayLoan(loan.id))}
                >
                  Lunasi ({formatShortRp(payoff)})
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ModalFrame>
  );
}

export function JudolModal({ onClose }) {
  const state = useGameStore((s) => s);
  const [gameTab, setGameTab] = useState('slot');
  const [bet, setBet] = useState(CASINO_BETS[0]);
  const [togelNumber, setTogelNumber] = useState(7);
  const [roletChoice, setRoletChoice] = useState('merah');
  const [err, setErr] = useState('');

  const last = state.casino?.lastResult;
  const netCasino = (state.casino?.totalWon || 0) - (state.casino?.totalBet || 0);

  const runBet = (res) => {
    if (res && !res.ok && res.reason) setErr(res.reason);
    else setErr('');
  };

  return (
    <ModalFrame title="Judol Online (Edukasi Satir)" icon="🎰" onClose={onClose} maxWidth={680} variant="dock">
      {/* Red Warning Box + Fair RNG Toggle */}
      <div className="info-card" style={{ background: 'var(--danger-soft)', borderColor: '#f4a3a3' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div>
            <strong style={{ color: '#991b1b', fontSize: 13.5 }}>⚠️ STOP JUDI ONLINE!</strong>
            <p className="card-meta" style={{ color: '#7f1d1d', fontSize: 12 }}>
              {state.casino.fairMode
                ? 'Mode Fair RNG aktif (simulasi peluang adil sesuai rasio pembayaran).'
                : 'Mode Satir Asli aktif: bandar dirancang menang jangka panjang seperti judol sungguhan.'}
            </p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => gameStore.toggleFairCasino()}
          >
            {state.casino.fairMode ? '🎲 Mode: Fair RNG' : '😈 Mode: Satir Asli'}
          </button>
        </div>
      </div>

      {err && <div className="pill-tag neg">⚠️ {err}</div>}

      {/* Exact Bet Presets [50rb, 200rb, 1jt, 5jt, 10jt] */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 12.5, fontWeight: 800 }}>Taruhan:</span>
        {CASINO_BETS.map((amt) => (
          <button
            key={amt}
            type="button"
            className={`btn btn-sm ${bet === amt ? 'btn-accent' : 'btn-ghost'}`}
            onClick={() => setBet(amt)}
          >
            {formatShortRp(amt)}
          </button>
        ))}
      </div>

      {/* 3 Game Tabs */}
      <div className="tab-row">
        {[
          { id: 'slot', label: '🎰 Slot (50×/5×/2×)' },
          { id: 'togel', label: '🔢 Togel (70×)' },
          { id: 'rolet', label: '🎡 Rolet (2×/36×)' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            className={`tab-btn ${gameTab === t.id ? 'active' : ''}`}
            onClick={() => setGameTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>

      {gameTab === 'slot' && (
        <div className="info-card" style={{ alignItems: 'center', textAlign: 'center', background: '#1e1b2e', color: '#fff' }}>
          <div className="font-display" style={{ fontSize: 18, color: '#fde047' }}>
            ⚡ SLOT GACOR 777 ⚡
          </div>
          <div style={{ fontSize: 11.5, color: '#d4d0e6' }}>
            7️⃣7️⃣7️⃣ = 50× · 💎💎💎 = 5× · Pair = 2×
          </div>
          <div style={{ display: 'flex', gap: 14, fontSize: 44, padding: '12px 18px', background: '#2d2747', borderRadius: 16 }}>
            {(last?.game === 'slot' ? last.reels : ['🍒', '💎', '7️⃣']).map((sym, i) => (
              <span key={i}>{sym}</span>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-accent"
            style={{ width: '100%', maxWidth: 260 }}
            onClick={() => runBet(gameStore.playSlot(bet))}
          >
            🎰 Putar ({formatShortRp(bet)})
          </button>
        </div>
      )}

      {gameTab === 'togel' && (
        <div className="info-card" style={{ alignItems: 'center', textAlign: 'center' }}>
          <div style={{ fontWeight: 800, fontSize: 14 }}>Tebak Angka 2D (00 sampai 99 · Bayar 70×)</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
            <input
              type="number"
              min={0}
              max={99}
              className="input-field"
              style={{ width: 90, textAlign: 'center', fontWeight: 800, fontSize: 18 }}
              value={togelNumber}
              onChange={(e) => setTogelNumber(Math.max(0, Math.min(99, Number(e.target.value) || 0)))}
            />
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => setTogelNumber(Math.floor(Math.random() * 100))}
            >
              🎲 Acak
            </button>
          </div>
          <button
            type="button"
            className="btn btn-accent"
            onClick={() => runBet(gameStore.playTogel(bet, togelNumber))}
          >
            🔢 Pasang {String(togelNumber).padStart(2, '0')} ({formatShortRp(bet)})
          </button>
        </div>
      )}

      {gameTab === 'rolet' && (
        <div className="info-card" style={{ alignItems: 'center', textAlign: 'center' }}>
          <div style={{ fontWeight: 800, fontSize: 14 }}>Pilih Taruhan Rolet (2× Warna · 36× Angka 0/Hijau)</div>
          <div className="tab-row" style={{ width: '100%' }}>
            {[
              { id: 'merah', label: '🔴 Merah (2×)' },
              { id: 'hitam', label: '⚫ Hitam (2×)' },
              { id: 'hijau', label: '🟢 Hijau / 0 (36×)' },
            ].map((c) => (
              <button
                key={c.id}
                type="button"
                className={`tab-btn ${roletChoice === c.id ? 'brand-active' : ''}`}
                onClick={() => setRoletChoice(c.id)}
              >
                {c.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="btn btn-accent"
            onClick={() => runBet(gameStore.playRolet(bet, roletChoice))}
          >
            🎡 Putar Rolet ({formatShortRp(bet)})
          </button>
        </div>
      )}

      {last && (
        <div className={`pill-tag ${last.won ? 'pos' : 'neg'}`} style={{ padding: '8px 12px', justifyContent: 'center' }}>
          {last.note}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: 'var(--text-secondary)' }}>
        <span>Total Pasang: {formatShortRp(state.casino.totalBet)}</span>
        <span>Total Menang: {formatShortRp(state.casino.totalWon)}</span>
        <strong style={{ color: netCasino >= 0 ? 'var(--brand)' : 'var(--danger)' }}>
          Selisih: {netCasino >= 0 ? `+${formatShortRp(netCasino)}` : formatShortRp(netCasino)}
        </strong>
      </div>
    </ModalFrame>
  );
}

export function InvestasiModal({ onClose }) {
  const state = useGameStore((s) => s);
  const [err, setErr] = useState('');

  let portfolioVal = 0;
  let costBasis = 0;
  let estMonthlyDiv = 0;
  for (const inv of INVESTMENTS) {
    const h = state.investments.holdings[inv.id] || { units: 0, avgCost: 0 };
    const price = state.investments.prices[inv.id] || inv.basePrice;
    portfolioVal += h.units * price;
    costBasis += h.units * h.avgCost;
    if (inv.dividendRate > 0) {
      estMonthlyDiv += Math.round(h.units * price * inv.dividendRate);
    }
  }
  const unrealized = portfolioVal - costBasis;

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
      title="Investasi & Pasar Modal"
      icon="📈"
      subtitle="Harga bergerak tiap tutup buku (tanggal 1) sekaligus pembagian dividen bulanan."
      onClose={onClose}
      maxWidth={760}
      variant="dock"
    >
      {err && <div className="pill-tag neg">⚠️ {err}</div>}

      {/* 3 KPI Top */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
        <div className="stat-card">
          <div className="stat-card-value">{formatShortRp(state.cash)}</div>
          <div className="stat-card-label">Kas Siap Investasi</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-value" style={{ color: 'var(--brand)' }}>
            {formatShortRp(portfolioVal)}
          </div>
          <div className="stat-card-label">Nilai Portofolio</div>
        </div>
        <div className={`stat-card ${unrealized < 0 ? 'danger' : ''}`}>
          <div
            className="stat-card-value"
            style={{ color: unrealized >= 0 ? 'var(--brand)' : 'var(--danger)' }}
          >
            {unrealized >= 0 ? `+${formatShortRp(unrealized)}` : formatShortRp(unrealized)}
          </div>
          <div className="stat-card-label">Untung / Rugi</div>
        </div>
      </div>

      <div className="pill-tag pos" style={{ justifyContent: 'space-between', padding: '7px 12px' }}>
        <span>📅 Harga diperbarui tiap tutup buku (tanggal 1 bulan baru)</span>
        <span>Est. Dividen: +{formatShortRp(estMonthlyDiv)}/bln</span>
      </div>

      {/* Insider Market News Banner */}
      {state.investments.activeNews && (
        <div className="info-card" style={{ background: 'var(--accent-soft)', borderColor: 'var(--accent)' }}>
          <div style={{ fontWeight: 800, fontSize: 13 }}>📰 Berita Pasar & Insider News (Bulan Depan)</div>
          <p className="card-meta" style={{ color: '#5c3c05', fontWeight: 600 }}>
            {state.investments.activeNews.headline}
          </p>
        </div>
      )}

      {/* 6 Instruments */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
        {INVESTMENTS.map((inv) => {
          const price = state.investments.prices[inv.id] || inv.basePrice;
          const hist = state.investments.history[inv.id] || [inv.basePrice];
          const prev = hist.length >= 2 ? hist[hist.length - 2] : inv.basePrice;
          const deltaPct = ((price - prev) / Math.max(1, prev)) * 100;
          const holding = state.investments.holdings[inv.id] || { units: 0, avgCost: 0 };
          const locked = state.level < inv.minLevel;

          return (
            <div key={inv.id} className="info-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div>
                  <div style={{ fontWeight: 800, fontSize: 14, display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span>
                      {inv.icon} {inv.name}
                    </span>
                    <span className="pill-tag">{inv.riskLabel}</span>
                    {inv.dividendRate > 0 && (
                      <span className="pill-tag pos">Div {(inv.dividendRate * 100).toFixed(1)}%/bln</span>
                    )}
                    {locked && <span className="pill-tag gold">🔒 Lv {inv.minLevel}</span>}
                  </div>
                  <div className="card-meta" style={{ fontSize: 12 }}>
                    {inv.desc}
                  </div>
                  <div style={{ display: 'flex', gap: 10, marginTop: 4, fontSize: 12.5, fontWeight: 800 }}>
                    <span>Harga: {formatRp(price)}</span>
                    <span style={{ color: deltaPct >= 0 ? 'var(--brand)' : 'var(--danger)' }}>
                      {deltaPct >= 0 ? `▲ +${deltaPct.toFixed(1)}%` : `▼ ${deltaPct.toFixed(1)}%`}
                    </span>
                    <span style={{ color: 'var(--text-secondary)' }}>Punya: {holding.units} unit</span>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  {(() => {
                    const cost1 = Math.round(price * (1 + (inv.fee || 0)));
                    const cost5 = Math.round(price * 5 * (1 + (inv.fee || 0)));
                    return (
                      <>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={locked || state.cash < cost1}
                          onClick={() => handleRes(gameStore.buyInvestment(inv.id, 1))}
                        >
                          +1
                        </button>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          disabled={locked || state.cash < cost5}
                          onClick={() => handleRes(gameStore.buyInvestment(inv.id, 5))}
                        >
                          +5
                        </button>
                      </>
                    );
                  })()}
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    disabled={holding.units <= 0}
                    onClick={() => handleRes(gameStore.sellInvestment(inv.id, 1))}
                  >
                    Jual 1
                  </button>
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    disabled={holding.units <= 0}
                    onClick={() => handleRes(gameStore.sellInvestment(inv.id, holding.units))}
                  >
                    Jual Semua
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </ModalFrame>
  );
}
