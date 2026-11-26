/**
 * Papi Kos Simulator - Core Static Data & Exact 1:1 PapiKos Catalog + Approved Enhancements
 * Seluruh teks Bahasa Indonesia bebas karakter em-dash.
 */

export const TIME_CONFIG = {
  msPerGameHour: 2000,
  hoursPerDay: 24,
  daysPerMonth: 30,
  dayStartHour: 6,
  rentDropIntervalHours: 6, // 4x per hari = 120x per bulan
  offlineSlowdown: 30,
  offlineSlowdownJuragan: 15,
  offlineCapMs: 12 * 60 * 60 * 1000,
};

export const INITIAL_CONFIG = {
  cash: 15_000_000,
  reputation: 40,
  roomsPerFloor: 6,
  unlockedRooms: 3,
  unlockedCondition: 75,
  lockedCondition: 30,
  baseRent: 1_200_000,
  baseBuildingAssetValue: 120_000_000,
  initialApplicants: 2,
  tukangBaseSlots: 2,
  tukangFreeSlotLevel: 10,
  tukangMaxExtraPurchases: 2,
  tukangMaxSlots: 5,
  extraTukangDiamondCosts: [150, 300],
  extraTukangCashCostLv10: 100_000_000,
  extraTukangCashCosts: [100_000_000, 100_000_000],
  initialCleanliness: 94,
  initialSecurity: 20,
  // Tagihan bulanan awal eksak Rp 705.000/bln (300rb + 45rb + 360rb)
  baseUtilityListrik: 150_000,
  baseUtilityAir: 75_000,
  baseUtilitySampah: 40_000,
  baseUtilityKeamananRt: 35_000,
  basePropertyBill: 300_000,
  pbbBaseValue: 15_000_000,
  pbbRate: 0.003,
  perUnlockedRoomBill: 120_000,
  perTenantElectricityBill: 80_000,
  perTenantWaterBill: 40_000,
  perTenantUtilityBill: 120_000,
  inflationRatePerYear: 0.08,
  kerjaBaktiCost: 300_000,
  kerjaBaktiCleanGain: 30,
  kerjaBaktiMoodCost: 3,
  bankruptcyDebtThreshold: -3_000_000,
  bankruptcyConsecutiveMonths: 2,
  taxStartLevel: 35,
  taxThreshold: 500_000_000,
  taxBrackets: [
    { upTo: 1_500_000_000, rate: 0.2 },
    { upTo: 5_000_000_000, rate: 0.4 },
    { upTo: Infinity, rate: 0.5 },
  ],
  keeperCashBuffer: 2_000_000,
  keeperRepairThresholds: [50, 70, 90],
  defaultKeeperThreshold: 70,
  moveTenantCost: 150_000,
  swapTenantCost: 300_000,
  moveCooldownDays: 7,
  warnCooldownDays: 7,
  warnBehavedDays: 30,
  arrearsCooldownDays: 7,
  bonus2xDefaultHours: 0,
};

export const FLOOR_BUILD_CONFIG = {
  costByFloor: {
    2: { cost: 25_000_000, buildMinutes: 15, sideBuildMinutes: 30, minLevel: 1, aptOnly: false },
    3: { cost: 50_000_000, buildMinutes: 30, sideBuildMinutes: 30, minLevel: 1, aptOnly: false },
    4: { cost: 75_000_000, buildMinutes: 60, sideBuildMinutes: 60, minLevel: 12, aptOnly: false },
    5: { cost: 100_000_000, buildMinutes: 120, sideBuildMinutes: 120, minLevel: 16, aptOnly: true },
    6: { cost: 170_000_000, buildMinutes: 180, sideBuildMinutes: 180, minLevel: 20, aptOnly: true },
    7: { cost: 230_000_000, buildMinutes: 240, sideBuildMinutes: 240, minLevel: 24, aptOnly: true },
    8: { cost: 300_000_000, buildMinutes: 300, sideBuildMinutes: 300, minLevel: 28, aptOnly: true },
  },
  roomUnlockCostByFloor: {
    1: { cost: 2_800_000, buildMinutes: 1 },
    2: { cost: 2_800_000, buildMinutes: 1 },
    3: { cost: 3_300_000, buildMinutes: 1 },
    4: { cost: 3_800_000, buildMinutes: 1 },
    5: { cost: 4_300_000, buildMinutes: 2 },
    6: { cost: 4_900_000, buildMinutes: 2 },
    7: { cost: 5_400_000, buildMinutes: 2 },
    8: { cost: 6_000_000, buildMinutes: 2 },
  },
  sideUnlockMultiplier: 2,
  sideFloorCostMultiplier: 2,
  terapungPulauRoomUnlockCost: 60_000_000,
  terapungPulauRoomUnlockMinutes: 2,
  upperFloorRentBonusFlat: 50_000,
  maxStandardFloors: 4,
  maxApartmentFloors: 8,
};

export const ROOM_FACILITIES = [
  {
    id: 'goodBed',
    name: 'Kasur',
    icon: '🛏️',
    points: 1,
    powerBill: 0,
    instant: true,
    levels: [
      { level: 1, label: 'Kasur Busa', cost: 700_000, rentBonus: 250_000, moodBonus: 2, aptOnly: false },
      { level: 2, label: 'Spring Bed', cost: 1_100_000, rentBonus: 150_000, moodBonus: 1, aptOnly: false },
      { level: 3, label: 'Dipan Kayu Jati', cost: 1_700_000, rentBonus: 150_000, moodBonus: 1, aptOnly: false },
      { level: 4, label: 'Queen Size', cost: 2_450_000, rentBonus: 150_000, moodBonus: 1, aptOnly: false },
      { level: 5, label: 'King Premium', cost: 3_500_000, rentBonus: 200_000, moodBonus: 1, aptOnly: false },
      { level: 6, label: 'King Hotel Apt', cost: 6_000_000, rentBonus: 300_000, moodBonus: 1, aptOnly: true },
      { level: 7, label: 'Latex Ortopedi Apt', cost: 9_500_000, rentBonus: 400_000, moodBonus: 2, aptOnly: true },
    ],
  },
  {
    id: 'wardrobe',
    name: 'Lemari',
    icon: '🚪',
    points: 1,
    powerBill: 0,
    instant: true,
    levels: [
      { level: 1, label: 'Lemari Plastik', cost: 500_000, rentBonus: 250_000, moodBonus: 1, aptOnly: false },
      { level: 2, label: 'Lemari Kayu 2 Pintu', cost: 850_000, rentBonus: 100_000, moodBonus: 1, aptOnly: false },
      { level: 3, label: 'Lemari Sliding Cermin', cost: 1_400_000, rentBonus: 150_000, moodBonus: 1, aptOnly: false },
      { level: 4, label: 'Wardrobe Built-in Apt', cost: 4_000_000, rentBonus: 250_000, moodBonus: 1, aptOnly: true },
      { level: 5, label: 'Walk-in Closet Apt', cost: 8_000_000, rentBonus: 400_000, moodBonus: 2, aptOnly: true },
    ],
  },
  {
    id: 'desk',
    name: 'Meja',
    icon: '🪑',
    points: 1,
    powerBill: 0,
    instant: true,
    levels: [
      { level: 1, label: 'Meja Belajar Lipat', cost: 350_000, rentBonus: 200_000, moodBonus: 1, aptOnly: false },
      { level: 2, label: 'Meja Kerja + Kursi', cost: 700_000, rentBonus: 100_000, moodBonus: 1, aptOnly: false },
      { level: 3, label: 'Meja WFH Ergonomis', cost: 1_250_000, rentBonus: 150_000, moodBonus: 1, aptOnly: false },
      { level: 4, label: 'Standing Desk Apt', cost: 3_500_000, rentBonus: 250_000, moodBonus: 1, aptOnly: true },
      { level: 5, label: 'Executive Setup Apt', cost: 7_500_000, rentBonus: 400_000, moodBonus: 2, aptOnly: true },
    ],
  },
  {
    id: 'ac',
    name: 'AC',
    icon: '❄️',
    points: 2,
    powerBill: 45_000,
    instant: true,
    levels: [
      { level: 1, label: 'AC Split 1/2 PK', cost: 1_250_000, rentBonus: 350_000, moodBonus: 2, aptOnly: false },
      { level: 2, label: 'AC Inverter 1 PK', cost: 1_950_000, rentBonus: 150_000, moodBonus: 1, aptOnly: false },
      { level: 3, label: 'AC Plasma Air Purifier', cost: 2_800_000, rentBonus: 200_000, moodBonus: 1, aptOnly: false },
      { level: 4, label: 'Smart AC Ducting Apt', cost: 5_500_000, rentBonus: 300_000, moodBonus: 1, aptOnly: true },
      { level: 5, label: 'Climate Control Suite Apt', cost: 10_000_000, rentBonus: 450_000, moodBonus: 2, aptOnly: true },
    ],
  },
  {
    id: 'ensuite',
    name: 'Kamar mandi dalam',
    icon: '🚿',
    points: 2,
    powerBill: 15_000,
    instant: true,
    levels: [
      { level: 1, label: 'KM Dalam Standar', cost: 3_150_000, rentBonus: 400_000, moodBonus: 2, aptOnly: false },
      { level: 2, label: 'Shower + Water Heater', cost: 1_400_000, rentBonus: 150_000, moodBonus: 1, aptOnly: false },
      { level: 3, label: 'Kloset Duduk + Kaca', cost: 2_100_000, rentBonus: 250_000, moodBonus: 1, aptOnly: false },
      { level: 4, label: 'Rain Shower Marmer Apt', cost: 7_000_000, rentBonus: 400_000, moodBonus: 2, aptOnly: true },
      { level: 5, label: 'Bathtub Jacuzzi Apt', cost: 12_000_000, rentBonus: 550_000, moodBonus: 2, aptOnly: true },
    ],
  },
  {
    id: 'tv',
    name: 'TV',
    icon: '📺',
    points: 1,
    powerBill: 15_000,
    instant: true,
    levels: [
      { level: 1, label: 'TV LED 24 inci', cost: 650_000, rentBonus: 150_000, moodBonus: 1, aptOnly: false },
      { level: 2, label: 'Smart TV 32 inci', cost: 1_250_000, rentBonus: 100_000, moodBonus: 1, aptOnly: false },
      { level: 3, label: 'Smart TV 43 inci 4K', cost: 2_250_000, rentBonus: 150_000, moodBonus: 2, aptOnly: false },
      { level: 4, label: 'OLED 55 inci Apt', cost: 5_000_000, rentBonus: 250_000, moodBonus: 1, aptOnly: true },
      { level: 5, label: 'Home Cinema 65 inci Apt', cost: 9_000_000, rentBonus: 400_000, moodBonus: 2, aptOnly: true },
    ],
  },
  {
    id: 'fridge',
    name: 'Kulkas',
    icon: '🧊',
    points: 1,
    powerBill: 25_000,
    instant: true,
    levels: [
      { level: 1, label: 'Kulkas Mini Bar', cost: 850_000, rentBonus: 150_000, moodBonus: 1, aptOnly: false },
      { level: 2, label: 'Kulkas 1 Pintu', cost: 1_250_000, rentBonus: 100_000, moodBonus: 1, aptOnly: false },
      { level: 3, label: 'Kulkas 2 Pintu Inverter', cost: 2_100_000, rentBonus: 150_000, moodBonus: 1, aptOnly: false },
      { level: 4, label: 'Side-by-Side Apt', cost: 5_000_000, rentBonus: 250_000, moodBonus: 1, aptOnly: true },
      { level: 5, label: 'Smart Pantry Fridge Apt', cost: 9_500_000, rentBonus: 450_000, moodBonus: 2, aptOnly: true },
    ],
  },
];

export const ROOM_FACILITY_MAP = Object.fromEntries(ROOM_FACILITIES.map((f) => [f.id, f]));

export const ROOM_TIERS = [
  { id: 'standar', name: 'Standar', minPoints: 0, referenceRent: 1_200_000, rank: 0, color: '#6b7280' },
  { id: 'nyaman', name: 'Nyaman', minPoints: 3, referenceRent: 2_250_000, rank: 1, color: '#2a6b4e' },
  { id: 'premium', name: 'Premium', minPoints: 6, referenceRent: 3_000_000, rank: 2, color: '#d97706' },
];

export const SHARED_FACILITIES = [
  {
    id: 'wifi',
    name: 'Wi-Fi Bersama',
    icon: '📶',
    usesTukang: false,
    desc: 'Wajib untuk pekerja WFH, mahasiswa, dan streamer (upgrade instan).',
    levels: [
      { level: 1, label: 'Wi-Fi 30 Mbps', cost: 1_000_000, upkeep: 250_000, moodBonus: 3, repBonus: 1, applicantBonus: 1 },
      { level: 2, label: 'Wi-Fi 50 Mbps', cost: 2_200_000, upkeep: 350_000, moodBonus: 5, repBonus: 2, applicantBonus: 1 },
      { level: 3, label: 'Fiber 100 Mbps', cost: 4_500_000, upkeep: 500_000, moodBonus: 7, repBonus: 4, applicantBonus: 2 },
      { level: 4, label: 'Mesh 300 Mbps', cost: 9_000_000, upkeep: 700_000, moodBonus: 9, repBonus: 6, applicantBonus: 2 },
      { level: 5, label: 'Dedicated 1 Gbps', cost: 18_000_000, upkeep: 1_000_000, moodBonus: 12, repBonus: 8, applicantBonus: 3 },
    ],
  },
  {
    id: 'kitchen',
    name: 'Dapur Bersama',
    icon: '🍳',
    usesTukang: false,
    desc: 'Kompor, kulkas umum, dan area masak bersih (upgrade instan).',
    levels: [
      { level: 1, label: 'Kompor Gas 2 Tungku', cost: 1_500_000, upkeep: 120_000, moodBonus: 2, repBonus: 1 },
      { level: 2, label: 'Dapur Keramik + Kulkas', cost: 3_200_000, upkeep: 200_000, moodBonus: 4, repBonus: 2 },
      { level: 3, label: 'Kitchen Set + Exhaust', cost: 6_500_000, upkeep: 320_000, moodBonus: 6, repBonus: 4 },
      { level: 4, label: 'Pantry Modern + Microwave', cost: 12_500_000, upkeep: 480_000, moodBonus: 8, repBonus: 6 },
      { level: 5, label: 'Chef Pantry + Espresso Bar', cost: 24_000_000, upkeep: 700_000, moodBonus: 11, repBonus: 8 },
    ],
  },
  {
    id: 'washer',
    name: 'Mesin Cuci Bersama',
    icon: '🧺',
    usesTukang: false,
    desc: 'Area cuci jemur praktis untuk semua anak kos (upgrade instan).',
    levels: [
      { level: 1, label: 'Mesin Cuci 2 Tabung', cost: 1_200_000, upkeep: 100_000, moodBonus: 2, cleanlinessBonus: 3 },
      { level: 2, label: 'Top Load Otomatis', cost: 2_800_000, upkeep: 180_000, moodBonus: 4, cleanlinessBonus: 5 },
      { level: 3, label: 'Front Load + Area Jemur', cost: 5_800_000, upkeep: 280_000, moodBonus: 6, cleanlinessBonus: 8 },
      { level: 4, label: 'Washer + Heat Dryer', cost: 11_000_000, upkeep: 420_000, moodBonus: 8, cleanlinessBonus: 11 },
      { level: 5, label: 'Smart Laundry Room 24J', cost: 21_000_000, upkeep: 600_000, moodBonus: 10, cleanlinessBonus: 15 },
    ],
  },
  {
    id: 'lounge',
    name: 'Ruang Santai',
    icon: '🛋️',
    usesTukang: false,
    desc: 'Ruang tamu, co-working, dan tempat nongkrong komunitas kos (upgrade instan).',
    levels: [
      { level: 1, label: 'Sofa & Meja Tamu', cost: 1_800_000, upkeep: 100_000, moodBonus: 3, repBonus: 1 },
      { level: 2, label: 'Ruang TV & Boardgame', cost: 4_000_000, upkeep: 180_000, moodBonus: 5, repBonus: 3 },
      { level: 3, label: 'Co-Working Lounge', cost: 8_500_000, upkeep: 300_000, moodBonus: 7, repBonus: 5 },
      { level: 4, label: 'Clubhouse & Mini Cinema', cost: 16_500_000, upkeep: 460_000, moodBonus: 10, repBonus: 7 },
      { level: 5, label: 'Executive Sky Lounge', cost: 32_000_000, upkeep: 700_000, moodBonus: 13, repBonus: 10 },
    ],
  },
  {
    id: 'coveredParking',
    name: 'Parkiran Beratap',
    icon: '🛵',
    usesTukang: false,
    desc: 'Parkir motor dan mobil beratap agar kendaraan aman dari hujan dan maling (upgrade instan).',
    levels: [
      { level: 1, label: 'Paving Parkir Motor', cost: 2_000_000, upkeep: 80_000, moodBonus: 2, securityBonus: 6, repBonus: 1 },
      { level: 2, label: 'Kanopi Spandek Luas', cost: 4_500_000, upkeep: 150_000, moodBonus: 4, securityBonus: 12, repBonus: 3 },
      { level: 3, label: 'Parkir Mobil + Portal', cost: 9_500_000, upkeep: 260_000, moodBonus: 6, securityBonus: 18, repBonus: 5 },
      { level: 4, label: 'Garasi Tertutup RFID', cost: 18_000_000, upkeep: 400_000, moodBonus: 8, securityBonus: 24, repBonus: 7 },
      { level: 5, label: 'Basement + Charger EV', cost: 35_000_000, upkeep: 620_000, moodBonus: 10, securityBonus: 30, repBonus: 10 },
    ],
  },
  {
    id: 'cctv',
    name: 'CCTV Keamanan',
    icon: '📹',
    usesTukang: false,
    desc: 'Pantau parkiran dan koridor 24 jam, tekan risiko kemalingan (upgrade instan).',
    levels: [
      { level: 1, label: '4 Titik CCTV HD', cost: 1_500_000, upkeep: 80_000, securityBonus: 12, repBonus: 1 },
      { level: 2, label: '8 Titik Night Vision', cost: 3_400_000, upkeep: 140_000, securityBonus: 22, repBonus: 2 },
      { level: 3, label: '16 Titik Full Koridor', cost: 7_000_000, upkeep: 220_000, securityBonus: 32, repBonus: 4 },
      { level: 4, label: 'CCTV Cloud + Alarm', cost: 14_000_000, upkeep: 340_000, securityBonus: 42, repBonus: 6 },
      { level: 5, label: 'Smart AI Security 24/7', cost: 26_000_000, upkeep: 500_000, securityBonus: 55, repBonus: 8 },
    ],
  },
  {
    id: 'gym',
    name: 'Ruang Gym',
    icon: '🏋️',
    usesTukang: false,
    desc: 'Fasilitas olahraga sehat untuk penghuni kos (upgrade instan).',
    levels: [
      { level: 1, label: 'Pojok Dumbbell & Matras', cost: 2_500_000, upkeep: 120_000, moodBonus: 2, repBonus: 2 },
      { level: 2, label: 'Treadmill & Sepeda Statis', cost: 5_500_000, upkeep: 220_000, moodBonus: 4, repBonus: 4 },
      { level: 3, label: 'Mini Fitness Studio', cost: 11_000_000, upkeep: 360_000, moodBonus: 6, repBonus: 6 },
      { level: 4, label: 'Gym Ber-AC + Sauna Mini', cost: 22_000_000, upkeep: 550_000, moodBonus: 9, repBonus: 8 },
      { level: 5, label: 'Commercial Wellness Club', cost: 42_000_000, upkeep: 850_000, moodBonus: 12, repBonus: 11 },
    ],
  },
  {
    id: 'mushola',
    name: 'Mushola',
    icon: '🕌',
    usesTukang: false,
    desc: 'Tempat ibadah tenang dan bersih yang meningkatkan kenyamanan dan reputasi (upgrade instan).',
    levels: [
      { level: 1, label: 'Mushola Mini & Sajadah', cost: 1_400_000, upkeep: 60_000, moodBonus: 3, repBonus: 2 },
      { level: 2, label: 'Tempat Wudhu Keramik', cost: 3_000_000, upkeep: 100_000, moodBonus: 5, repBonus: 4 },
      { level: 3, label: 'Mushola Ber-AC & Karpet', cost: 6_200_000, upkeep: 180_000, moodBonus: 7, repBonus: 6 },
      { level: 4, label: 'Mushola Taman Asri', cost: 12_000_000, upkeep: 260_000, moodBonus: 9, repBonus: 8 },
      { level: 5, label: 'Masjid Mini Kayu Jati', cost: 22_000_000, upkeep: 380_000, moodBonus: 12, repBonus: 10 },
    ],
  },
  {
    id: 'rooftop',
    name: 'Rooftop Taman',
    icon: '🌿',
    usesTukang: false,
    desc: 'Taman atap santai dengan pemandangan sore hari (upgrade instan).',
    levels: [
      { level: 1, label: 'Teras Kursi & Pot Hijau', cost: 3_000_000, upkeep: 120_000, moodBonus: 3, repBonus: 2 },
      { level: 2, label: 'Rooftop Gazebo & Lampu', cost: 6_500_000, upkeep: 220_000, moodBonus: 5, repBonus: 4 },
      { level: 3, label: 'Area BBQ & Taman Rumput', cost: 13_500_000, upkeep: 360_000, moodBonus: 8, repBonus: 7 },
      { level: 4, label: 'Sky Garden & Mini Cafe', cost: 26_000_000, upkeep: 550_000, moodBonus: 11, repBonus: 10 },
      { level: 5, label: 'Botanical Rooftop Deck', cost: 48_000_000, upkeep: 800_000, moodBonus: 14, repBonus: 13 },
    ],
  },
  {
    id: 'lift',
    name: 'Lift Gedung',
    icon: '🛗',
    usesTukang: true,
    requiresFloors: 2,
    desc: 'Lift penumpang untuk gedung >= 2 lantai. Butuh Tukang 60 menit (+3 mood, +5% sewa semua kamar).',
    levels: [
      {
        level: 1,
        label: 'Lift Penumpang Otomatis',
        cost: 30_000_000,
        upkeep: 500_000,
        moodBonus: 3,
        rentBonusPct: 0.05,
        buildMinutes: 60,
      },
    ],
  },
];

export const SHARED_FACILITY_MAP = Object.fromEntries(SHARED_FACILITIES.map((f) => [f.id, f]));

export const MEGA_FACILITIES = [
  {
    id: 'sky_pool',
    name: 'Sky Pool & Rooftop Bar',
    icon: '🏊',
    minLevel: 18,
    requiresMainAndBranchApt: true,
    cost: 700_000_000,
    buildMinutes: 360,
    xpReward: 600,
    monthlyIncome: 0,
    rentBonusPct: 0.05,
    toggleable: true,
    repBonus: 14,
    moodBonus: 12,
    desc: 'Kolam renang di atap gedung untuk Kos Utama & Kos Kedua (+5% sewa toggleable, butuh Kos 1 & 2 Apartemen).',
  },
  {
    id: 'bioskop_foodcourt',
    name: 'Bioskop & Foodcourt',
    icon: '🎬',
    minLevel: 25,
    requiresMainAndBranchApt: false,
    cost: 1_200_000_000,
    buildMinutes: 360,
    xpReward: 800,
    dailyRevenueBase: 1_350_000,
    dailyRevenueVariance: 0.35,
    dailyOpex: 470_000,
    monthlyIncome: (1_350_000 - 470_000) * 30,
    repBonus: 18,
    moodBonus: 15,
    desc: 'Pusat hiburan komersial berpendapatan harian Rp 1,35jt (+-35%) dengan opex Rp 470rb/hari.',
  },
];

export const STAFF_TEAMS = {
  cleaner: {
    id: 'cleaner',
    name: 'Tim Cleaning Service',
    icon: '🧹',
    maxCount: 15,
    desc: 'Membersihkan kos rutin, menjaga kebersihan, dan menekan kerusakan kondisi kamar 30%.',
    levels: [
      { level: 1, label: 'Biasa', capacity: 25, salary: 700_000, trainCostPerPerson: 0, moodBonus: 3 },
      { level: 2, label: 'Terlatih', capacity: 35, salary: 1_000_000, trainCostPerPerson: 1_500_000, moodBonus: 5 },
      { level: 3, label: 'Profesional', capacity: 50, salary: 1_400_000, trainCostPerPerson: 4_000_000, moodBonus: 8 },
    ],
  },
  guard: {
    id: 'guard',
    name: 'Tim Security / Satpam',
    icon: '👮',
    maxCount: 15,
    desc: 'Menjaga keamanan kawasan 24 jam, mencegah kemalingan, dan meredam konflik penghuni.',
    levels: [
      { level: 1, label: 'Biasa', capacity: 25, salary: 1_000_000, trainCostPerPerson: 0, securityPerPerson: 22 },
      { level: 2, label: 'Terlatih', capacity: 35, salary: 1_400_000, trainCostPerPerson: 2_000_000, securityPerPerson: 32 },
      { level: 3, label: 'Profesional', capacity: 50, salary: 2_000_000, trainCostPerPerson: 5_000_000, securityPerPerson: 45 },
    ],
  },
};

export const WARUNG_KEEPER_SALARIES = [2_000_000, 2_500_000, 3_500_000, 5_000_000, 7_000_000];
export const WARUNG_KEEPER_SALARY = WARUNG_KEEPER_SALARIES[0];
export const WARUNG_KEEPER_HIRE_COST = 0;

export const STAFF_ROLES = [
  {
    id: 'cleaner',
    name: 'Tim Cleaning Service',
    icon: '🧹',
    isTeam: true,
    minLevel: 1,
    hireCost: 0,
    salary: 700_000,
    desc: 'Atur jumlah tim (0-15) dan latih level Biasa / Terlatih / Profesional. Tekan kerusakan bulanan x0.7.',
    effects: {
      cleanHour: 7,
      moodBonus: 4,
      cleanDecayMult: 0.5,
      conditionDecayMult: 0.7,
    },
  },
  {
    id: 'guard',
    name: 'Tim Security / Satpam',
    icon: '👮',
    isTeam: true,
    minLevel: 1,
    hireCost: 0,
    salary: 1_000_000,
    desc: 'Atur jumlah tim (0-15) dan latih level Biasa / Terlatih / Profesional untuk keamanan maksimal.',
    effects: {
      securityBonus: 50,
      conflictDampen: 0.5,
    },
  },
  {
    id: 'keeper',
    name: 'Penjaga Kos (Mandor)',
    icon: '👷',
    isTeam: false,
    minLevel: 1,
    vipBypass: true,
    hireCost: 0,
    salary: 2_500_000,
    salaryPerApartment: 1_000_000,
    desc: 'Auto-pungut sewa & usaha kavling + auto-rawat kamar di bawah batas kondisi (50/70/90%, jaga buffer kas Rp 2jt).',
    effects: {
      autoCollectDrops: true,
      autoRepairThreshold: 70,
      cashBuffer: 2_000_000,
    },
  },
  {
    id: 'shopkeeper',
    name: 'Penjaga Toko',
    icon: '🧑‍🍳',
    isTeam: false,
    minLevel: 1,
    hireCost: 0,
    salary: 2_000_000,
    desc: 'Auto-restok barang Warung Kopdes tiap pagi. Gaji menyesuaikan tier warung (Rp 2jt sampai Rp 7jt/bln).',
    effects: {
      autoRestockMorning: true,
    },
  },
];

export const STAFF_MAP = {
  ...Object.fromEntries(STAFF_ROLES.map((s) => [s.id, s])),
  // Alias backward compatibility
  mandor: STAFF_ROLES.find((s) => s.id === 'keeper'),
};

export const JOBS = [
  {
    id: 'student',
    name: 'Mahasiswa',
    icon: '🎓',
    budgetMin: 1_350_000,
    budgetMax: 2_200_000,
    preferredTier: 0,
    needs: ['wifi', 'desk'],
    needPenalty: 6,
    risk: 0.08,
    weight: 16,
    forcedTraits: [],
    rgbWindow: false,
    specialRole: 'academic',
  },
  {
    id: 'officeWorker',
    name: 'Karyawan Kantor',
    icon: '💼',
    budgetMin: 1_900_000,
    budgetMax: 3_500_000,
    preferredTier: 1,
    needs: ['ac', 'coveredParking'],
    needPenalty: 7,
    risk: 0.04,
    weight: 15,
    forcedTraits: [],
    rgbWindow: false,
    specialRole: 'corporate',
  },
  {
    id: 'remoteWorker',
    name: 'Pekerja WFH',
    icon: '💻',
    budgetMin: 2_300_000,
    budgetMax: 4_500_000,
    preferredTier: 2,
    needs: ['wifi', 'desk', 'ac'],
    needPenalty: 9,
    risk: 0.04,
    weight: 11,
    forcedTraits: [],
    rgbWindow: false,
    specialRole: 'startup',
  },
  {
    id: 'nightShift',
    name: 'Pekerja Shift Malam',
    icon: '🌙',
    budgetMin: 1_500_000,
    budgetMax: 2_600_000,
    preferredTier: 0,
    needs: ['ac', 'cctv'],
    needPenalty: 6,
    risk: 0.06,
    weight: 8,
    forcedTraits: ['nightOwl'],
    rgbWindow: false,
    specialRole: 'shift',
  },
  {
    id: 'onlineSeller',
    name: 'Pedagang Online',
    icon: '📦',
    budgetMin: 1_750_000,
    budgetMax: 3_400_000,
    preferredTier: 1,
    needs: ['wifi', 'coveredParking'],
    needPenalty: 7,
    risk: 0.07,
    weight: 9,
    forcedTraits: [],
    rgbWindow: false,
    specialRole: 'startup',
  },
  {
    id: 'freelancer',
    name: 'Freelancer Kreatif',
    icon: '🎨',
    budgetMin: 1_950_000,
    budgetMax: 3_900_000,
    preferredTier: 1,
    needs: ['wifi', 'desk'],
    needPenalty: 8,
    risk: 0.09,
    weight: 10,
    forcedTraits: [],
    rgbWindow: false,
    specialRole: 'creative',
  },
  {
    id: 'couple',
    name: 'Pasutri Muda',
    icon: '💑',
    budgetMin: 2_600_000,
    budgetMax: 5_000_000,
    preferredTier: 2,
    needs: ['ensuite', 'ac', 'goodBed'],
    needPenalty: 10,
    risk: 0.03,
    weight: 7,
    forcedTraits: [],
    rgbWindow: false,
    specialRole: 'harmony',
  },
  {
    id: 'civilServant',
    name: 'PNS Muda',
    icon: '🏛️',
    budgetMin: 2_100_000,
    budgetMax: 4_000_000,
    preferredTier: 1,
    needs: ['coveredParking', 'ensuite'],
    needPenalty: 6,
    risk: 0.02,
    weight: 8,
    forcedTraits: ['onTime'],
    rgbWindow: false,
    specialRole: 'harmony',
  },
  {
    id: 'contentCreator',
    name: 'Streamer / TikToker',
    icon: '🎥',
    budgetMin: 2_400_000,
    budgetMax: 5_400_000,
    preferredTier: 2,
    needs: ['wifi', 'ac', 'desk'],
    needPenalty: 10,
    risk: 0.11,
    weight: 6,
    forcedTraits: ['noisy'],
    rgbWindow: true,
    specialRole: 'creative',
  },
  {
    id: 'medicalIntern',
    name: 'Koas / Perawat',
    icon: '🩺',
    budgetMin: 1_900_000,
    budgetMax: 3_600_000,
    preferredTier: 1,
    needs: ['washer', 'goodBed'],
    needPenalty: 7,
    risk: 0.03,
    weight: 7,
    forcedTraits: [],
    rgbWindow: false,
    specialRole: 'academic',
  },
  {
    id: 'chefCook',
    name: 'Koki Restoran',
    icon: '👨‍🍳',
    budgetMin: 1_800_000,
    budgetMax: 3_500_000,
    preferredTier: 1,
    needs: ['kitchen', 'fridge'],
    needPenalty: 8,
    risk: 0.05,
    weight: 7,
    forcedTraits: [],
    rgbWindow: false,
    specialRole: 'culinary',
  },
  {
    id: 'driverOjol',
    name: 'Driver Ojol',
    icon: '🛵',
    budgetMin: 1_400_000,
    budgetMax: 2_100_000,
    preferredTier: 0,
    needs: ['coveredParking'],
    needPenalty: 8,
    risk: 0.08,
    weight: 10,
    forcedTraits: [],
    rgbWindow: false,
    specialRole: 'street',
  },
  {
    id: 'technician',
    name: 'Teknisi / Montir',
    icon: '🔧',
    budgetMin: 1_500_000,
    budgetMax: 2_700_000,
    preferredTier: 0,
    needs: ['coveredParking', 'kitchen'],
    needPenalty: 5,
    risk: 0.06,
    weight: 8,
    forcedTraits: [],
    rgbWindow: false,
    specialRole: 'handy',
  },
  {
    id: 'barista',
    name: 'Barista',
    icon: '☕',
    budgetMin: 1_500_000,
    budgetMax: 2_750_000,
    preferredTier: 1,
    needs: ['kitchen', 'wifi'],
    needPenalty: 6,
    risk: 0.06,
    weight: 8,
    forcedTraits: [],
    rgbWindow: false,
    specialRole: 'culinary',
  },
  {
    id: 'athlete',
    name: 'Atlet Muda',
    icon: '🏃',
    budgetMin: 1_950_000,
    budgetMax: 3_700_000,
    preferredTier: 1,
    needs: ['gym', 'washer'],
    needPenalty: 7,
    risk: 0.04,
    weight: 5,
    forcedTraits: ['neat'],
    rgbWindow: false,
    specialRole: 'harmony',
  },
  {
    id: 'musician',
    name: 'Musisi Indie',
    icon: '🎸',
    budgetMin: 1_600_000,
    budgetMax: 3_200_000,
    preferredTier: 1,
    needs: ['wifi', 'lounge'],
    needPenalty: 7,
    risk: 0.12,
    weight: 5,
    forcedTraits: ['noisy'],
    rgbWindow: false,
    specialRole: 'creative',
  },
];

export const JOB_MAP = Object.fromEntries(JOBS.map((j) => [j.id, j]));

export const TRAITS = [
  { id: 'neat', name: 'Rapi', icon: '✨', polarity: 'positive', desc: 'Kamar lebih awet bersih dan jarang berantakan.', cleanMod: -0.35, moodMod: 2 },
  { id: 'onTime', name: 'Tepat Waktu', icon: '⏰', polarity: 'positive', desc: 'Selalu bayar sewa tepat tanggal tanpa drama.', lateProbMod: -0.9, moodMod: 2 },
  { id: 'friendly', name: 'Ramah', icon: '😊', polarity: 'positive', desc: 'Menebar aura positif ke penghuni satu lantai.', floorMoodBonus: 3, moodMod: 3 },
  { id: 'handy', name: 'Jago Perbaiki', icon: '🛠️', polarity: 'positive', desc: 'Bantu jaga kondisi kamar agar tidak cepat rusak.', conditionDecayMod: -0.4, moodMod: 1 },
  { id: 'homebody', name: 'Betah di Kamar', icon: '🏡', polarity: 'positive', desc: 'Jarang pindah walau harga sewa sedikit naik.', retentionBonus: 0.25, moodMod: 2 },
  { id: 'minimalist', name: 'Minimalis', icon: '🪴', polarity: 'positive', desc: 'Tidak rewel soal fasilitas mewah.', needPenaltyMult: 0.6, moodMod: 2 },
  { id: 'petLover', name: 'Pecinta Hewan', icon: '🐱', polarity: 'positive', desc: 'Mood melonjak jika ada hewan peliharaan di halaman.', petMoodBonus: 8, moodMod: 1 },
  { id: 'foodie', name: 'Suka Jajan', icon: '🍜', polarity: 'positive', desc: 'Sering jajan di Warung Kopdes, omzet warung naik.', warungSpendBonus: 0.15, moodMod: 1 },
  { id: 'gamer', name: 'Gamer', icon: '🎮', polarity: 'neutral', desc: 'Jendela kamar menyala RGB neon saat malam hari.', rgbWindow: true, moodMod: 0 },
  { id: 'earlyBird', name: 'Bangun Pagi', icon: '🌅', polarity: 'neutral', desc: 'Tidur cepat, mudah terganggu suara berisik malam.', moodMod: 1 },
  { id: 'noisy', name: 'Berisik', icon: '📢', polarity: 'negative', desc: 'Suka begadang berisik, bentrok dengan yang bangun pagi.', floorMoodPenalty: -3, moodMod: 0 },
  { id: 'messy', name: 'Jorok', icon: '🗑️', polarity: 'negative', desc: 'Bikin kos lebih cepat kotor dan bentrok dengan si rapi.', cleanMod: 0.65, moodMod: -1 },
  { id: 'latePayer', name: 'Suka Telat Bayar', icon: '💸', polarity: 'negative', desc: 'Berisiko menunggak sewa di akhir bulan.', lateProbMod: 0.28, moodMod: 0 },
  { id: 'nightOwl', name: 'Kalong', icon: '🦉', polarity: 'negative', desc: 'Aktif tengah malam, bentrok dengan penghuni bangun pagi.', moodMod: 0 },
  { id: 'complainer', name: 'Cerewet', icon: '😤', polarity: 'negative', desc: 'Cepat mengeluh jika kondisi kamar atau harga kurang pas.', moodMod: -5, needPenaltyMult: 1.3 },
];

export const TRAIT_MAP = Object.fromEntries(TRAITS.map((t) => [t.id, t]));

export const TRAIT_CONFLICTS = [
  ['noisy', 'earlyBird'],
  ['messy', 'neat'],
  ['nightOwl', 'earlyBird'],
];

export const FLOOR_SYNERGIES = [
  {
    id: 'startup',
    name: 'Lantai Startup',
    icon: '🚀',
    desc: 'Minimal 3 penghuni Pekerja WFH / Pedagang Online / Freelancer di satu lantai.',
    matchJobs: ['remoteWorker', 'onlineSeller', 'freelancer'],
    minCount: 3,
    rentBonusPct: 0.08,
    moodBonus: 6,
  },
  {
    id: 'kuliner',
    name: 'Lantai Kuliner',
    icon: '🍜',
    desc: 'Minimal 2 penghuni Koki / Barista atau pecinta jajan di satu lantai.',
    matchJobs: ['chefCook', 'barista'],
    matchTraits: ['foodie'],
    minCount: 2,
    rentBonusPct: 0.05,
    warungBonusPct: 0.15,
    moodBonus: 5,
  },
  {
    id: 'akademik',
    name: 'Lantai Akademik',
    icon: '📚',
    desc: 'Minimal 3 penghuni Mahasiswa / Koas di satu lantai.',
    matchJobs: ['student', 'medicalIntern'],
    minCount: 3,
    rentBonusPct: 0.06,
    repBonus: 2,
    moodBonus: 5,
  },
  {
    id: 'kreatif',
    name: 'Lantai Kreatif',
    icon: '🎬',
    desc: 'Minimal 2 penghuni Streamer / Musisi / Freelancer di satu lantai.',
    matchJobs: ['contentCreator', 'musician', 'freelancer'],
    minCount: 2,
    rentBonusPct: 0.1,
    moodBonus: 4,
  },
  {
    id: 'harmoni',
    name: 'Lantai Harmoni',
    icon: '🕊️',
    desc: 'Minimal 3 penghuni ramah/rapi/tepat waktu tanpa sifat negatif di satu lantai.',
    matchTraits: ['friendly', 'neat', 'onTime'],
    forbidNegative: true,
    minCount: 3,
    rentBonusPct: 0.07,
    moodBonus: 8,
    repBonus: 3,
  },
];

export const AD_CAMPAIGNS = [
  {
    id: 'brosur',
    name: 'Brosur',
    fullTitle: 'Brosur di warung & kampus',
    icon: '📄',
    cost: 100_000,
    durationDays: 15,
    durationHours: 15 * 24,
    permanent: false,
    applicantsAdded: 2,
    qualityBoost: 0.08,
    paceLabel: '±3 calon dalam 15 hari',
    rateLabel: '+0,2 calon/hari · 15 hari',
    audienceNote: 'Kebanyakan mahasiswa & fresh graduate, budget pas-pasan',
    desc: 'Sebar brosur di sekitar gang kampus selama 15 hari game.',
  },
  {
    id: 'spanduk',
    name: 'Spanduk',
    fullTitle: 'Spanduk "Terima Kos" di pagar',
    icon: '🪧',
    cost: 500_000,
    durationDays: null,
    durationHours: Infinity,
    permanent: true,
    applicantsAdded: 3,
    qualityBoost: 0.16,
    paceLabel: '±1 calon tiap 19 hari, selamanya',
    rateLabel: '+0,1 calon/hari · permanen',
    audienceNote: 'Warga sekitar yang lewat, campuran',
    desc: 'Pasang spanduk permanen di depan jalan utama agar pelamar selalu berdatangan.',
  },
  {
    id: 'aplikasi',
    name: 'Aplikasi',
    fullTitle: 'Iklan di aplikasi cari kos',
    icon: '📱',
    cost: 300_000,
    durationDays: 20,
    durationHours: 20 * 24,
    permanent: false,
    applicantsAdded: 4,
    qualityBoost: 0.25,
    paceLabel: '±7 calon dalam 20 hari',
    rateLabel: '+0,4 calon/hari · 20 hari',
    audienceNote: 'Campuran, lebih banyak pekerja kantoran & WFH',
    desc: 'Listing unggulan di aplikasi pencari kos selama 20 hari game.',
  },
  {
    id: 'medsos',
    name: 'Medsos',
    fullTitle: 'Iklan di media sosial',
    icon: '📣',
    cost: 900_000,
    durationDays: 10,
    durationHours: 10 * 24,
    permanent: false,
    applicantsAdded: 6,
    qualityBoost: 0.45,
    paceLabel: '±7 calon dalam 10 hari',
    rateLabel: '+0,8 calon/hari · 10 hari',
    audienceNote: 'Budget lebih tinggi, banyak Anak Sosmed',
    desc: 'Promosi viral di media sosial selama 10 hari game untuk menarik pelamar budget besar.',
  },
];

export const ROOM_FACILITY_HINTS = {
  goodBed: 'Muncul di kamar: kasur di dinding belakang',
  wardrobe: 'Muncul di kamar: lemari di sudut belakang kiri',
  desk: 'Muncul di kamar: meja kerja & kursi di sisi kanan',
  ac: 'Muncul di kamar: unit AC di atas jendela belakang',
  ensuite: 'Muncul di kamar: ruang kamar mandi dalam di pojok kanan',
  tv: 'Muncul di kamar: layar TV menghadap kasur',
  fridge: 'Muncul di kamar: kulkas di sebelah lemari',
};

export const SHARED_FACILITY_CAMERA_HINTS = {
  wifi: { place: 'antena di atap gedung', cameraTarget: 'atap' },
  kitchen: { place: 'pendopo dapur di halaman kanan', cameraTarget: 'overview' },
  washer: { place: 'pojok cuci di ruang bersama', cameraTarget: 'overview' },
  lounge: { place: 'ruang tamu di ruang bersama', cameraTarget: 'overview' },
  coveredParking: { place: 'lahan parkir depan kos utama', cameraTarget: 'overview' },
  cctv: { place: 'tiang & koridor gedung kos', cameraTarget: 'overview' },
  gym: { place: 'pojok gym di ruang bersama', cameraTarget: 'overview' },
  mushola: { place: 'mushola di ruang bersama', cameraTarget: 'overview' },
  rooftop: { place: 'taman santai di atap gedung', cameraTarget: 'atap' },
  lift: { place: 'shaft lift di tengah gedung utama', cameraTarget: 'overview' },
};

export const KEEPER_COLLECT_MODES = [
  { id: 'auto', label: 'Otomatis', desc: 'Langsung pungut setiap 6 jam game' },
  { id: 'daily', label: '1x sehari (tiap pagi)', desc: 'Pungut serentak jam 06.00 pagi' },
  { id: 'manual', label: 'Tidak (ambil sendiri)', desc: 'Hanya bantu rawat kamar, uang ambil manual' },
];

export const CHANGELOG_ITEMS = [
  {
    id: 'cl_keeper_mode',
    icon: '🧾',
    featured: true,
    title: 'Penjaga kos bisa diatur',
    desc: 'Pilih cara menagih uang kos: Otomatis, 1x sehari (tiap pagi), atau Tidak (ambil sendiri). Atur di Fasilitas -> Pegawai -> Penjaga kos.',
  },
  {
    id: 'cl_rent_adjust',
    icon: '📈',
    title: 'Penyesuaian sewa tiap bulan',
    desc: 'Tiap tutup buku, beberapa penghuni lama yang betah setuju naik sewa, lengkap dengan komentar mereka. Makin betah, makin besar naiknya.',
  },
  {
    id: 'cl_tenant_voice',
    icon: '💬',
    title: 'Dengar kata penghuni',
    desc: 'Ada yang habis naik gaji, ada yang dompetnya menangis. Lihat status, kepuasan, dan komentar mereka di Pesan dan Keuangan.',
  },
  {
    id: 'cl_move_room',
    icon: '🔁',
    title: 'Pindah penghuni lebih gampang',
    desc: 'Kamar dikelompokkan per gedung dengan nomor urut. Ketuk Kos A / B / C untuk langsung memindahkan atau menukar penghuni.',
  },
];

export const KOS_JOGJA_TEASER = {
  title: 'Kos Jogja',
  badge: 'Cabang baru',
  statusLabel: 'Segera hadir',
  releaseLabel: 'Hadir 26 November, 22.00 WIB',
  releaseIso: '2026-11-26T22:00:00+07:00',
  subtitle: 'Kos tua warisan di gang kampus menunggu kamu.',
  features: [
    { icon: '🏙️', title: 'Kota baru', desc: 'Gang kampus, Jl. Kaliurang, sampai lereng Merapi.' },
    { icon: '🌱', title: 'Hidup baru', desc: 'Mulai lagi dari nol bareng Mbak Sekar.' },
    { icon: '🎉', title: 'Kejadian baru', desc: 'Musim hujan & kemarau, wisuda, KKN.' },
    { icon: '🎮', title: 'Keseruan baru', desc: 'Usaha khas Jogja, hotel, villa, kerja sampingan.' },
  ],
};

export const WARUNG_OPEN_COST = 5_000_000;

export const WARUNG_TIERS = [
  { level: 1, id: 'warung', name: 'Warung Kopdes', icon: '🏪', minLevel: 1, cost: 5_000_000, upgradeCost: 0, stockCap: 240, demandMult: 1.0, unlockedCategories: 1, keeperSalary: 2_000_000 },
  { level: 2, id: 'toko', name: 'Toko Kopdes', icon: '🏬', minLevel: 5, cost: 20_000_000, upgradeCost: 20_000_000, stockCap: 400, demandMult: 1.65, unlockedCategories: 2, keeperSalary: 2_500_000 },
  { level: 3, id: 'mini', name: 'Mini Kopdes', icon: '🛒', minLevel: 10, cost: 60_000_000, upgradeCost: 60_000_000, stockCap: 600, demandMult: 2.6, unlockedCategories: 3, keeperSalary: 3_500_000 },
  { level: 4, id: 'super', name: 'Super Kopdes', icon: '🏢', minLevel: 18, cost: 150_000_000, upgradeCost: 150_000_000, stockCap: 900, demandMult: 4.2, unlockedCategories: 3, keeperSalary: 5_000_000 },
  { level: 5, id: 'hyper', name: 'Hyper Kopdes', icon: '🏛️', minLevel: 28, cost: 400_000_000, upgradeCost: 400_000_000, stockCap: 1400, demandMult: 6.8, unlockedCategories: 3, keeperSalary: 7_000_000 },
];

export const WARUNG_PRODUCTS = [
  // Tier 1 (7 items, langsung terbuka saat buka Warung Kopdes di Level 1 + 1 pak gratis!)
  { id: 'indomie', name: 'Indomie', icon: '🍜', category: 1, categoryName: 'Sembako & Jajanan', packSize: 40, packUnit: 'dus', packCost: 112_000, buyPrice: 2_800, sellPrice: 4_500, baseDemand: 6.0 },
  { id: 'nutrisari', name: 'Nutrisari', icon: '🍊', category: 1, categoryName: 'Sembako & Jajanan', packSize: 40, packUnit: 'renteng', packCost: 40_000, buyPrice: 1_000, sellPrice: 2_000, baseDemand: 5.5 },
  { id: 'kopi', name: 'Kopi Sachet', icon: '☕', category: 1, categoryName: 'Sembako & Jajanan', packSize: 50, packUnit: 'renteng', packCost: 60_000, buyPrice: 1_200, sellPrice: 2_500, baseDemand: 6.5 },
  { id: 'telur', name: 'Telur', icon: '🥚', category: 1, categoryName: 'Sembako & Jajanan', packSize: 30, packUnit: 'tray', packCost: 60_000, buyPrice: 2_000, sellPrice: 3_500, baseDemand: 4.5 },
  { id: 'galon', name: 'Air Galon', icon: '💧', category: 1, categoryName: 'Sembako & Jajanan', packSize: 10, packUnit: 'galon', packCost: 50_000, buyPrice: 5_000, sellPrice: 10_000, baseDemand: 2.6 },
  { id: 'sabun', name: 'Sabun & Sampo', icon: '🧴', category: 1, categoryName: 'Sembako & Jajanan', packSize: 48, packUnit: 'renteng', packCost: 48_000, buyPrice: 1_000, sellPrice: 2_000, baseDemand: 5.0 },
  { id: 'snack', name: 'Snack & Biskuit', icon: '🍪', category: 1, categoryName: 'Sembako & Jajanan', packSize: 40, packUnit: 'bal', packCost: 60_000, buyPrice: 1_500, sellPrice: 3_000, baseDemand: 5.4 },
  // Tier 2 (4 items, terbuka di Toko Kopdes + 1 pak gratis!)
  { id: 'gas', name: 'Gas LPG 3kg', icon: '🔥', category: 2, categoryName: 'Kebutuhan Harian', packSize: 10, packUnit: 'tabung', packCost: 180_000, buyPrice: 18_000, sellPrice: 26_000, baseDemand: 2.5 },
  { id: 'minuman', name: 'Minuman Dingin', icon: '🥤', category: 2, categoryName: 'Kebutuhan Harian', packSize: 24, packUnit: 'krat', packCost: 96_000, buyPrice: 4_000, sellPrice: 7_000, baseDemand: 4.8 },
  { id: 'roti', name: 'Roti & Kue', icon: '🍞', category: 2, categoryName: 'Kebutuhan Harian', packSize: 20, packUnit: 'pak', packCost: 80_000, buyPrice: 4_000, sellPrice: 7_500, baseDemand: 4.2 },
  { id: 'pulsa', name: 'Pulsa & Token', icon: '⚡', category: 2, categoryName: 'Kebutuhan Harian', packSize: 20, packUnit: 'voucher', packCost: 200_000, buyPrice: 10_000, sellPrice: 13_500, baseDemand: 4.0 },
  // Tier 3 (4 items, terbuka di Mini Kopdes + 1 pak gratis!)
  { id: 'frozen', name: 'Frozen Food', icon: '🥟', category: 3, categoryName: 'Minimarket & Segar', packSize: 20, packUnit: 'pak', packCost: 240_000, buyPrice: 12_000, sellPrice: 20_000, baseDemand: 3.4 },
  { id: 'eskrim', name: 'Es Krim', icon: '🍦', category: 3, categoryName: 'Minimarket & Segar', packSize: 24, packUnit: 'box', packCost: 120_000, buyPrice: 5_000, sellPrice: 9_000, baseDemand: 4.4 },
  { id: 'obat', name: 'Obat & P3K', icon: '💊', category: 3, categoryName: 'Minimarket & Segar', packSize: 30, packUnit: 'strip', packCost: 150_000, buyPrice: 5_000, sellPrice: 9_500, baseDemand: 3.2 },
  { id: 'perawatan', name: 'Perawatan Diri', icon: '✨', category: 3, categoryName: 'Minimarket & Segar', packSize: 20, packUnit: 'pak', packCost: 220_000, buyPrice: 11_000, sellPrice: 19_000, baseDemand: 3.0 },
];

export const BANK_LOANS = [
  {
    id: 'kur',
    name: 'KUR',
    provider: 'Bank Nusantara',
    principal: 20_000_000,
    monthlyRate: 0.015,
    tenorMonths: 12,
    minReputation: 35,
    minLevel: 1,
    desc: 'Kredit Usaha Rakyat 20jt tenor 12 bulan, bunga flat 1,5%/bulan.',
  },
  {
    id: 'kecil',
    name: 'Kredit Kecil',
    provider: 'Bank Nusantara',
    principal: 10_000_000,
    monthlyRate: 0.015,
    tenorMonths: 12,
    minReputation: 30,
    minLevel: 1,
    desc: 'Pinjaman modal ringan 10jt tenor 12 bulan, bunga flat 1,5%/bulan.',
  },
  {
    id: 'sedang',
    name: 'Kredit Sedang',
    provider: 'Bank Mandiri Jaya',
    principal: 25_000_000,
    monthlyRate: 0.015,
    tenorMonths: 12,
    minReputation: 45,
    minLevel: 3,
    desc: 'Pembiayaan ekspansi 25jt tenor 12 bulan, bunga flat 1,5%/bulan.',
  },
  {
    id: 'besar',
    name: 'Kredit Besar',
    provider: 'Bank Sentral Bisnis',
    principal: 50_000_000,
    monthlyRate: 0.015,
    tenorMonths: 18,
    minReputation: 55,
    minLevel: 6,
    desc: 'Kredit properti 50jt tenor 18 bulan, bunga flat 1,5%/bulan. Lunas cepat diskon 50% sisa bunga!',
  },
];

export const PINJOL_MAX_TOTAL = 20_000_000;

export const PINJOL_LOANS = [
  {
    id: 'pinjol_kilat',
    name: 'Pinjol kilat',
    provider: 'Pinjol Kilat',
    principal: 1_000_000,
    monthlyRate: 0.2,
    tenorMonths: 3,
    repPenaltyOnTake: 3,
    repPenaltyOnArrears: 12,
    desc: 'Cair instan 1jt tenor 3 bulan, bunga mencekik 20%/bulan!',
  },
  {
    id: 'pinjol_santai',
    name: 'Pinjol santai',
    provider: 'Pinjol Santai',
    principal: 3_000_000,
    monthlyRate: 0.2,
    tenorMonths: 3,
    repPenaltyOnTake: 3,
    repPenaltyOnArrears: 12,
    desc: 'Cair 3jt tenor 3 bulan, bunga 20%/bulan. Hati-hati diteror DC kalau menunggak!',
  },
  {
    id: 'pinjol_sultan',
    name: 'Pinjol sultan',
    provider: 'Pinjol Sultan',
    principal: 5_000_000,
    monthlyRate: 0.2,
    tenorMonths: 3,
    repPenaltyOnTake: 4,
    repPenaltyOnArrears: 12,
    desc: 'Cair 5jt tenor 3 bulan, bunga 20%/bulan (total plafon pinjol maksimal Rp 20jt).',
  },
];

export const CASINO_BETS = [50_000, 200_000, 1_000_000, 5_000_000, 10_000_000];

export const INVESTMENTS = [
  {
    id: 'deposito',
    name: 'Deposito Bank',
    icon: '🏦',
    riskLabel: 'Sangat Aman',
    basePrice: 1_000_000,
    meanReturn: 0.005,
    stdev: 0.002,
    dividendRate: 0.005,
    fee: 0.001,
    minLevel: 1,
    desc: 'Bunga tetap 0,5%/bulan plus dividen rutin tiap tutup buku bulan.',
  },
  {
    id: 'emas',
    name: 'Emas Batangan',
    icon: '🪙',
    riskLabel: 'Stabil',
    basePrice: 1_450_000,
    meanReturn: 0.012,
    stdev: 0.035,
    dividendRate: 0,
    fee: 0.01,
    minLevel: 1,
    desc: 'Pelindung nilai jangka panjang, harga diperbarui setiap tutup buku bulan.',
  },
  {
    id: 'reksadana',
    name: 'Reksadana Campuran',
    icon: '📊',
    riskLabel: 'Menengah',
    basePrice: 500_000,
    meanReturn: 0.018,
    stdev: 0.055,
    dividendRate: 0.004,
    fee: 0.005,
    minLevel: 2,
    desc: 'Diversifikasi obligasi & saham dengan pembagian hasil bulanan.',
  },
  {
    id: 'saham',
    name: 'Saham Bluechip IDX',
    icon: '📈',
    riskLabel: 'Agresif',
    basePrice: 250_000,
    meanReturn: 0.026,
    stdev: 0.11,
    dividendRate: 0.006,
    fee: 0.004,
    minLevel: 3,
    desc: 'Saham unggulan dengan potensi capital gain dan dividen bulanan.',
  },
  {
    id: 'kripto',
    name: 'Aset Kripto Coin',
    icon: '₿',
    riskLabel: 'Sangat Tinggi',
    basePrice: 100_000,
    meanReturn: 0.035,
    stdev: 0.24,
    dividendRate: 0,
    fee: 0.008,
    minLevel: 5,
    desc: 'Volatilitas ekstrem setiap tutup bulan, bisa terbang atau anjlok drastis.',
  },
  {
    id: 'tanah',
    name: 'Kavling Properti ETF',
    icon: '🏗️',
    riskLabel: 'Pertumbuhan',
    basePrice: 5_000_000,
    meanReturn: 0.021,
    stdev: 0.04,
    dividendRate: 0.003,
    fee: 0.015,
    minLevel: 6,
    desc: 'Aset tanah strategis yang terus tumbuh stabil dan membagikan sewa lahan.',
  },
];

export const INSIDER_NEWS = [
  { id: 'news_gold_up', target: 'emas', bias: 0.06, headline: 'Bank sentral borong cadangan emas, harga emas batangan diprediksi menguat bulan depan!' },
  { id: 'news_stock_up', target: 'saham', bias: 0.12, headline: 'Laporan keuangan emiten infrastruktur cetak rekor, saham bluechip melesat!' },
  { id: 'news_stock_down', target: 'saham', bias: -0.1, headline: 'Isu suku bunga global bikin investor asing lepas saham sementara.' },
  { id: 'news_crypto_moon', target: 'kripto', bias: 0.25, headline: 'Adopsi ETF Kripto resmi disetujui, sentimen pasar kripto menghijau!' },
  { id: 'news_crypto_dump', target: 'kripto', bias: -0.2, headline: 'Paus kripto jual besar-besaran, pasar kripto bergejolak tajam!' },
  { id: 'news_land_up', target: 'tanah', bias: 0.07, headline: 'Rencana stasiun LRT dekat Universitas Nusantara dongkrak harga tanah!' },
  { id: 'news_reksa_up', target: 'reksadana', bias: 0.05, headline: 'Yield obligasi negara menguat, reksadana campuran catat performa apik.' },
];

export const LAND_LOTS = [
  { id: 'lot_1', name: 'Tanah samping kos', zone: 'blokA', gx0: -13.6, gx1: -8.1, gy0: 7.1, gy1: 12.7, gx: -10.85, gy: 9.9, minLevel: 1, price: 40_000_000, mult: 1.0 },
  { id: 'lot_2', name: 'Tanah sebelah parkiran', zone: 'blokA', gx0: 21.5, gx1: 27.0, gy0: 7.1, gy1: 12.7, gx: 24.25, gy: 9.9, minLevel: 1, price: 55_000_000, mult: 1.1 },
  { id: 'lot_3', name: 'Tanah pojok jalan', zone: 'blokA', gx0: -19.6, gx1: -14.1, gy0: 7.1, gy1: 12.7, gx: -16.85, gy: 9.9, minLevel: 10, price: 75_000_000, mult: 1.12 },
  { id: 'lot_4', name: 'Tanah ujung jalan', zone: 'blokA', gx0: -25.6, gx1: -20.1, gy0: 7.1, gy1: 12.7, gx: -22.85, gy: 9.9, minLevel: 10, price: 60_000_000, mult: 1.15 },
  { id: 'lot_5', name: 'Tanah ujung kiri', zone: 'blokA', gx0: 27.5, gx1: 33.0, gy0: 7.1, gy1: 12.7, gx: 30.25, gy: 9.9, minLevel: 10, price: 50_000_000, mult: 1.15 },
  { id: 'lot_6', name: 'Tanah depan kos kedua', zone: 'blokB', gx0: 34.0, gx1: 39.5, gy0: 7.1, gy1: 12.7, gx: 36.75, gy: 9.9, minLevel: 10, price: 45_000_000, mult: 1.18 },
  { id: 'lot_7', name: 'Tanah besar bekas kos lama', zone: 'blokB', gx0: 40.0, gx1: 51.2, gy0: 7.1, gy1: 12.7, gx: 45.6, gy: 9.9, minLevel: 10, price: 55_000_000, mult: 1.25 },
  { id: 'lot_8', name: 'Kavling Blok B kanan', zone: 'blokB', gx0: -28.0, gx1: -22.5, gy0: -20.5, gy1: -15.0, gx: -25.25, gy: -17.75, minLevel: 10, price: 28_000_000, mult: 1.05 },
  { id: 'lot_9', name: 'Kavling Blok B kiri', zone: 'blokB', gx0: 41.9, gx1: 47.4, gy0: -20.5, gy1: -15.0, gx: 44.65, gy: -17.75, minLevel: 10, price: 32_000_000, mult: 1.08 },
  { id: 'lot_10', name: 'Tanah tepi danau kiri', zone: 'tepiDanau', gx0: 30.35, gx1: 35.85, gy0: 23.2, gy1: 28.4, gx: 33.1, gy: 25.8, minLevel: 10, price: 90_000_000, mult: 1.3 },
  { id: 'lot_11', name: 'Tanah tepi danau kanan', zone: 'tepiDanau', gx0: 21.45, gx1: 26.95, gy0: 23.2, gy1: 28.4, gx: 24.2, gy: 25.8, minLevel: 10, price: 110_000_000, mult: 1.32 },
  { id: 'lot_12', name: 'Kavling Blok C 1', zone: 'blokC', gx0: -74.5, gx1: -69.0, gy0: 7.1, gy1: 12.7, gx: -71.75, gy: 9.9, minLevel: 10, price: 45_000_000, mult: 1.25 },
  { id: 'lot_13', name: 'Kavling Blok C 2', zone: 'blokC', gx0: -68.5, gx1: -63.0, gy0: 7.1, gy1: 12.7, gx: -65.75, gy: 9.9, minLevel: 10, price: 48_000_000, mult: 1.3 },
  { id: 'lot_14', name: 'Kavling Blok C 3', zone: 'blokC', gx0: -62.5, gx1: -57.0, gy0: 7.1, gy1: 12.7, gx: -59.75, gy: 9.9, minLevel: 10, price: 52_000_000, mult: 1.45 },
  { id: 'lot_15', name: 'Kavling Blok C 4', zone: 'blokC', gx0: -56.5, gx1: -51.0, gy0: 7.1, gy1: 12.7, gx: -53.75, gy: 9.9, minLevel: 10, price: 58_000_000, mult: 1.6 },
];

export const LOT_BUSINESS_MAX_LEVEL = 6;
export const LOT_BUSINESS_MAX_PER_TYPE = 2;

export const LOT_BUSINESSES = [
  { id: 'paidParking', name: 'Parkir Berbayar', icon: '🅿️', size: 'kecil', buildMinutes: 15, upgradeMinutes: 8, buildCost: 15_000_000, monthlyIncome: 4_800_000, baseIncomePer6h: 40_000, lakeOnly: false, color: 0x64748b, roofColor: 0x334155 },
  { id: 'konter', name: 'Konter HP & Pulsa', icon: '📱', size: 'kecil', buildMinutes: 15, upgradeMinutes: 8, buildCost: 20_000_000, monthlyIncome: 6_600_000, baseIncomePer6h: 55_000, lakeOnly: false, color: 0x6366f1, roofColor: 0x4338ca },
  { id: 'bengkel', name: 'Bengkel Motor', icon: '🔧', size: 'kecil', buildMinutes: 15, upgradeMinutes: 8, buildCost: 25_000_000, monthlyIncome: 8_400_000, baseIncomePer6h: 70_000, lakeOnly: false, color: 0x475569, roofColor: 0x1e293b },
  { id: 'fishing', name: 'Pemancingan', icon: '🎣', size: 'kecil', buildMinutes: 15, upgradeMinutes: 8, buildCost: 28_000_000, monthlyIncome: 9_600_000, baseIncomePer6h: 80_000, lakeOnly: false, color: 0x0ea5e9, roofColor: 0x0369a1 },
  { id: 'warung', name: 'Warung Makan', icon: '🍛', size: 'kecil', buildMinutes: 15, upgradeMinutes: 8, buildCost: 30_000_000, monthlyIncome: 10_800_000, baseIncomePer6h: 90_000, lakeOnly: false, color: 0x10b981, roofColor: 0x047857 },
  { id: 'madura', name: 'Warung Madura 24J', icon: '🏪', size: 'kecil', buildMinutes: 15, upgradeMinutes: 8, buildCost: 35_000_000, monthlyIncome: 12_600_000, baseIncomePer6h: 105_000, lakeOnly: false, color: 0xf59e0b, roofColor: 0xb45309 },
  { id: 'laundry', name: 'Laundry Kiloan', icon: '🧺', size: 'menengah', buildMinutes: 60, upgradeMinutes: 30, buildCost: 45_000_000, monthlyIncome: 16_800_000, baseIncomePer6h: 140_000, lakeOnly: false, color: 0x38bdf8, roofColor: 0x0284c7 },
  { id: 'kopi', name: 'Kedai Kopi', icon: '☕', size: 'menengah', buildMinutes: 60, upgradeMinutes: 30, buildCost: 55_000_000, monthlyIncome: 20_400_000, baseIncomePer6h: 170_000, lakeOnly: false, color: 0xd97706, roofColor: 0x92400e },
  { id: 'mahjong', name: 'Kedai Mahjong', icon: '🀄', size: 'menengah', buildMinutes: 60, upgradeMinutes: 30, buildCost: 65_000_000, monthlyIncome: 24_600_000, baseIncomePer6h: 205_000, lakeOnly: false, color: 0xef4444, roofColor: 0x991b1b },
  { id: 'padang', name: 'RM Padang', icon: '🍗', size: 'menengah', buildMinutes: 60, upgradeMinutes: 30, buildCost: 80_000_000, monthlyIncome: 30_000_000, baseIncomePer6h: 250_000, lakeOnly: false, color: 0xea580c, roofColor: 0x9a3412 },
  { id: 'pool', name: 'Arena Biliar', icon: '🎱', size: 'menengah', buildMinutes: 60, upgradeMinutes: 30, buildCost: 95_000_000, monthlyIncome: 36_000_000, baseIncomePer6h: 300_000, lakeOnly: false, color: 0x7c3aed, roofColor: 0x4c1d95 },
  { id: 'futsal', name: 'Lapangan Futsal', icon: '⚽', size: 'besar', buildMinutes: 120, upgradeMinutes: 60, buildCost: 130_000_000, monthlyIncome: 51_600_000, baseIncomePer6h: 430_000, lakeOnly: false, color: 0x22c55e, roofColor: 0x15803d },
  { id: 'minimarket24', name: 'Minimarket 24 Jam', icon: '🛒', size: 'besar', buildMinutes: 120, upgradeMinutes: 60, buildCost: 150_000_000, monthlyIncome: 60_000_000, baseIncomePer6h: 500_000, lakeOnly: false, color: 0xdc2626, roofColor: 0x991b1b },
  { id: 'minimarket', name: 'Supermarket Mini', icon: '🏬', size: 'besar', buildMinutes: 120, upgradeMinutes: 60, buildCost: 180_000_000, monthlyIncome: 72_000_000, baseIncomePer6h: 600_000, lakeOnly: false, color: 0x2563eb, roofColor: 0x1e40af },
  { id: 'perahu', name: 'Wisata Perahu', icon: '🚣', size: 'menengah', buildMinutes: 60, upgradeMinutes: 30, buildCost: 90_000_000, monthlyIncome: 38_400_000, baseIncomePer6h: 320_000, lakeOnly: true, color: 0x06b6d4, roofColor: 0x0e7490 },
  { id: 'kafeDanau', name: 'Kafe Tepi Danau', icon: '🍹', size: 'besar', buildMinutes: 120, upgradeMinutes: 60, buildCost: 160_000_000, monthlyIncome: 67_200_000, baseIncomePer6h: 560_000, lakeOnly: true, color: 0xec4899, roofColor: 0x9d174d },
  { id: 'coworking', name: 'Co-Working Space', icon: '💼', size: 'besar', buildMinutes: 120, upgradeMinutes: 60, buildCost: 210_000_000, monthlyIncome: 87_600_000, baseIncomePer6h: 730_000, lakeOnly: false, color: 0x14b8a6, roofColor: 0x0f766e },
  { id: 'padel', name: 'Lapangan Padel', icon: '🎾', size: 'besar', buildMinutes: 120, upgradeMinutes: 60, buildCost: 280_000_000, monthlyIncome: 120_000_000, baseIncomePer6h: 1_000_000, lakeOnly: false, color: 0x8b5cf6, roofColor: 0x5b21b6 },
];

export const LOT_BUSINESS_MAP = Object.fromEntries(LOT_BUSINESSES.map((b) => [b.id, b]));

export const PROPERTIES_CATALOG = [
  {
    id: 'kos_utama',
    name: 'Kos Utama',
    blockLabel: 'BLOK A · KOS UTAMA',
    roomPrefix: '',
    minLevel: 1,
    buyCost: 0,
    diamondCost: 0,
    requiresRenovation: false,
    initialFloors: 1,
    maxFloors: 4,
    roomsPerFloor: 6,
    initialUnlockedRooms: 3,
    rentMultiplier: 1.0,
    desc: 'Gedung kos pertamamu di Blok A, strategis dekat Taman Warga.',
  },
  {
    id: 'kos_cabang',
    name: 'Kos Kedua (Blok B)',
    blockLabel: 'BLOK B · KOS KEDUA',
    roomPrefix: 'B',
    minLevel: 18,
    buyCost: 180_000_000,
    diamondCost: 0,
    requiresRenovation: true,
    renovateCost: 90_000_000,
    renovateMinutes: 30,
    renovateXp: 150,
    initialFloors: 1,
    maxFloors: 4,
    roomsPerFloor: 6,
    initialUnlockedRooms: 0,
    renovatedUnlockedRooms: 6,
    rentMultiplier: 1.0,
    desc: 'Beli gedung Rp 180jt (instan), lalu renovasi Rp 90jt (30m Tukang, +150 XP) untuk membuka B101 sampai B106.',
  },
  {
    id: 'kos_ketiga',
    name: 'Kos Ketiga (Blok C)',
    blockLabel: 'BLOK C · KOS KETIGA',
    roomPrefix: 'C',
    minLevel: 15,
    buyCost: 1_000_000_000,
    diamondCost: 1000,
    requiresRenovation: false,
    initialFloors: 1,
    maxFloors: 4,
    roomsPerFloor: 6,
    initialUnlockedRooms: 6,
    rentMultiplier: 1.0,
    desc: 'Beli Rp 1M atau 1.000 Diamond (instan), langsung buka 6 kamar siap huni C101 sampai C106!',
  },
];

export const APARTMENT_CONVERSION = {
  minLevel: 18,
  minLevelMain: 18,
  minLevelBranch: 30,
  minFloors: 4,
  cost: 120_000_000,
  diamondCost: 800,
  buildMinutes: 240,
  xpReward: 400,
  maxFloors: 8,
  rentMultiplier: 1.6,
  rentMultiplierBonus: 0.6,
  desc: 'Konversi gedung 4 lantai menjadi Apartemen 8 lantai (Rp 120jt / 800 Diamond, 240m Tukang, sewa x1.6, +400 XP).',
};

export const LAKE_COTTAGES = [
  { id: 'cottage_1', order: 1, name: 'Kos Terapung 1', requires: null, requiresMainAndBranchApt: true, cost: 2_400_000_000, buildMinutes: 360, xpReward: 600, rooms: 6, rentPerRoom: 8_500_000, gx0: 43.9, gx1: 53.9, gy0: 32.3, gy1: 45.3, gx: 48.9, gy: 38.8 },
  { id: 'cottage_2', order: 2, name: 'Kos Terapung 2', requires: 'cottage_1', requiresMainAndBranchApt: true, cost: 3_200_000_000, buildMinutes: 360, xpReward: 600, rooms: 6, rentPerRoom: 10_000_000, gx0: 57.9, gx1: 67.9, gy0: 32.3, gy1: 45.3, gx: 62.9, gy: 38.8 },
  { id: 'cottage_3', order: 3, name: 'Kos Terapung 3', requires: 'cottage_2', requiresMainAndBranchApt: true, cost: 4_200_000_000, buildMinutes: 360, xpReward: 600, rooms: 6, rentPerRoom: 12_000_000, gx0: 43.9, gx1: 53.9, gy0: 49.3, gy1: 62.3, gx: 48.9, gy: 55.8 },
  { id: 'cottage_4', order: 4, name: 'Kos Terapung 4', requires: 'cottage_3', requiresMainAndBranchApt: true, cost: 5_600_000_000, buildMinutes: 360, xpReward: 600, rooms: 6, rentPerRoom: 14_500_000, gx0: 57.9, gx1: 67.9, gy0: 49.3, gy1: 62.3, gx: 62.9, gy: 55.8 },
];

export const RIVAL_CONFIG = {
  minLevel: 40,
  ownerName: 'Koh Hendra',
  kosName: 'Kos Primadona',
  buyoutCost: 8_500_000_000,
  rooms: 48,
  floors: 8,
  monthlyIncomeAfterBuyout: 240_000_000,
  desc: 'Kos Primadona milik Koh Hendra di seberang kawasan. Akuisisi di Level 40 untuk menjadikannya Kos Keempat 48 kamar!',
};

export const PULAU_TOWER_FLOOR_CONFIG = {
  cost: 1_200_000_000,
  buildMinutes: 240,
  maxFloors: 8,
  roomsPerFloor: 6,
  roomUnlockCost: 60_000_000,
  roomUnlockMinutes: 2,
  monthlyIncomePerFloor: 85_000_000,
};

export const PULAU_WISATA_PROJECTS = [
  { id: 'jembatan', name: 'Jembatan Pulau Wisata', icon: '🌉', kind: 'infra', minLevel: 50, cost: 15_000_000_000, buildMinutes: 360, monthlyIncome: 120_000_000, requires: null },
  { id: 'reklamasi', name: 'Reklamasi Pulau', icon: '🏝️', kind: 'infra', minLevel: 50, cost: 35_000_000_000, buildMinutes: 480, monthlyIncome: 250_000_000, requires: 'jembatan' },
  { id: 'mall', name: 'Mall Pulau Wisata', icon: '🛍️', kind: 'mall', minLevel: 50, cost: 40_000_000_000, buildMinutes: 480, monthlyIncome: 480_000_000, rentBonusPct: 0.05, requires: 'reklamasi' },
  { id: 'tower_1', name: 'Tower Pulau 1', icon: '🏢', kind: 'tower', minLevel: 50, cost: 4_000_000_000, buildMinutes: 240, monthlyIncome: 110_000_000, requires: 'reklamasi' },
  { id: 'tower_2', name: 'Tower Pulau 2', icon: '🏢', kind: 'tower', minLevel: 50, cost: 4_000_000_000, buildMinutes: 240, monthlyIncome: 110_000_000, requires: 'tower_1' },
  { id: 'tower_3', name: 'Tower Pulau 3', icon: '🏙️', kind: 'tower', minLevel: 50, cost: 6_000_000_000, buildMinutes: 240, monthlyIncome: 160_000_000, requires: 'tower_2' },
  { id: 'tower_4', name: 'Tower Pulau 4', icon: '🏙️', kind: 'tower', minLevel: 50, cost: 6_000_000_000, buildMinutes: 240, monthlyIncome: 160_000_000, requires: 'tower_3' },
];

// ---------- 49 HIAS KOS COSMETICS (+ Built-in Defaults) ----------

export const WALL_PAINTS = [
  { id: 'mint', category: 'wall', isDefault: true, name: 'Mint (bawaan)', color: '#bfe9d5', hex: 0xdff7ea, darkHex: 0x9fdcc0, lockedHex: 0xbfe9d5, sideHex: 0x8fd4b4, pattern: 'solid', diamondCost: 0, cashCost: 0 },
  { id: 'pink', category: 'wall', name: 'Pink pastel', color: '#f4b6c2', hex: 0xfde2e8, darkHex: 0xf4b6c2, lockedHex: 0xf9cdd6, sideHex: 0xd999a6, pattern: 'solid', diamondCost: 150, cashCost: 4_500_000 },
  { id: 'sage', category: 'wall', name: 'Hijau sage', color: '#9fc088', hex: 0xdfeed6, darkHex: 0x9fc088, lockedHex: 0xbed8ac, sideHex: 0x82a36c, pattern: 'solid', diamondCost: 150, cashCost: 4_500_000 },
  { id: 'sky', category: 'wall', name: 'Biru laut', color: '#8ac6e8', hex: 0xdcf0fb, darkHex: 0x8ac6e8, lockedHex: 0xb4dcf3, sideHex: 0x6ea9cc, pattern: 'solid', diamondCost: 150, cashCost: 4_500_000 },
  { id: 'butter', category: 'wall', name: 'Kuning mentega', color: '#f3d97d', hex: 0xfef5d4, darkHex: 0xf3d97d, lockedHex: 0xf8e7a6, sideHex: 0xd8bd60, pattern: 'solid', diamondCost: 150, cashCost: 4_500_000 },
  { id: 'polkadot', category: 'wall', name: 'Polkadot', color: '#82b6d9', hex: 0xd5eaf7, darkHex: 0x82b6d9, lockedHex: 0xaad0ea, sideHex: 0x689bbd, pattern: 'polkadot', accentHex: 0xffffff, diamondCost: 300, cashCost: 9_000_000 },
  { id: 'love', category: 'wall', name: 'Love-love', color: '#f8c8d8', hex: 0xffe6ee, darkHex: 0xf8c8d8, lockedHex: 0xfcd6e3, sideHex: 0xddadc0, pattern: 'love', accentHex: 0xe11d48, diamondCost: 300, cashCost: 9_000_000 },
  { id: 'stripes', category: 'wall', name: 'Garis-garis', color: '#cde8f6', hex: 0xe5f4fc, darkHex: 0x9bcbe6, lockedHex: 0xcde8f6, sideHex: 0xadc9da, pattern: 'stripes', accentHex: 0x3b82f6, diamondCost: 300, cashCost: 9_000_000 },
  { id: 'checker', category: 'wall', name: 'Catur', color: '#f5ebe0', hex: 0xfaf5ef, darkHex: 0xe2d2c0, lockedHex: 0xf5ebe0, sideHex: 0xd9cfc4, pattern: 'checker', accentHex: 0xc95f52, diamondCost: 300, cashCost: 9_000_000 },
  { id: 'brick', category: 'wall', name: 'Bata', color: '#c96f4b', hex: 0xe7a98e, darkHex: 0xc96f4b, lockedHex: 0xd88c6c, sideHex: 0xa65536, pattern: 'brick', accentHex: 0xf3e5d8, diamondCost: 300, cashCost: 9_000_000 },
  { id: 'rainbow', category: 'wall', name: 'Pelangi', color: '#f9a8d4', hex: 0xfce7f3, darkHex: 0xf9a8d4, lockedHex: 0xfbcfe8, sideHex: 0xd888b2, pattern: 'rainbow', accentHex: 0xfef08a, diamondCost: 350, cashCost: 12_000_000 },
];

export const WALL_PAINT_MAP = Object.fromEntries(WALL_PAINTS.map((p) => [p.id, p]));

export const STAIR_STYLES = [
  { id: 'beton', category: 'stairs', isDefault: true, name: 'Beton (bawaan)', color: '#cbd5e1', diamondCost: 0, cashCost: 0 },
  { id: 'kayu', category: 'stairs', name: 'Tangga Kayu Jati', color: '#b45309', diamondCost: 120, cashCost: 3_500_000 },
  { id: 'besi_hitam', category: 'stairs', name: 'Besi Industrial', color: '#334155', diamondCost: 150, cashCost: 4_500_000 },
  { id: 'marmer', category: 'stairs', name: 'Marmer Putih', color: '#f8fafc', diamondCost: 220, cashCost: 7_000_000 },
  { id: 'terakota', category: 'stairs', name: 'Keramik Terakota', color: '#c2410c', diamondCost: 160, cashCost: 5_000_000 },
  { id: 'emas_mewah', category: 'stairs', name: 'Railing Emas', color: '#eab308', diamondCost: 280, cashCost: 9_500_000 },
];

export const ROOF_COLORS = [
  { id: 'putih', category: 'roofColor', isDefault: true, name: 'Putih (bawaan)', color: '#f1f5f9', diamondCost: 0, cashCost: 0 },
  { id: 'terakota', category: 'roofColor', name: 'Genteng Terakota', color: '#c2593f', diamondCost: 120, cashCost: 3_500_000 },
  { id: 'biru_navy', category: 'roofColor', name: 'Biru Navy', color: '#1e3a8a', diamondCost: 140, cashCost: 4_200_000 },
  { id: 'hijau_zamrud', category: 'roofColor', name: 'Hijau Zamrud', color: '#065f46', diamondCost: 140, cashCost: 4_200_000 },
  { id: 'abu_granit', category: 'roofColor', name: 'Abu Granit', color: '#475569', diamondCost: 160, cashCost: 5_000_000 },
  { id: 'emas_sultan', category: 'roofColor', name: 'Emas Sultan', color: '#d97706', diamondCost: 260, cashCost: 8_500_000 },
];

export const ROOF_SHAPES = [
  { id: 'datar', category: 'roofShape', isDefault: true, name: 'Datar (bawaan)', icon: '▬', diamondCost: 0, cashCost: 0 },
  { id: 'pelana', category: 'roofShape', name: 'Atap Pelana', icon: '🏠', diamondCost: 180, cashCost: 6_000_000 },
  { id: 'limas', category: 'roofShape', name: 'Atap Limas', icon: '🔺', diamondCost: 200, cashCost: 6_800_000 },
  { id: 'menara', category: 'roofShape', name: 'Atap Menara', icon: '🗼', diamondCost: 260, cashCost: 8_500_000 },
  { id: 'kubah', category: 'roofShape', name: 'Atap Kubah', icon: '🕌', diamondCost: 300, cashCost: 10_000_000 },
  { id: 'joglo', category: 'roofShape', name: 'Atap Joglo', icon: '🏯', diamondCost: 320, cashCost: 11_000_000 },
];

export const SIGNBOARDS = [
  { id: 'kuning', category: 'signboard', isDefault: true, name: 'Kuning (bawaan)', icon: '🪧', color: '#facc15', diamondCost: 0, cashCost: 0 },
  { id: 'kayu_ukir', category: 'signboard', name: 'Papan Kayu Ukir', icon: '🪵', color: '#92400e', diamondCost: 120, cashCost: 3_800_000 },
  { id: 'akrilik', category: 'signboard', name: 'Papan Akrilik Modern', icon: '🪞', color: '#38bdf8', diamondCost: 180, cashCost: 5_800_000 },
  { id: 'neon', category: 'signboard', name: 'Papan Neon Glowing', icon: '💡', color: '#ec4899', diamondCost: 260, cashCost: 8_500_000 },
  { id: 'led', category: 'signboard', name: 'Running Text LED', icon: '✨', color: '#22c55e', diamondCost: 320, cashCost: 11_000_000 },
];

export const PETS = [
  { id: 'kucing_oyen', category: 'pets', name: 'Kucing Oyen', icon: '🐱', diamondCost: 150, cashCost: 4_500_000, moodBonus: 4, rentBonusPct: 0.02, desc: 'Si Oyen rebahan di teras kos, bikin penghuni betah (+4 mood, +2% sewa).' },
  { id: 'anjing_shiba', category: 'pets', name: 'Anjing Shiba', icon: '🐕', diamondCost: 180, cashCost: 5_500_000, securityBonus: 10, moodBonus: 3, desc: 'Penjaga halaman super gemas (+10 keamanan, +3 mood).' },
  { id: 'kelinci_putih', category: 'pets', name: 'Kelinci Putih', icon: '🐇', diamondCost: 130, cashCost: 3_800_000, moodBonus: 3, repBonus: 2, desc: 'Kelinci lucu di taman depan (+3 mood, +2 reputasi).' },
  { id: 'burung_lovebird', category: 'pets', name: 'Burung Lovebird', icon: '🦜', diamondCost: 140, cashCost: 4_200_000, moodBonus: 3, repBonus: 3, desc: 'Kicau pagi hari bikin suasana kos adem (+3 mood, +3 reputasi).' },
  { id: 'kura_kura', category: 'pets', name: 'Kura-Kura Sulcata', icon: '🐢', diamondCost: 160, cashCost: 4_800_000, moodBonus: 2, cleanlinessBonus: 4, repBonus: 2, desc: 'Hewan eksotis santai di taman rumput (+2 mood, +4 kebersihan, +2 rep).' },
  { id: 'ikan_koi', category: 'pets', name: 'Koi Kohaku Sultan', icon: '🐠', diamondCost: 220, cashCost: 6_800_000, moodBonus: 5, rentBonusPct: 0.02, repBonus: 3, desc: 'Ikan koi pembawa hoki (+5 mood, +2% sewa, +3 reputasi).' },
];

export const YARD_PROPS = [
  { id: 'kolam_koi', category: 'decor', name: 'Kolam Koi', icon: '🐟', diamondCost: 120, cashCost: 3_500_000, moodBonus: 3, repBonus: 2, desc: 'Gemericik air kolam koi menenangkan penghuni (+3 mood, +2 rep).' },
  { id: 'gazebo', category: 'decor', name: 'Gazebo Bambu', icon: '🛖', diamondCost: 160, cashCost: 5_000_000, moodBonus: 4, repBonus: 3, desc: 'Tempat nongkrong sore favorit anak kos (+4 mood, +3 rep).' },
  { id: 'lampu_taman', category: 'decor', name: 'Lampu Taman Warm', icon: '🏮', diamondCost: 90, cashCost: 2_400_000, securityBonus: 6, moodBonus: 2, desc: 'Terangi halaman di malam hari (+6 keamanan, +2 mood).' },
  { id: 'taman_bunga', category: 'decor', name: 'Taman Bougenville', icon: '🌺', diamondCost: 110, cashCost: 3_000_000, repBonus: 4, moodBonus: 2, desc: 'Bikin tampilan depan kos estetik (+4 rep, +2 mood).' },
  { id: 'air_mancur', category: 'decor', name: 'Air Mancur Mini', icon: '⛲', diamondCost: 180, cashCost: 5_500_000, moodBonus: 4, repBonus: 4, rentBonusPct: 0.01, desc: 'Halaman rasa hotel butik (+4 mood, +4 rep, +1% sewa).' },
  { id: 'bangku_taman', category: 'decor', name: 'Bangku Taman Kayu', icon: '🪑', diamondCost: 80, cashCost: 2_000_000, moodBonus: 3, cleanlinessBonus: 3, desc: 'Tempat santai terima paket dan ngobrol (+3 mood, +3 kebersihan).' },
  { id: 'pohon_sakura', category: 'decor', name: 'Pohon Tabebuya Sakura', icon: '🌸', diamondCost: 240, cashCost: 7_500_000, moodBonus: 5, repBonus: 5, rentBonusPct: 0.02, desc: 'Ikon foto viral di depan kos (+5 mood, +5 rep, +2% sewa).' },
];

export const PROFILE_FRAMES = [
  { id: 'classic', category: 'frames', isDefault: true, name: 'Bingkai Hijau Klasik', diamondCost: 0, cashCost: 0, borderColor: '#2a6b4e', bgColor: '#fdfaf3' },
  { id: 'gold', category: 'frames', name: 'Bingkai Juragan Emas', diamondCost: 120, cashCost: 4_000_000, borderColor: '#e89b2d', bgColor: '#fffbeb' },
  { id: 'sakura', category: 'frames', name: 'Bingkai Pastel Sakura', diamondCost: 100, cashCost: 3_200_000, borderColor: '#ec4899', bgColor: '#fdf2f8' },
  { id: 'royal', category: 'frames', name: 'Bingkai Sultan Biru', diamondCost: 200, cashCost: 7_500_000, borderColor: '#2563eb', bgColor: '#eff6ff' },
  { id: 'emerald', category: 'frames', name: 'Bingkai Zamrud Dewa', diamondCost: 280, cashCost: 10_000_000, borderColor: '#059669', bgColor: '#ecfdf5' },
];

export const PROFILE_TITLES = [
  { id: 'title_ramah', category: 'titles', name: 'Juragan Paling Ramah', icon: '🌟', diamondCost: 120, cashCost: 3_500_000, repBonus: 2 },
  { id: 'title_sultan', category: 'titles', name: 'Sultan Properti Muda', icon: '👑', diamondCost: 220, cashCost: 7_500_000, repBonus: 3 },
  { id: 'title_legenda', category: 'titles', name: 'Legenda Kos Nusantara', icon: '🏆', diamondCost: 350, cashCost: 12_000_000, repBonus: 5 },
];

// Katalog gabungan tepat 49 kosmetik Hias Kos (10 wall + 5 stairs + 5 roofColor + 5 roofShape + 4 signboard + 6 pets + 7 decor + 4 frames + 3 titles = 49)
export const COSMETICS_CATALOG = [
  ...WALL_PAINTS.filter((i) => !i.isDefault),
  ...STAIR_STYLES.filter((i) => !i.isDefault),
  ...ROOF_COLORS.filter((i) => !i.isDefault),
  ...ROOF_SHAPES.filter((i) => !i.isDefault),
  ...SIGNBOARDS.filter((i) => !i.isDefault),
  ...PETS,
  ...YARD_PROPS,
  ...PROFILE_FRAMES.filter((i) => !i.isDefault),
  ...PROFILE_TITLES,
];

export const INTRO_COMIC_PAGES = [
  {
    id: 1,
    ctaText: 'Ketuk untuk lanjut',
    panels: [
      {
        bgGradient: 'linear-gradient(160deg, #f6c58a, #e8908a)',
        caption: 'Tiap lihat anak kos lewat depan pagar, aku selalu ingat waktu aku sendiri masih ngekos.',
        emojis: [
          { icon: '🏘️', left: '12%', top: '38%', size: 64 },
          { icon: '🧑‍🎓', left: '48%', top: '70%', size: 40 },
          { icon: '🧑‍💼', left: '60%', top: '72%', size: 40 },
          { icon: '🛵', left: '76%', top: '74%', size: 40 },
          { icon: '🌳', left: '85%', top: '42%', size: 48 },
        ],
      },
      {
        bgGradient: 'linear-gradient(160deg, #cfe9f5, #f3e3b0)',
        caption: 'Jakarta, belasan tahun lalu. Gang sempit, angkot ngetem, tukang bakso lewat tiap jam tujuh.',
        emojis: [
          { icon: '🚐', left: '14%', top: '62%', size: 56 },
          { icon: '🍜', left: '42%', top: '58%', size: 40 },
          { icon: '🧕', left: '58%', top: '62%', size: 40 },
          { icon: '👨‍🔧', left: '70%', top: '64%', size: 40 },
          { icon: '🏢', left: '84%', top: '26%', size: 60 },
        ],
      },
    ],
  },
  {
    id: 2,
    ctaText: 'Ketuk untuk lanjut',
    panels: [
      {
        bgGradient: 'linear-gradient(160deg, #3b4a6b, #7b5a86)',
        caption: 'Kos pertamaku: satu kamar sempit dibagi bertiga. Kipas angin cuma satu.',
        speechBubble: 'Siapa yang matiin kipasnya lagi?!',
        emojis: [
          { icon: '🛏️', left: '18%', top: '58%', size: 52 },
          { icon: '😴', left: '40%', top: '56%', size: 40 },
          { icon: '😤', left: '62%', top: '54%', size: 40 },
          { icon: '🌀', left: '84%', top: '34%', size: 44 },
        ],
      },
      {
        bgGradient: 'linear-gradient(160deg, #f2c230, #e07a3a)',
        caption: 'Kos keduaku punya ibu kos yang galak banget.',
        speechBubble: 'Mesin cucinya baru ya. Sewa naik seratus ribu!',
        emojis: [
          { icon: '👵', left: '20%', top: '56%', size: 60 },
          { icon: '👉', left: '44%', top: '58%', size: 40 },
          { icon: '🧺', left: '74%', top: '56%', size: 56 },
        ],
      },
      {
        bgGradient: 'linear-gradient(160deg, #f2c230, #e07a3a)',
        caption: 'Pas aku pindah, deposit dipotong... buat bayar mesin cuci itu.',
        emojis: [
          { icon: '✉️', left: '30%', top: '52%', size: 52 },
          { icon: '💸', left: '58%', top: '48%', size: 52 },
          { icon: '😭', left: '80%', top: '58%', size: 40 },
        ],
      },
    ],
  },
  {
    id: 3,
    ctaText: 'Ketuk untuk mulai jadi juragan kos',
    panels: [
      {
        bgGradient: 'linear-gradient(160deg, #f6c58a, #e8908a)',
        caption: 'Waktu itu aku janji: kalau suatu hari punya kos sendiri, aku mau jadi pemilik kos yang adil.',
        emojis: [
          { icon: '🙏', left: '26%', top: '56%', size: 56 },
          { icon: '🌆', left: '70%', top: '40%', size: 64 },
        ],
      },
      {
        bgGradient: 'linear-gradient(160deg, #cfe9f5, #f3e3b0)',
        caption: 'Sekarang kesempatan itu datang: rumah warisan di gang ini siap jadi kos. Tapi gang ini juga penuh pungli, drama, dan godaan utang...',
        emojis: [
          { icon: '🏠', left: '22%', top: '50%', size: 64 },
          { icon: '🔑', left: '48%', top: '58%', size: 40 },
          { icon: '🫰', left: '66%', top: '60%', size: 40 },
          { icon: '🎰', left: '82%', top: '58%', size: 40 },
        ],
      },
    ],
  },
];

// ---------- Exact XP Curve, Cash Rewards & Level 1-60 Titles ----------

export function xpForLevel(level) {
  const L = Math.max(1, Math.floor(Number(level) || 1));
  if (L <= 1) return 0;
  if (L <= 40) {
    return Math.round(60 * Math.pow(L - 1, 2));
  }
  const base40 = Math.round(60 * Math.pow(39, 2));
  const extra = L - 40;
  return Math.round(base40 + extra * 5_000 + Math.pow(extra, 2) * 400);
}

export function levelCashReward(level) {
  const L = Math.max(1, Math.floor(Number(level) || 1));
  if (L <= 1) return 0;
  return Math.round((75_000 * Math.pow(L, 1.5)) / 50_000) * 50_000;
}

const BASE_TITLES = [
  'Juragan Pemula', 'Pemilik Kamar', 'Pengelola Rapi', 'Juragan Ramah', 'Juragan Gang',
  'Bos Kos Rapi', 'Juragan Kampus', 'Pengusaha Kopdes', 'Juragan Laris', 'Juragan Kampung',
  'Juragan Andal', 'Bos Properti Muda', 'Juragan Kavling', 'Pengelola Unggul', 'Juragan Mandor',
  'Pemilik Blok C', 'Juragan Berjaya', 'Juragan Apartemen', 'Juragan Makmur', 'Juragan Kecamatan',
  'Juragan Cottage', 'Bos Rooftop', 'Juragan Kawasan', 'Pengembang Elit', 'Bos Hiburan Kota',
  'Bos Menara Kos', 'Juragan Kota', 'Taipan Muda', 'Juragan Metropolitan', 'Sultan Kosan',
  'Pengusaha Besar', 'Bos Landmark', 'Juragan Nusantara', 'Taipan Properti', 'Wajib Pajak Taat',
  'Juragan Konglomerat', 'Bos Real Estate', 'Juragan Miliarder', 'Penantang Rival', 'Penakluk Primadona',
  'Juragan Empat Blok', 'Bos Ekspansi', 'Penguasa Wilayah', 'Taipan Nasional', 'Mahaguru Properti',
  'Sultan Properti', 'Raja Hunian', 'Penguasa Kawasan', 'Miliarder Kos', 'Perintis Pulau Wisata',
  'Legenda Properti', 'Pengembang Pulau', 'Bos Pariwisata', 'Taipan Kepulauan', 'Pemilik Menara Pulau',
  'Sultan Real Estate', 'Maharaja Kos', 'Grand Resort Tycoon', 'Legenda Hidup Kos', 'Dewa Kos',
];

export const LEVEL_TITLES = BASE_TITLES.map((title, idx) => {
  const level = idx + 1;
  const xpRequired = xpForLevel(level);
  const cashReward = levelCashReward(level);
  const diamondReward = level === 1 ? 0 : level % 5 === 0 ? 25 : 8;
  return { level, title, xpRequired, cashReward, diamondReward };
});

export const DAILY_LOGIN_REWARDS = [
  { day: 1, diamonds: 5, label: 'Hari 1' },
  { day: 2, diamonds: 5, label: 'Hari 2' },
  { day: 3, diamonds: 10, label: 'Hari 3' },
  { day: 4, diamonds: 10, label: 'Hari 4' },
  { day: 5, diamonds: 15, label: 'Hari 5' },
  { day: 6, diamonds: 15, label: 'Hari 6' },
  { day: 7, diamonds: 15, label: 'Hari 7' },
];

// ---------- 4-Tier Scaling Missions (6 Daily, 6 Weekly, 5 Monthly + Scope Chests) ----------

export const MISSION_SCALING_TIERS = [
  { tier: 1, minLevel: 1, label: 'Pemula (Lv 1-9)', targetMult: 1, cashMult: 1, xpMult: 1, diamondMult: 1 },
  { tier: 2, minLevel: 10, label: 'Berkembang (Lv 10-19)', targetMult: 2, cashMult: 2.5, xpMult: 1.8, diamondMult: 1.5 },
  { tier: 3, minLevel: 20, label: 'Juragan Besar (Lv 20-34)', targetMult: 3, cashMult: 6, xpMult: 3, diamondMult: 2 },
  { tier: 4, minLevel: 35, label: 'Taipan Kos (Lv 35+)', targetMult: 5, cashMult: 15, xpMult: 5, diamondMult: 3 },
];

export const MISSIONS = {
  daily: [
    { id: 'd_accept_1', title: 'Terima penghuni baru', metric: 'tenantsAccepted', target: 1, xp: 30, diamonds: 3, cash: 200_000 },
    { id: 'd_collect_2', title: 'Pungut koin sewa atau usaha', metric: 'dropsCollected', target: 2, xp: 25, diamonds: 3, cash: 200_000 },
    { id: 'd_clean_1', title: 'Rawat atau bersihkan kamar', metric: 'roomsMaintained', target: 1, xp: 25, diamonds: 3, cash: 150_000 },
    { id: 'd_upgrade_1', title: 'Upgrade fasilitas kamar', metric: 'roomUpgrades', target: 1, xp: 30, diamonds: 3, cash: 250_000 },
    { id: 'd_chat_1', title: 'Balas pesan penghuni', metric: 'chatsReplied', target: 1, xp: 25, diamonds: 3, cash: 150_000 },
    { id: 'd_warung_1', title: 'Restok produk Warung Kopdes', metric: 'warungRestocks', target: 1, xp: 30, diamonds: 4, cash: 250_000 },
  ],
  weekly: [
    { id: 'w_upgrade_3', title: 'Upgrade fasilitas kamar mingguan', metric: 'roomUpgrades', target: 3, xp: 80, diamonds: 8, cash: 800_000 },
    { id: 'w_chat_3', title: 'Balas obrolan penghuni', metric: 'chatsReplied', target: 3, xp: 70, diamonds: 8, cash: 600_000 },
    { id: 'w_ad_1', title: 'Pasang iklan kos', metric: 'adsStarted', target: 1, xp: 75, diamonds: 8, cash: 500_000 },
    { id: 'w_collect_6', title: 'Pungut koin berkala', metric: 'dropsCollected', target: 6, xp: 80, diamonds: 8, cash: 750_000 },
    { id: 'w_shared_1', title: 'Upgrade fasilitas bersama', metric: 'sharedUpgrades', target: 1, xp: 90, diamonds: 10, cash: 1_000_000 },
    { id: 'w_maintain_3', title: 'Rawat kondisi kamar', metric: 'roomsMaintained', target: 3, xp: 70, diamonds: 8, cash: 600_000 },
  ],
  monthly: [
    { id: 'm_unlock_2', title: 'Buka kamar gudang terkunci', metric: 'roomsUnlocked', target: 2, xp: 160, diamonds: 18, cash: 2_000_000 },
    { id: 'm_shared_2', title: 'Tingkatkan fasilitas bersama', metric: 'sharedUpgrades', target: 2, xp: 150, diamonds: 16, cash: 1_800_000 },
    { id: 'm_accept_4', title: 'Terima penghuni sepanjang bulan', metric: 'tenantsAccepted', target: 4, xp: 160, diamonds: 16, cash: 2_200_000 },
    { id: 'm_invest_1', title: 'Beli instrumen investasi', metric: 'investmentsBought', target: 1, xp: 140, diamonds: 15, cash: 1_500_000 },
    { id: 'm_upgrade_6', title: 'Upgrade fasilitas kamar bulanan', metric: 'roomUpgrades', target: 6, xp: 180, diamonds: 20, cash: 2_500_000 },
  ],
};

export const MISSION_SCOPE_CHESTS = {
  daily: { id: 'chest_daily', scope: 'daily', name: 'Peti Misi Harian', xp: 60, diamonds: 12, cash: 500_000 },
  weekly: { id: 'chest_weekly', scope: 'weekly', name: 'Peti Misi Mingguan', xp: 180, diamonds: 30, cash: 2_000_000 },
  monthly: { id: 'chest_monthly', scope: 'monthly', name: 'Peti Misi Bulanan', xp: 400, diamonds: 60, cash: 6_000_000 },
};

export function getMissionTier(level = 1) {
  let chosen = MISSION_SCALING_TIERS[0];
  for (const t of MISSION_SCALING_TIERS) {
    if ((level || 1) >= t.minLevel) chosen = t;
  }
  return chosen;
}

export function getScaledMissions(level = 1) {
  const tier = getMissionTier(level);
  const scaleList = (list) =>
    list.map((m) => ({
      ...m,
      target: Math.max(1, Math.round(m.target * tier.targetMult)),
      xp: Math.round(m.xp * tier.xpMult),
      diamonds: Math.round(m.diamonds * tier.diamondMult),
      cash: Math.round((m.cash * tier.cashMult) / 50_000) * 50_000,
    }));
  return {
    tier,
    daily: scaleList(MISSIONS.daily),
    weekly: scaleList(MISSIONS.weekly),
    monthly: scaleList(MISSIONS.monthly),
    chests: Object.fromEntries(
      Object.entries(MISSION_SCOPE_CHESTS).map(([k, c]) => [
        k,
        {
          ...c,
          xp: Math.round(c.xp * tier.xpMult),
          diamonds: Math.round(c.diamonds * tier.diamondMult),
          cash: Math.round((c.cash * tier.cashMult) / 50_000) * 50_000,
        },
      ])
    ),
  };
}

// ---------- 21 Exact Achievements ----------

export const ACHIEVEMENTS = [
  { id: 'ach_first_tenant', title: 'Penghuni Pertama', desc: 'Terima penghuni pertamamu di Kos Utama.', metric: 'tenantsAccepted', target: 1, xp: 50, diamonds: 5 },
  { id: 'ach_warung', title: 'Juragan warung', desc: 'Buka Warung Kopdes di halaman depan kos.', metric: 'warungOpened', target: 1, xp: 80, diamonds: 10 },
  { id: 'ach_full_floor1', title: 'Lantai 1 Ramai', desc: 'Isi minimal 3 kamar sekaligus.', metric: 'peakOccupied', target: 3, xp: 60, diamonds: 5 },
  { id: 'ach_six_tenants', title: 'Penuh Satu Lantai', desc: 'Isi minimal 6 kamar sekaligus.', metric: 'peakOccupied', target: 6, xp: 100, diamonds: 10 },
  { id: 'ach_unlock_room', title: 'Buka Gudang Pertama', desc: 'Renovasi dan buka 1 kamar gudang terkunci.', metric: 'roomsUnlocked', target: 1, xp: 50, diamonds: 5 },
  { id: 'ach_upgrade_room', title: 'Kamar Makin Nyaman', desc: 'Lakukan 5 kali upgrade fasilitas kamar.', metric: 'roomUpgrades', target: 5, xp: 80, diamonds: 8 },
  { id: 'ach_shared_fac', title: 'Fasilitas Lengkap', desc: 'Upgrade fasilitas bersama sebanyak 3 kali.', metric: 'sharedUpgrades', target: 3, xp: 90, diamonds: 8 },
  { id: 'ach_floor2', title: 'Naik Lantai 2', desc: 'Selesaikan pembangunan Lantai 2.', metric: 'floorsBuilt', target: 2, xp: 120, diamonds: 12 },
  { id: 'ach_floor4', title: 'Gedung 4 Lantai', desc: 'Bangun gedung hingga 4 lantai penuh.', metric: 'floorsBuilt', target: 4, xp: 220, diamonds: 20 },
  { id: 'ach_kavling', title: 'Tuan Tanah Kavling', desc: 'Beli kavling pertamamu di sekitar kos.', metric: 'lotsOwned', target: 1, xp: 100, diamonds: 10 },
  { id: 'ach_lot_biz', title: 'Pengusaha Kavling', desc: 'Dirikan usaha pertamamu di atas kavling.', metric: 'lotBusinessesBuilt', target: 1, xp: 120, diamonds: 12 },
  { id: 'ach_investor', title: 'Investor Cerdas', desc: 'Lakukan pembelian instrumen investasi.', metric: 'investmentsBought', target: 1, xp: 80, diamonds: 8 },
  { id: 'ach_hias', title: 'Kos Makin Estetik', desc: 'Beli kosmetik Hias Kos pertamamu.', metric: 'cosmeticsBought', target: 1, xp: 60, diamonds: 8 },
  { id: 'ach_reputation70', title: 'Kos Idaman Warga', desc: 'Capai reputasi kos 70 atau lebih.', metric: 'peakReputation', target: 70, xp: 140, diamonds: 15 },
  { id: 'ach_reputation90', title: 'Kos Bintang Lima', desc: 'Capai reputasi kos 90 atau lebih.', metric: 'peakReputation', target: 90, xp: 250, diamonds: 25 },
  { id: 'ach_warung_hyper', title: 'Raja Ritel Kopdes', desc: 'Tingkatkan Warung hingga Hyper Kopdes (Tier 5).', metric: 'warungTier', target: 5, xp: 300, diamonds: 30 },
  { id: 'ach_cabang', title: 'Bos Dua Gedung', desc: 'Miliki minimal 2 gedung kos.', metric: 'propertiesOwned', target: 2, xp: 250, diamonds: 25 },
  { id: 'ach_apartment', title: 'Juragan Apartemen', desc: 'Konversi gedung kos menjadi Apartemen 8 lantai.', metric: 'apartmentsBuilt', target: 1, xp: 400, diamonds: 40 },
  { id: 'ach_cottage', title: 'Pemilik Kos Terapung', desc: 'Bangun Kos Terapung pertama di Tepi Danau.', metric: 'cottagesOwned', target: 1, xp: 450, diamonds: 40 },
  { id: 'ach_rival', title: 'Penakluk Primadona', desc: 'Akuisisi Kos Primadona milik Koh Hendra di Level 40.', metric: 'rivalBoughtOut', target: 1, xp: 600, diamonds: 50 },
  { id: 'ach_pulau', title: 'Penguasa Pulau Wisata', desc: 'Mulai proyek pembangunan di Pulau Wisata (Level 50).', metric: 'pulauProjectsBuilt', target: 1, xp: 600, diamonds: 50 },
];

export const EVENT_CARDS = [
  {
    id: 'ev_sinetron_azab',
    icon: '🎬',
    title: 'Kos mau dipakai syuting sinetron azab',
    desc: 'Kru TV nawar mau syuting adegan "Azab Juragan Kos Pelit" di halaman depan selama sehari. Bayarannya lumayan, tapi agak bikin penghuni berisik.',
    choices: [
      { label: 'Boleh! Terima bayaran +Rp 2,5jt', cashDelta: 2_500_000, moodDelta: -4, repDelta: 2, xpDelta: 25, resultText: 'Syuting sukses besar! Kos kamu masuk TV dan kas langsung tebal.' },
      { label: 'Tolak demi ketenangan penghuni', cashDelta: 0, moodDelta: 5, repDelta: 3, xpDelta: 20, resultText: 'Penghuni salut karena kamu mengutamakan kenyamanan mereka.' },
    ],
  },
  {
    id: 'ev_listrik_pln',
    icon: '⚡',
    title: 'Pemadaman bergilir PLN 3 jam',
    desc: 'Gardu dekat perempatan sedang perbaikan. Penghuni kepanasan kalau listrik padam lama.',
    choices: [
      { label: 'Sewa genset darurat (-Rp 450rb)', cashDelta: -450_000, moodDelta: 4, repDelta: 2, xpDelta: 20, resultText: 'Lampu dan Wi-Fi tetap nyala, penghuni memuji gerak cepatmu!' },
      { label: 'Bagikan lilin & tunggu nyala', cashDelta: 0, moodDelta: -7, repDelta: -2, xpDelta: 10, resultText: 'Beberapa penghuni menggerutu kepanasan di grup WA kos.' },
    ],
  },
  {
    id: 'ev_kuliner_viral',
    icon: '🍜',
    title: 'Food vlogger mampir ke gang kos',
    desc: 'Vlogger kuliner terkenal lagi bikin konten di sekitar Universitas Nusantara dan melirik kosmu.',
    choices: [
      { label: 'Traktir kopi & ajak review (-Rp 300rb)', cashDelta: -300_000, moodDelta: 3, repDelta: 5, xpDelta: 30, resultText: 'Video review tembus ratusan ribu views! Reputasi kos meroket.' },
      { label: 'Senyum dan sapa ramah saja', cashDelta: 0, moodDelta: 1, repDelta: 1, xpDelta: 10, resultText: 'Vlogger tetap menyertakan sekilas tampak depan kosmu yang rapi.' },
    ],
  },
  {
    id: 'ev_pipa_bocor',
    icon: '🚰',
    title: 'Pipa tandon air rembes',
    desc: 'Air menetes di koridor lantai 1. Kalau dibiarkan bisa bikin lumut dan tagihan membengkak.',
    choices: [
      { label: 'Panggil tukang ledeng (-Rp 600rb)', cashDelta: -600_000, moodDelta: 3, repDelta: 2, cleanDelta: 8, xpDelta: 20, resultText: 'Pipa langsung beres dan aliran air kembali deras!' },
      { label: 'Tambal pakai lakban dulu', cashDelta: -50_000, moodDelta: -5, repDelta: -2, cleanDelta: -10, xpDelta: 5, resultText: 'Lakban cuma tahan sebentar, koridor jadi agak becek.' },
    ],
  },
  {
    id: 'ev_wisuda',
    icon: '🎓',
    title: 'Musim wisuda Universitas Nusantara',
    desc: 'Banyak keluarga mahasiswa mencari tempat menginap dan calon mahasiswa baru survei kos.',
    choices: [
      { label: 'Pasang spanduk ucapan selamat (-Rp 250rb)', cashDelta: -250_000, moodDelta: 4, repDelta: 4, spawnApplicants: 2, xpDelta: 25, resultText: 'Calon penghuni baru berdatangan melihat kos yang hangat dan ramah!' },
      { label: 'Biarkan mengalir saja', cashDelta: 0, moodDelta: 1, repDelta: 1, spawnApplicants: 1, xpDelta: 10, resultText: 'Ada satu calon penghuni baru yang kebetulan lewat dan tertarik.' },
    ],
  },
  {
    id: 'ev_kucing_nyasar',
    icon: '🐱',
    title: 'Anak kucing nyasar di teras kos',
    desc: 'Seekor anak kucing lucu mengeong di depan gerbang, penghuni kos langsung mengerubunginya.',
    choices: [
      { label: 'Belikan pakan & kandang kecil (-Rp 200rb)', cashDelta: -200_000, moodDelta: 6, repDelta: 2, xpDelta: 20, resultText: 'Suasana kos makin hangat! Penghuni senang sekali melihat kepedulianmu.' },
      { label: 'Titipkan ke shelter warga', cashDelta: 0, moodDelta: 1, repDelta: 1, xpDelta: 10, resultText: 'Kucing dirawat dengan aman di shelter terdekat.' },
    ],
  },
  {
    id: 'ev_kerja_bakti_rt',
    icon: '🧹',
    title: 'Undangan kerja bakti RT',
    desc: 'Pak RT mengajak pemilik kos dan warga sekitar membersihkan selokan menjelang musim hujan.',
    choices: [
      { label: 'Ikut & sumbang konsumsi (-Rp 350rb)', cashDelta: -350_000, moodDelta: 3, repDelta: 5, cleanDelta: 12, xpDelta: 25, resultText: 'Pak RT memuji kosmu sebagai kos teladan di kampung!' },
      { label: 'Kirim perwakilan saja', cashDelta: 0, moodDelta: 0, repDelta: 1, cleanDelta: 4, xpDelta: 10, resultText: 'Lingkungan sekitar jadi lebih bersih.' },
    ],
  },
  {
    id: 'ev_paket_nyasar',
    icon: '📦',
    title: 'Banjir paket belanja tanggal kembar',
    desc: 'Kurir bolak-balik mengantar puluhan paket penghuni kos sampai menumpuk di teras.',
    choices: [
      { label: 'Buatkan rak khusus paket (-Rp 300rb)', cashDelta: -300_000, moodDelta: 5, repDelta: 3, xpDelta: 20, resultText: 'Paket tertata rapi, kurir dan penghuni sama-sama senang!' },
      { label: 'Suruh penghuni ambil cepat di grup WA', cashDelta: 0, moodDelta: -2, repDelta: 0, xpDelta: 10, resultText: 'Teras kembali lega meski beberapa penghuni agak terburu-buru.' },
    ],
  },
  {
    id: 'ev_banjir_gang',
    icon: '🌧️',
    title: 'Hujan deras genangi ujung gang',
    desc: 'Hujan lebat bikin genangan di ujung jalan. Penghuni butuh bantuan agar motor aman.',
    choices: [
      { label: 'Beli pompa kecil & papan titian (-Rp 500rb)', cashDelta: -500_000, moodDelta: 6, repDelta: 4, xpDelta: 25, resultText: 'Halaman kos tetap kering! Reputasi kos melonjak di mata warga.' },
      { label: 'Tunggu air surut alami', cashDelta: 0, moodDelta: -5, repDelta: -2, cleanDelta: -8, xpDelta: 10, resultText: 'Beberapa sepatu penghuni basah saat pulang kerja.' },
    ],
  },
  {
    id: 'ev_maling_helm',
    icon: '🕵️',
    title: 'Isu maling helm di gang sebelah',
    desc: 'Warga melaporkan ada orang mencurigakan mondar-mandir di parkiran malam hari.',
    choices: [
      { label: 'Pasang lampu sorot tambahan (-Rp 400rb)', cashDelta: -400_000, moodDelta: 4, repDelta: 3, securityDelta: 6, xpDelta: 20, resultText: 'Parkiran terang benderang, keamanan meningkat drastis.' },
      { label: 'Ingatkan kunci ganda di grup WA', cashDelta: 0, moodDelta: -1, repDelta: 0, xpDelta: 10, resultText: 'Penghuni makin waspada menjaga kendaraan masing-masing.' },
    ],
  },
  {
    id: 'ev_arisan_kos',
    icon: '🎉',
    title: 'Malam keakraban & bakar jagung',
    desc: 'Penghuni mengusulkan acara kumpul santai akhir pekan di halaman kos.',
    choices: [
      { label: 'Sponsori jagung & minuman (-Rp 400rb)', cashDelta: -400_000, moodDelta: 8, repDelta: 4, xpDelta: 30, resultText: 'Semua penghuni makin akrab, risiko konflik turun jauh!' },
      { label: 'Izinkan dengan iuran mandiri', cashDelta: 0, moodDelta: 3, repDelta: 1, xpDelta: 15, resultText: 'Acara tetap seru dan meriah sampai pukul 10 malam.' },
    ],
  },
  {
    id: 'ev_subsidi_umkm',
    icon: '🏛️',
    title: 'Insentif UMKM & Kos Rapi',
    desc: 'Pemda memberi penghargaan untuk hunian sewa yang tertib dan bersih di area kampus.',
    choices: [
      { label: 'Klaim insentif (+Rp 1,5jt)', cashDelta: 1_500_000, moodDelta: 2, repDelta: 3, xpDelta: 30, resultText: 'Dana insentif cair dan sertifikat dipajang di ruang tamu!' },
      { label: 'Bagikan bonus traktiran penghuni (+Rp 500rb)', cashDelta: 500_000, moodDelta: 7, repDelta: 5, xpDelta: 35, resultText: 'Penghuni terharu dengan kebaikan juragan!' },
    ],
  },
  {
    id: 'ev_wifi_lemot',
    icon: '📡',
    title: 'Kabel internet tertimpa dahan pohon',
    desc: 'Jaringan internet melambat tepat saat banyak penghuni sedang rapat daring.',
    choices: [
      { label: 'Panggil teknisi ekspres (-Rp 350rb)', cashDelta: -350_000, moodDelta: 5, repDelta: 2, xpDelta: 20, resultText: 'Koneksi kembali ngebut dalam satu jam!' },
      { label: 'Tunggu antrean provider reguler', cashDelta: 0, moodDelta: -6, repDelta: -2, xpDelta: 10, resultText: 'Penghuni WFH terpaksa tethering pakai kuota pribadi.' },
    ],
  },
];

export const CHAT_TEMPLATES = {
  welcome: {
    text: 'Halo Pak/Bu Juragan! Saya baru masuk kamar {roomCode}. Tempatnya nyaman, izin titip pesan kalau ada info kos ya.',
    replies: [
      { label: 'Selamat datang! Betah-betah ya di sini', moodDelta: 6, repDelta: 1, cashDelta: 0, replyNote: 'Penghuni merasa disambut hangat!' },
      { label: 'Siap, jaga kebersihan dan ketertiban ya', moodDelta: 3, repDelta: 1, cashDelta: 0, replyNote: 'Penghuni siap mengikuti aturan kos.' },
      { label: 'Oke, jangan telat bayar sewa aja ya', moodDelta: -4, repDelta: -1, cashDelta: 0, replyNote: 'Penghuni agak kaget dengan balasan ketus.' },
    ],
  },
  facilityRequest: {
    text: 'Permisi Juragan, kamar {roomCode} asyik banget. Kalau nanti ada tambahan fasilitas atau upgrade, kabari ya!',
    replies: [
      { label: 'Siap, sudah masuk rencana upgrade bulan ini!', moodDelta: 5, repDelta: 1, cashDelta: 0, replyNote: 'Penghuni makin bersemangat tinggal lama.' },
      { label: 'Kasih diskon kecil Rp 100rb bulan ini', moodDelta: 9, repDelta: 2, cashDelta: -100_000, replyNote: 'Penghuni senang bukan main!' },
      { label: 'Pakai dulu yang ada sekarang ya', moodDelta: -2, repDelta: 0, cashDelta: 0, replyNote: 'Penghuni mengerti meski sedikit berharap.' },
    ],
  },
  compliment: {
    text: 'Juragan, teman kampus saya muji kos kita rapi dan adem banget! Boleh saya rekomendasikan kalau ada kamar kosong?',
    replies: [
      { label: 'Boleh banget! Makasih banyak promosinya', moodDelta: 5, repDelta: 3, cashDelta: 0, replyNote: 'Reputasi kos meningkat dari mulut ke mulut!' },
      { label: 'Wah keren, ini uang jajan Rp 150rb buat kamu', moodDelta: 10, repDelta: 4, cashDelta: -150_000, replyNote: 'Penghuni langsung posting story memuji kosmu!' },
      { label: 'Oke makasih infonya', moodDelta: 2, repDelta: 1, cashDelta: 0, replyNote: 'Penghuni tersenyum ramah.' },
    ],
  },
  maintenance: {
    text: 'Halo Juragan, kran air di kamar {roomCode} agak menetes. Bisa tolong dicek pas sempat?',
    replies: [
      { label: 'Langsung saya beresin hari ini! (-Rp 120rb)', moodDelta: 7, repDelta: 2, cashDelta: -120_000, conditionDelta: 12, replyNote: 'Masalah selesai cepat, kondisi kamar naik!' },
      { label: 'Nanti saya masukkan jadwal perbaikan ya', moodDelta: 2, repDelta: 0, cashDelta: 0, conditionDelta: 4, replyNote: 'Penghuni sabar menunggu giliran perbaikan.' },
      { label: 'Coba dikencangkan sendiri dulu ya', moodDelta: -6, repDelta: -2, cashDelta: 0, replyNote: 'Penghuni kecewa responnya lambat.' },
    ],
  },
};

export const TIPS_LIST = [
  { id: 'tip_1', title: 'Terima 2 pelamar awal dulu', body: 'Di hari pertama kamu sudah punya 3 kamar terbuka (101 sampai 103) dan 2 pelamar menunggu. Koin sewa akan muncul tiap 6 jam game!' },
  { id: 'tip_2', title: 'Upgrade fasilitas kamar & bersama langsung jadi', body: 'Upgrade perabot kamar, 9 fasilitas bersama non-lift, dan Warung Kopdes semuanya 100% instan tanpa perlu menunggu Tukang!' },
  { id: 'tip_3', title: 'Buka Warung Kopdes sejak Level 1', body: 'Dengan modal Rp 5jt kamu bisa langsung buka Warung Kopdes di Level 1, dapat 1 pak starter gratis tiap barang, dan langsung naik ke Level 2 (+Rp 200rb)!' },
  { id: 'tip_4', title: 'Manfaatkan Sinergi Lantai', body: 'Mengelompokkan profesi serumpun di satu lantai (misal 3 WFH/Freelancer = Lantai Startup) memberi bonus sewa dan mood otomatis!' },
  { id: 'tip_5', title: 'Hati-hati Pinjol & Judol', body: 'Pinjol berbunga 20%/bulan dan menurunkan reputasi. Gunakan Kredit Bank 1,5%/bulan (lunas cepat diskon 50% sisa bunga) untuk ekspansi sehat.' },
  { id: 'tip_6', title: 'Kelola Tim Staf & Penjaga Kos', body: 'Atur jumlah Tim CS & Tim Security (0-15) plus pelatihan level, serta rekrut Penjaga Kos untuk auto-pungut sewa dan rawat kamar!' },
];

export const TENANT_FIRST_NAMES = [
  'Budi', 'Siti', 'Rizky', 'Nadia', 'Dimas', 'Putri', 'Fajar', 'Ayu', 'Bagas', 'Laras',
  'Reza', 'Citra', 'Hendra', 'Dewi', 'Arif', 'Salsa', 'Bayu', 'Intan', 'Galih', 'Nisa',
  'Yoga', 'Wulan', 'Taufik', 'Mega', 'Andi', 'Rani', 'Ilham', 'Dinda', 'Farhan', 'Vina',
];

export const TENANT_LAST_NAMES = [
  'Santoso', 'Pratama', 'Wijaya', 'Lestari', 'Saputra', 'Rahmawati', 'Nugroho', 'Kusuma',
  'Hidayat', 'Pertiwi', 'Setiawan', 'Anggraini', 'Maulana', 'Puspita', 'Kurniawan', 'Utami',
];

export const CAMERA_TARGETS = [
  { id: 'seluruhPeta', label: 'Seluruh peta', icon: '🗺️', gx: -22.0, gy: 16.5, gz: 40, zoom: 0.30 },
  { id: 'overview', label: 'Blok A · Kos utama', icon: '🏠', mode: 'reset', gx: 10.5, gy: 2.5, gz: 280, zoom: 0.72 },
  { id: 'blokB', label: 'Blok B · Kos kedua', icon: '🏢', gx: 42.5, gy: 2.75, gz: 120, zoom: 0.78 },
  { id: 'perempatan', label: 'Perempatan', icon: '🚦', gx: -41.75, gy: 12.7, gz: 40, zoom: 0.88 },
  { id: 'blokC', label: 'Blok C · Kos ketiga', icon: '🏗️', gx: -60.0, gy: -3.5, gz: 120, zoom: 0.85 },
  { id: 'tepiDanau', label: 'Tepi Danau', icon: '⛵', gx: 28.65, gy: 27.9, gz: 16, zoom: 0.88 },
  { id: 'atap', label: 'Atap gedung', icon: '🌤️', gx: 9.7, gy: 2.5, gz: 590, zoom: 0.96 },
  { id: 'pulauWisata', label: 'Pulau Wisata', icon: '🏝️', gx: -18.0, gy: 52.0, gz: 60, zoom: 0.42 },
];

// Single-source-of-truth 1:1 PapiKos World Grid & Major Building Footprints (Sn(19.4))
export const WORLD_GRID_SPEC = {
  kosW: 19.4,
  stairW: 1.6,
  liftW: 1.4,
  sw0: 12.7,
  road0: 14.7,
  road1: 18.7,
  far1: 20.7,
  farEdge: 22.3,
  mainStart: -75.5,
  mainEnd: 54.4,
  H: {
    terrace: 2.1,
    frontD: 5.6,
    sideYardW: 8,
    commonsW: 7,
    plotW: 5.5,
    annexW: 12,
    sideW: 18,
    annexGap: 3.5,
    annexD: 4.5,
    alleyGy: -1.2,
    backGy0: -10.5,
    backGy1: -4.5,
    rowB0: -21,
    rowB1: -15,
    alley2Gy: -13.2,
  },
  Ze: {
    depth: 13,
    gap: 0.9,
    buildingW: 7,
    spacing: 3,
    endWidth: 13,
    blockW: 5,
    blockD: 4,
    blockGap: 1.6,
  },
  ls: {
    laneW: 3,
    gap: 0.5,
    margin: 1,
    innerLane0: -2.6,
    innerLane1: -0.8,
  },
  ct: {
    fromW: 1,
    width: 16.5,
    depth: 6.6,
    plotGap: 0.9,
    plotD: 5.2,
    pierW: 1.6,
    pierLen: 4.6,
    far: 72,
    view: 40,
    islandGy: 18.5,
    islandW: 9,
    islandD: 5,
  },
  ce: {
    rx: 56,
    ry: 18,
    gy: 40,
    bridgeW: 9,
    name: 'Pantai Indah Keluarga 2',
  },
  Pc: {
    parkW: 9.5,
    fieldW: 12,
    fieldPast: 1.5,
  },
  side: {
    walkA: [-30, -28],
    road: [-34, -30],
    walkB: [-36, -34],
    gy: [-22, 22.3],
  },
  corner: {
    gx0: -47,
    gx1: -36.5,
  },
  blokC: {
    gx0: -75.5,
    lane0: -50.5,
    lane1: -47.5,
    third: { gx0: -69.0, gx1: -51.0, gy0: -9.0, gy1: -4.5 },
  },
  lake: {
    gx0: 20.4,
    gx1: 36.9,
    gy0: 22.3,
    gy1: 28.9,
    pier0: 27.85,
    pier1: 29.45,
    plotGy0: 23.2,
    plotGy1: 28.4,
    smallIsland: { cx: 30.65, cy: 40.8, w: 9, d: 5 },
  },
  island: {
    cx: -40.5,
    cy: 62.3,
    rx: 56,
    ry: 18,
    bridgeGx: 4.5,
    bridgeW: 9,
    mall: { gx: -44.0, gy: 45.3, w: 9, d: 18, h: 190 },
    towers: [
      { id: 'tower_1', gx: -17.5, gy: 66.3 },
      { id: 'tower_2', gx: -66.5, gy: 59.3 },
      { id: 'tower_3', gx: -8.5, gy: 52.3 },
      { id: 'tower_4', gx: -77.5, gy: 71.3 },
    ],
  },
};

export const WORLD_MAJOR_FOOTPRINTS = {
  kos_utama: { gx0: 0.0, gx1: 21.0, gy0: 0.0, gy1: 5.6 },
  lahan_parkir: { gx0: 0.2, gx1: 20.8, gy0: 7.4, gy1: 12.35 },
  warung: { gx0: 22.0, gx1: 30.0, gy0: 0.0, gy1: 7.1 },
  kos_cabang: { gx0: 33.5, gx1: 51.5, gy0: 0.5, gy1: 5.0 },
  ruang_bersama: { gx0: -7.6, gx1: -0.6, gy0: 0.0, gy1: 6.7 },
  bioskop_foodcourt: { gx0: -24.8, gx1: -8.8, gy0: -0.4, gy1: 6.7 },
  kos_ketiga: { gx0: -69.0, gx1: -51.0, gy0: -9.0, gy1: -4.5 },
  rival_primadona: { gx0: -46.4, gx1: -37.0, gy0: -9.0, gy1: -4.8 },
  ruko_perempatan: { gx0: -46.7, gx1: -41.7, gy0: 7.8, gy1: 11.4 },
  warung_perempatan: { gx0: -41.5, gx1: -36.9, gy0: 8.2, gy1: 11.2 },
  gapura_blok_c: { gx0: -50.5, gx1: -47.5, gy0: 12.0, gy1: 12.65 },
  universitas_nusantara: { gx0: -20.85, gx1: -13.85, gy0: -10.5, gy1: -4.5 },
  masjid_al_ikhlas: { gx0: -9.75, gx1: -4.45, gy0: -10.5, gy1: -4.5 },
  taman_warga: { gx0: 10.4, gx1: 32.2, gy0: -10.4, gy1: -4.5 },
  bangunan_tua: { gx0: 32.9, gx1: 38.4, gy0: -10.0, gy1: -4.5 },
  sd_negeri_07: { gx0: 44.5, gx1: 50.6, gy0: -10.4, gy1: -4.5 },
  puskesmas: { gx0: 51.0, gx1: 54.1, gy0: -10.4, gy1: -4.5 },
  lapangan_olahraga: { gx0: 9.9, gx1: 21.9, gy0: -20.5, gy1: -15.1 },
  pulau_kecil: { gx0: 26.15, gx1: 35.15, gy0: 38.3, gy1: 43.3 },
  jembatan_pulau: { gx0: 0.0, gx1: 9.0, gy0: 20.7, gy1: 52.0 },
  mall_pulau: { gx0: -44.0, gx1: -35.0, gy0: 45.3, gy1: 63.3 },
  tower_1: { gx0: -20.7, gx1: -14.3, gy0: 63.1, gy1: 69.5 },
  tower_2: { gx0: -69.7, gx1: -63.3, gy0: 56.1, gy1: 62.5 },
  tower_3: { gx0: -11.7, gx1: -5.3, gy0: 49.1, gy1: 55.5 },
  tower_4: { gx0: -80.7, gx1: -74.3, gy0: 68.1, gy1: 74.5 },
};

// Pure shoreline curve kt(gx): flat-top smoothstep plateau across Tepi Danau peninsula gx in [20.4, 36.9]
export function shorelineGy(gx) {
  const base = 23.05 + Math.sin(gx * 0.14) * 0.35;
  const smooth = (t) => {
    const c = Math.max(0, Math.min(1, t));
    return c * c * (3 - 2 * c);
  };
  let factor = 0;
  if (gx >= 20.4 && gx <= 36.9) {
    factor = 1;
  } else if (gx > 17.4 && gx < 20.4) {
    factor = smooth((gx - 17.4) / 3.0);
  } else if (gx > 36.9 && gx < 39.9) {
    factor = smooth((39.9 - gx) / 3.0);
  }
  const plateau = 29.25 + Math.sin(gx * 0.14) * 0.08;
  return base + (plateau - base) * factor;
}
