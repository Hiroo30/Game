/**
 * In-Game Wallet, Toko Diamond & Paket Juragan (100% Bebas Paywall QRIS / Uang Asli)
 * Seluruh katalog Toko 1:1 PapiKos + opsi bebas paywall (Tukar Uang Kos -> Diamond & Paket Juragan).
 */

export const PAKET_JURAGAN = {
  id: 'paket_juragan',
  name: 'Paket Juragan',
  badgeTitle: 'Juragan',
  subtitle: 'Starter pack lengkap buat ngebut bangun kerajaan kos tanpa paywall!',
  diamondCost: 490,
  cashCost: 25_000_000,
  freeUnlockLevel: 10,
  starterCashBonus: 50_000_000,
  starterDiamondBonus: 500,
  benefits: {
    starterCashBonus: 50_000_000,
    starterDiamondBonus: 500,
    offlineMonthsCap: 2,
    rentBonusPct: 0.15,
    extraTukangSlot: 1,
    earlyKeeperUnlock: true,
    earlyMandorUnlock: true,
    dailyCashBonus: 500_000,
    dailyDiamondBonus: 5,
  },
  benefitList: [
    'Modal langsung Rp 50.000.000 + 500 Diamond',
    'Progres idle offline diperpanjang sampai 2 bulan game (2x lebih cepat)',
    'Badge Juragan eksklusif di profil dan papan peringkat',
    'Bonus pendapatan sewa +15% dan +1 slot tukang permanen',
    'Diskon operasional & prioritas Penjaga Kos (Mandor) otomatis',
  ],
};

// Alias kompatibilitas
export const VIP_PACKAGE = PAKET_JURAGAN;

export const CASH_TO_DIAMOND_PACKS = [
  { id: 'c2d_10', diamonds: 10, cashCost: 1_000_000, label: '10 Diamond', tag: 'Hemat' },
  { id: 'c2d_50', diamonds: 50, cashCost: 4_500_000, label: '50 Diamond', tag: 'Populer' },
  { id: 'c2d_200', diamonds: 200, cashCost: 16_000_000, label: '200 Diamond', tag: 'Diskon 20%' },
  { id: 'c2d_500', diamonds: 500, cashCost: 35_000_000, label: '500 Diamond', tag: 'Terbaik' },
];

export const DIAMOND_EXCHANGE_PACKS = CASH_TO_DIAMOND_PACKS;

export const DIAMOND_TO_CASH_RATE = 100_000; // 1 Diamond = Rp 100rb

export const DIAMOND_TO_CASH_PRESETS = [10, 50, 100, 200, 400, 800];

export const DIAMOND_TO_CASH_PACKS = DIAMOND_TO_CASH_PRESETS.map((diamonds) => {
  const cashGain = diamonds * DIAMOND_TO_CASH_RATE;
  const jt = cashGain / 1_000_000;
  return {
    id: `d2c_${diamonds}`,
    diamonds,
    cashGain,
    label: `Tukar ${diamonds} 💎 -> Rp ${jt}jt`,
  };
});

export const KOS_KETIGA_PURCHASE = {
  id: 'kos_ketiga',
  name: 'Kos Ketiga (Blok C)',
  cashCost: 1_000_000_000,
  diamondCost: 1000,
  desc: 'Buka gedung Kos Ketiga di Blok C dengan 6 kamar siap huni C101 sampai C106 (instan).',
};

export const RENAME_CARD_COST = 250;

export const INSTANT_BOOSTS = [
  {
    id: 'rent_boost_2x',
    name: 'Boost sewa x2',
    icon: '🔥',
    diamondCost: 100,
    durationHours: 72,
    desc: 'Gandakan pendapatan sewa seluruh kamar selama 3 hari game (72 jam).',
  },
  {
    id: 'fill_empty_rooms',
    name: 'Isi semua kamar kosong',
    icon: '🚪',
    diamondCost: 50,
    desc: 'Langsung datangkan dan tempatkan penghuni berkualitas di semua kamar terbuka yang kosong.',
  },
  {
    id: 'call_applicants',
    name: 'Panggil pelamar',
    icon: '📣',
    diamondCost: 30,
    applicantsCount: 4,
    desc: 'Datangkan 4 calon penghuni baru berbudget baik ke antrean pelamar seketika.',
  },
  {
    id: 'vvip_guest',
    name: 'Tamu VVIP',
    icon: '👑',
    diamondCost: 80,
    durationDays: 30,
    rentMultiplier: 3,
    desc: 'Datangkan tamu VVIP ke kamar kosong dengan sewa 3x lipat selama 30 hari game!',
  },
  {
    id: 'full_mood',
    name: 'Mood semua penuh',
    icon: '🥳',
    diamondCost: 30,
    desc: 'Naikkan mood seluruh penghuni menjadi 100 dan buat kos bersih total.',
  },
  {
    id: 'fix_all_issues',
    name: 'Beres semua masalah',
    icon: '🛠️',
    diamondCost: 30,
    desc: 'Perbaiki seluruh kerusakan kamar, pulihkan kondisi 100%, dan bersihkan seluruh kamar.',
  },
  {
    id: 'rival_shield',
    name: 'Tameng saingan',
    icon: '🛡️',
    diamondCost: 60,
    durationDays: 30,
    desc: 'Lindungi kos dari gangguan dan sabotase saingan selama 30 hari game.',
  },
  {
    id: 'rename_card',
    name: 'Kartu ganti nama',
    icon: '🪪',
    diamondCost: 250,
    desc: 'Tambahkan 1 Kartu Ganti Nama untuk mengganti nama kos dan nama juragan kapan saja.',
  },
];

export function getCashToDiamondPack(packId) {
  return CASH_TO_DIAMOND_PACKS.find((p) => p.id === packId) || null;
}

export function getDiamondToCashPack(packId) {
  return DIAMOND_TO_CASH_PACKS.find((p) => p.id === packId) || null;
}

export function getInstantBoost(boostId) {
  return INSTANT_BOOSTS.find((b) => b.id === boostId) || null;
}

export function validatePaketJuraganClaim(state, method = 'cash') {
  if (state.isJuragan) {
    return { ok: false, reason: 'Paket Juragan sudah aktif di akunmu.' };
  }
  if (method === 'level') {
    if ((state.level || 1) < PAKET_JURAGAN.freeUnlockLevel) {
      return {
        ok: false,
        reason: `Capai Level ${PAKET_JURAGAN.freeUnlockLevel} untuk klaim gratis Paket Juragan.`,
      };
    }
    return { ok: true, method: 'level' };
  }
  if (method === 'diamond') {
    if ((state.diamonds || 0) < PAKET_JURAGAN.diamondCost) {
      return {
        ok: false,
        reason: `Butuh ${PAKET_JURAGAN.diamondCost} Diamond untuk klaim Paket Juragan.`,
      };
    }
    return { ok: true, method: 'diamond', cost: PAKET_JURAGAN.diamondCost };
  }
  if (method === 'dev') {
    return { ok: true, method: 'dev' };
  }
  if ((state.cash || 0) < PAKET_JURAGAN.cashCost) {
    return { ok: false, reason: 'Uang kos belum cukup (butuh Rp 25jt).' };
  }
  return { ok: true, method: 'cash', cost: PAKET_JURAGAN.cashCost };
}
