import { useSyncExternalStore } from 'react';
import {
  ACHIEVEMENTS,
  AD_CAMPAIGNS,
  APARTMENT_CONVERSION,
  BANK_LOANS,
  CHAT_TEMPLATES,
  DAILY_LOGIN_REWARDS,
  EVENT_CARDS,
  FLOOR_BUILD_CONFIG,
  FLOOR_SYNERGIES,
  getScaledMissions,
  INITIAL_CONFIG,
  INSIDER_NEWS,
  INVESTMENTS,
  JOB_MAP,
  JOBS,
  LAKE_COTTAGES,
  LAND_LOTS,
  LEVEL_TITLES,
  LOT_BUSINESS_MAP,
  LOT_BUSINESS_MAX_LEVEL,
  LOT_BUSINESS_MAX_PER_TYPE,
  MEGA_FACILITIES,
  PETS,
  PINJOL_LOANS,
  PINJOL_MAX_TOTAL,
  PROFILE_FRAMES,
  PROFILE_TITLES,
  PROPERTIES_CATALOG,
  PULAU_TOWER_FLOOR_CONFIG,
  PULAU_WISATA_PROJECTS,
  RIVAL_CONFIG,
  ROOF_COLORS,
  ROOF_SHAPES,
  ROOM_FACILITIES,
  ROOM_FACILITY_MAP,
  ROOM_TIERS,
  SHARED_FACILITIES,
  SHARED_FACILITY_MAP,
  SIGNBOARDS,
  STAFF_TEAMS,
  STAIR_STYLES,
  TENANT_FIRST_NAMES,
  TENANT_LAST_NAMES,
  TIME_CONFIG,
  TRAIT_CONFLICTS,
  TRAIT_MAP,
  TRAITS,
  WALL_PAINT_MAP,
  WARUNG_KEEPER_SALARIES,
  WARUNG_OPEN_COST,
  WARUNG_PRODUCTS,
  WARUNG_TIERS,
  YARD_PROPS,
} from './data.js';
import {
  DIAMOND_TO_CASH_RATE,
  getCashToDiamondPack,
  getDiamondToCashPack,
  getInstantBoost,
  KOS_KETIGA_PURCHASE,
  PAKET_JURAGAN,
  RENAME_CARD_COST,
  validatePaketJuraganClaim,
} from './wallet.js';
import { bgm } from '../audio/bgm.js';
import { sfx } from '../audio/sfx.js';

const SAVE_STORAGE_PREFIX = 'papikos_sim_save_v4_';
const SAVE_SLOTS = ['autosave', 'slot-1', 'slot-2', 'slot-3'];

function getSafeStorage() {
  try {
    const storage = globalThis.localStorage;
    if (
      storage &&
      typeof storage.getItem === 'function' &&
      typeof storage.setItem === 'function' &&
      typeof storage.removeItem === 'function'
    ) {
      return storage;
    }
  } catch {
    // localStorage unavailable or blocked (e.g. private mode)
  }
  return null;
}

const REAL_SEC_PER_GAME_HOUR = TIME_CONFIG.msPerGameHour / 1000;

// ---------- Formatting Helpers ----------

export function formatClockDot(gameHour) {
  const normalized = ((Number(gameHour) || 0) % 24 + 24) % 24;
  const h = Math.floor(normalized);
  const m = Math.floor((normalized - h) * 60);
  return `${String(h).padStart(2, '0')}.${String(m).padStart(2, '0')}`;
}

export function formatRp(amount) {
  const num = Math.round(Number(amount) || 0);
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  return `${sign}Rp ${abs.toLocaleString('id-ID')}`;
}

export function formatShortRp(amount) {
  const num = Number(amount) || 0;
  const sign = num < 0 ? '-' : '';
  const abs = Math.abs(num);
  const dec = (v) => Number(v.toFixed(1)).toString().replace('.', ',');
  if (abs >= 1_000_000_000) {
    const v = abs / 1_000_000_000;
    const str = v >= 100 ? v.toFixed(0) : dec(v);
    return `${sign}Rp ${str}M`;
  }
  if (abs >= 1_000_000) {
    const v = abs / 1_000_000;
    const str = v >= 100 ? v.toFixed(0) : dec(v);
    return `${sign}Rp ${str}jt`;
  }
  if (abs >= 1_000) {
    const v = abs / 1_000;
    const str = v >= 10 ? v.toFixed(0) : dec(v);
    return `${sign}Rp ${str}rb`;
  }
  return `${sign}Rp ${Math.round(abs)}`;
}

// ---------- Exact Tukang Speedup Formula (Qa) ----------

export function getTukangSpeedupCost(remainingSec) {
  const mins = Math.ceil(Math.max(0, Number(remainingSec) || 0) / 60);
  if (mins <= 30) return Math.max(1, mins);
  return Math.max(30, Math.ceil(mins / 2));
}

// ---------- Pure Simulation Calculators ----------

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function getCompletedApartmentsCount(state) {
  return Object.values(state?.properties || {}).filter((p) => p?.owned && p?.isApartment).length;
}

export function computeKeeperSalary(state) {
  const apts = getCompletedApartmentsCount(state);
  return 2_500_000 + 1_000_000 * apts;
}

export function computeShopkeeperSalary(state) {
  const tier = Math.max(1, Math.min(WARUNG_KEEPER_SALARIES.length, Number(state?.warung?.tier) || 1));
  return WARUNG_KEEPER_SALARIES[tier - 1] || WARUNG_KEEPER_SALARIES[0];
}

export function computeRoomPoints(room) {
  if (!room || !room.facilities) return 0;
  let pts = 0;
  for (const fac of ROOM_FACILITIES) {
    const lv = Number(room.facilities[fac.id]) || 0;
    if (lv >= 1) {
      pts += fac.points;
      if (lv >= 3) pts += 1;
    }
  }
  return pts;
}

export function computeRoomTier(room) {
  const points = computeRoomPoints(room);
  let tier = ROOM_TIERS[0];
  for (const t of ROOM_TIERS) {
    if (points >= t.minPoints) tier = t;
  }
  return { ...tier, points };
}

export function computeRoomReferenceRent(room, property = null, state = null) {
  if (!room) return INITIAL_CONFIG.baseRent;
  let facRent = 0;
  for (const fac of ROOM_FACILITIES) {
    const lv = Number(room.facilities?.[fac.id]) || 0;
    for (let i = 0; i < Math.min(lv, fac.levels.length); i += 1) {
      facRent += fac.levels[i].rentBonus;
    }
  }
  const floorPremium = Math.max(0, (room.floor || 1) - 2) * FLOOR_BUILD_CONFIG.upperFloorRentBonusFlat;
  const base = INITIAL_CONFIG.baseRent + floorPremium + facRent;
  const aptMult = property?.isApartment ? APARTMENT_CONVERSION.rentMultiplier : 1.0;
  const hasLift = (state?.sharedFacilities?.lift || 0) >= 1;
  const liftMult = hasLift ? 1.05 : 1.0;

  let rentBoostPct = 0;
  if (state) {
    if (
      state.megaFacilities?.sky_pool &&
      state.skyPoolActive !== false &&
      (!property || property.id === 'kos_utama' || property.id === 'kos_cabang')
    ) {
      rentBoostPct += 0.05;
    }
    if (state.pulauProjects?.mall) {
      rentBoostPct += 0.05;
    }
    rentBoostPct += getCompletedApartmentsCount(state) * 0.05;

    let sharedLevels = 0;
    for (const sf of SHARED_FACILITIES) {
      if (sf.id === 'lift') continue;
      sharedLevels += Number(state.sharedFacilities?.[sf.id]) || 0;
    }
    rentBoostPct += Math.min(0.2, sharedLevels * 0.01);
  }

  return Math.round(base * aptMult * liftMult * (1 + rentBoostPct));
}

export function computePassiveBuffs(state) {
  let moodBonus = 0;
  let repBonus = 0;
  let securityBonus = 0;
  let rentBonusPct = 0;
  let cleanlinessBonus = 0;
  let applicantBonus = 0;

  // Shared facilities (9 non-lift + lift; lift's +5% rent is applied in computeRoomReferenceRent to avoid double-counting)
  for (const fac of SHARED_FACILITIES) {
    const lv = Number(state.sharedFacilities?.[fac.id]) || 0;
    if (lv >= 1 && fac.levels[lv - 1]) {
      const cfg = fac.levels[lv - 1];
      moodBonus += cfg.moodBonus || 0;
      repBonus += cfg.repBonus || 0;
      securityBonus += cfg.securityBonus || 0;
      if (fac.id !== 'lift') {
        rentBonusPct += cfg.rentBonusPct || 0;
      }
      cleanlinessBonus += cfg.cleanlinessBonus || 0;
      applicantBonus += cfg.applicantBonus || 0;
    }
  }

  // Mega facilities
  for (const mega of MEGA_FACILITIES) {
    if (state.megaFacilities?.[mega.id]) {
      moodBonus += mega.moodBonus || 0;
      repBonus += mega.repBonus || 0;
    }
  }

  // Yard decor (7 items)
  const activeProps = state.cosmetics?.activeYardProps || [];
  for (const prop of YARD_PROPS) {
    if (activeProps.includes(prop.id)) {
      moodBonus += prop.moodBonus || 0;
      repBonus += prop.repBonus || 0;
      securityBonus += prop.securityBonus || 0;
      rentBonusPct += prop.rentBonusPct || 0;
      cleanlinessBonus += prop.cleanlinessBonus || 0;
    }
  }

  // Pets (6 items)
  const activePets = state.cosmetics?.activePets || [];
  for (const pet of PETS) {
    if (activePets.includes(pet.id)) {
      moodBonus += pet.moodBonus || 0;
      repBonus += pet.repBonus || 0;
      securityBonus += pet.securityBonus || 0;
      rentBonusPct += pet.rentBonusPct || 0;
      cleanlinessBonus += pet.cleanlinessBonus || 0;
    }
  }

  // Profile Title
  if (state.cosmetics?.activeTitle) {
    const titleObj = PROFILE_TITLES.find((t) => t.id === state.cosmetics.activeTitle);
    if (titleObj) repBonus += titleObj.repBonus || 0;
  }

  // Staff teams
  const cleanerTeam = state.staffTeams?.cleaner;
  if (cleanerTeam && cleanerTeam.count > 0) {
    const lvCfg = STAFF_TEAMS.cleaner.levels[Math.max(0, (cleanerTeam.level || 1) - 1)] || STAFF_TEAMS.cleaner.levels[0];
    moodBonus += lvCfg.moodBonus || 3;
  }
  const guardTeam = state.staffTeams?.guard;
  if (guardTeam && guardTeam.count > 0) {
    const lvCfg = STAFF_TEAMS.guard.levels[Math.max(0, (guardTeam.level || 1) - 1)] || STAFF_TEAMS.guard.levels[0];
    securityBonus += Math.min(80, guardTeam.count * (lvCfg.securityPerPerson || 22));
  }

  // Paket Juragan
  if (state.isJuragan) {
    rentBonusPct += PAKET_JURAGAN.benefits.rentBonusPct;
  }

  return {
    moodBonus,
    repBonus,
    securityBonus,
    rentBonusPct,
    cleanlinessBonus,
    applicantBonus,
    hasPets: activePets.length > 0,
  };
}

export function computeFloorSynergies(property) {
  if (!property || !Array.isArray(property.rooms)) return {};
  const byFloor = {};
  for (const room of property.rooms) {
    if (!room.unlocked || !room.tenant) continue;
    if (!byFloor[room.floor]) byFloor[room.floor] = [];
    byFloor[room.floor].push(room.tenant);
  }

  const result = {};
  for (const [floorKey, tenants] of Object.entries(byFloor)) {
    const active = [];
    for (const syn of FLOOR_SYNERGIES) {
      if (syn.forbidNegative) {
        const hasNeg = tenants.some((t) =>
          (t.traits || []).some((tid) => TRAIT_MAP[tid]?.polarity === 'negative')
        );
        if (hasNeg) continue;
      }
      const matchCount = tenants.filter((t) => {
        const jobMatch = syn.matchJobs ? syn.matchJobs.includes(t.jobId) : false;
        const traitMatch = syn.matchTraits
          ? (t.traits || []).some((tid) => syn.matchTraits.includes(tid))
          : false;
        return jobMatch || traitMatch;
      }).length;

      if (matchCount >= syn.minCount) {
        active.push(syn);
      }
    }
    if (active.length > 0) {
      result[Number(floorKey)] = active;
    }
  }
  return result;
}

export function computeHappinessBreakdown(room, property, state) {
  if (!room || !room.tenant) return { score: 0, items: [] };
  const tenant = room.tenant;
  const job = JOB_MAP[tenant.jobId] || JOBS[0];
  const buffs = computePassiveBuffs(state);
  const refRent = computeRoomReferenceRent(room, property, state);
  const items = [{ label: 'Dasar kenyamanan', delta: 65 }];

  const ratio = room.rent / Math.max(1, refRent);
  const priceDelta = ratio <= 1.0 ? Math.round((1.0 - ratio) * 28) + 4 : -Math.round((ratio - 1.0) * 55);
  items.push({ label: ratio <= 1.0 ? 'Harga sewa bersahabat' : 'Harga sewa di atas pasar', delta: priceDelta });

  const condDelta = Math.round(((room.condition || 75) - 65) * 0.3);
  if (condDelta !== 0) items.push({ label: `Kondisi kamar (${Math.round(room.condition || 75)}%)`, delta: condDelta });

  const dirtDelta = -Math.round((room.dirty || 0) * 0.28);
  if (dirtDelta !== 0) items.push({ label: 'Kebersihan kamar', delta: dirtDelta });

  const cleanDelta = Math.round(((state.cleanliness || 80) - 65) * 0.18);
  if (cleanDelta !== 0) items.push({ label: `Kebersihan kos (${state.cleanliness})`, delta: cleanDelta });

  const secDelta = Math.round((computeEffectiveSecurity(state) - 20) * 0.12);
  if (secDelta !== 0) items.push({ label: 'Keamanan kos', delta: secDelta });

  let facMood = 0;
  for (const fac of ROOM_FACILITIES) {
    const lv = Number(room.facilities?.[fac.id]) || 0;
    for (let i = 0; i < Math.min(lv, fac.levels.length); i += 1) {
      facMood += fac.levels[i].moodBonus || 0;
    }
  }
  if (facMood > 0) items.push({ label: 'Fasilitas dalam kamar', delta: facMood });
  if (buffs.moodBonus > 0) items.push({ label: 'Fasilitas bersama, staf & halaman', delta: buffs.moodBonus });

  let needMult = 1.0;
  let traitDelta = 0;
  for (const tid of tenant.traits || []) {
    const tr = TRAIT_MAP[tid];
    if (!tr) continue;
    traitDelta += tr.moodMod || 0;
    if (tr.needPenaltyMult) needMult *= tr.needPenaltyMult;
    if (tid === 'petLover' && buffs.hasPets) {
      traitDelta += tr.petMoodBonus || 8;
    }
  }
  if (traitDelta !== 0) items.push({ label: 'Pengaruh sifat penghuni', delta: traitDelta });

  let needsDelta = 0;
  for (const needId of job.needs || []) {
    const hasRoomFac = (room.facilities?.[needId] || 0) >= 1;
    const hasSharedFac = (state.sharedFacilities?.[needId] || 0) >= 1;
    if (hasRoomFac || hasSharedFac) {
      needsDelta += 3;
    } else {
      needsDelta -= Math.round((job.needPenalty || 6) * needMult);
    }
  }
  if (needsDelta !== 0) items.push({ label: `Kebutuhan profesi ${job.name}`, delta: needsDelta });

  const floorRooms = (property?.rooms || []).filter(
    (r) => r.floor === room.floor && r.unlocked && r.tenant && r.id !== room.id
  );
  const hasGuard = (state.staffTeams?.guard?.count || 0) > 0 || Boolean(state.staff?.guard);
  const conflictDampen = hasGuard ? 0.5 : 1.0;
  let socialDelta = 0;
  for (const neighbor of floorRooms) {
    const nTraits = neighbor.tenant.traits || [];
    const neighborBehaved = (neighbor.tenant.behavedDays || 0) > 0;
    if (nTraits.includes('friendly')) socialDelta += 3;
    if (nTraits.includes('noisy') && !neighborBehaved) socialDelta -= Math.round(3 * conflictDampen);
    if (!neighborBehaved && (tenant.behavedDays || 0) <= 0) {
      for (const [a, b] of TRAIT_CONFLICTS) {
        const conflictA = (tenant.traits || []).includes(a) && nTraits.includes(b);
        const conflictB = (tenant.traits || []).includes(b) && nTraits.includes(a);
        if (conflictA || conflictB) {
          socialDelta -= Math.round(7 * conflictDampen);
        }
      }
    }
  }
  if (socialDelta !== 0) items.push({ label: 'Interaksi tetangga satu lantai', delta: socialDelta });

  const floorSynergies = computeFloorSynergies(property)[room.floor] || [];
  let synDelta = 0;
  for (const syn of floorSynergies) {
    synDelta += syn.moodBonus || 0;
  }
  if (synDelta > 0) {
    items.push({ label: `Sinergi lantai (${floorSynergies.map((s) => s.name).join(', ')})`, delta: synDelta });
  }

  if (room.breakdown) items.push({ label: `Kerusakan aktif (${room.breakdown.label})`, delta: -14 });

  // Timed mood buffs (upgrade +6/14d, move +3/7d, SP -4/-8/-12 14d, hard collect -15/14d)
  for (const buff of tenant.moodBuffs || []) {
    if ((buff.daysRemaining || 0) > 0 && buff.delta !== 0) {
      items.push({ label: `${buff.label} (${buff.daysRemaining}h)`, delta: buff.delta });
    }
  }

  if (tenant.moodOffset) items.push({ label: 'Efek obrolan & kejadian', delta: tenant.moodOffset });

  const total = items.reduce((sum, it) => sum + it.delta, 0);
  return { score: clamp(Math.round(total), 0, 100), items };
}

export function computeTenantHappiness(room, property, state) {
  return computeHappinessBreakdown(room, property, state).score;
}

export function computeCrisisTax(level, taxableProfit) {
  if ((level || 1) < INITIAL_CONFIG.taxStartLevel) return 0;
  if (!taxableProfit || taxableProfit <= INITIAL_CONFIG.taxThreshold) return 0;

  let tax = 0;
  let prevCap = INITIAL_CONFIG.taxThreshold;
  for (const bracket of INITIAL_CONFIG.taxBrackets) {
    if (taxableProfit <= prevCap) break;
    const slice = Math.min(taxableProfit, bracket.upTo) - prevCap;
    if (slice > 0) {
      tax += slice * bracket.rate;
    }
    prevCap = bracket.upTo;
  }
  return Math.round(tax);
}

export function computeMonthlyBillsBreakdown(state) {
  let baseUtility = 0;
  let pbb = 0;
  let buildingMaintenance = 0;
  let tenantUtility = 0;
  let facilityPower = 0;

  const props = Object.values(state.properties || {});
  for (const prop of props) {
    if (!prop.owned) continue;
    const unlockedRooms = (prop.rooms || []).filter((r) => r.unlocked);
    baseUtility += INITIAL_CONFIG.basePropertyBill;
    pbb += Math.round(INITIAL_CONFIG.pbbBaseValue * INITIAL_CONFIG.pbbRate);
    buildingMaintenance += unlockedRooms.length * INITIAL_CONFIG.perUnlockedRoomBill;

    for (const room of unlockedRooms) {
      if (room.tenant) {
        tenantUtility += INITIAL_CONFIG.perTenantUtilityBill;
      }
      for (const fac of ROOM_FACILITIES) {
        const lv = Number(room.facilities?.[fac.id]) || 0;
        if (lv >= 1 && fac.powerBill > 0) {
          facilityPower += Math.round(fac.powerBill * (1 + (lv - 1) * 0.15));
        }
      }
    }
  }

  let sharedUpkeep = 0;
  for (const fac of SHARED_FACILITIES) {
    const lv = Number(state.sharedFacilities?.[fac.id]) || 0;
    if (lv >= 1 && fac.levels[lv - 1]) {
      sharedUpkeep += fac.levels[lv - 1].upkeep || 0;
    }
  }

  // Staff salaries (Teams + Penjaga Kos + Penjaga Toko)
  let staffSalaries = 0;
  const cleanerTeam = state.staffTeams?.cleaner;
  if (cleanerTeam && cleanerTeam.count > 0) {
    const lvCfg = STAFF_TEAMS.cleaner.levels[Math.max(0, (cleanerTeam.level || 1) - 1)] || STAFF_TEAMS.cleaner.levels[0];
    staffSalaries += cleanerTeam.count * lvCfg.salary;
  }
  const guardTeam = state.staffTeams?.guard;
  if (guardTeam && guardTeam.count > 0) {
    const lvCfg = STAFF_TEAMS.guard.levels[Math.max(0, (guardTeam.level || 1) - 1)] || STAFF_TEAMS.guard.levels[0];
    staffSalaries += guardTeam.count * lvCfg.salary;
  }
  if (state.staff?.keeper || state.staff?.mandor) {
    staffSalaries += computeKeeperSalary(state);
  }
  if (state.warung?.opened && (state.warung?.keeperHired || state.staff?.shopkeeper)) {
    staffSalaries += computeShopkeeperSalary(state);
  }

  const yearsElapsed = Math.floor((Math.max(1, state.month || 1) - 1) / 12);
  const inflationMult = Math.pow(1 + INITIAL_CONFIG.inflationRatePerYear, yearsElapsed);

  const operatingSubtotal = Math.round(
    (baseUtility + pbb + buildingMaintenance + tenantUtility + facilityPower + sharedUpkeep) * inflationMult
  );
  const total = operatingSubtotal + staffSalaries;

  return {
    baseUtility,
    pbb,
    buildingMaintenance,
    tenantUtility,
    facilityPower,
    sharedUpkeep,
    staffSalaries,
    inflationMult,
    total,
  };
}

export function computeMonthlyBills(state) {
  return computeMonthlyBillsBreakdown(state).total;
}

export function computeMonthlyLoanInstallments(state) {
  let total = 0;
  for (const loan of state.loans || []) {
    if (loan.remainingMonths > 0) {
      total += loan.monthlyPayment;
    }
  }
  return Math.round(total);
}

export function computeLotMonthlyIncome(lot) {
  if (!lot || !lot.owned || !lot.businessId) return 0;
  const biz = LOT_BUSINESS_MAP[lot.businessId];
  if (!biz) return 0;
  const lvMult = 1 + (Math.max(1, lot.level || 1) - 1) * 0.45;
  return Math.round((biz.monthlyIncome || biz.baseIncomePer6h * 120) * (lot.mult || 1) * lvMult);
}

export function computeEffectiveRoomRent(room, property, state) {
  if (!room || !room.tenant) return 0;
  const buffs = computePassiveBuffs(state);
  const floorSynergies = computeFloorSynergies(property)[room.floor] || [];
  let synergyBonusPct = 0;
  for (const syn of floorSynergies) {
    synergyBonusPct += syn.rentBonusPct || 0;
  }
  const boostMult = (state.bonus2xHoursRemaining || 0) > 0 ? 2.0 : 1.0;
  const vvipMult = room.tenant.isVvip && (room.tenant.vvipDaysLeft || 0) > 0 ? 3.0 : 1.0;
  return Math.round(room.rent * (1 + buffs.rentBonusPct + synergyBonusPct) * boostMult * vvipMult);
}

export function computePulauTowerMonthlyIncome(proj, state) {
  if (!proj) return 0;
  if (proj.kind !== 'tower') return proj.monthlyIncome || 0;
  const floors = Math.max(1, Number(state.pulauTowerFloors?.[proj.id]) || 1);
  const maxRooms = floors * PULAU_TOWER_FLOOR_CONFIG.roomsPerFloor;
  const starterRooms = floors * 2;
  const rawRooms = Number(state.pulauTowerUnlockedRooms?.[proj.id]);
  const unlockedRooms = Number.isFinite(rawRooms) && rawRooms > 0 ? Math.min(maxRooms, rawRooms) : starterRooms;
  const perRoomIncome = Math.round(
    PULAU_TOWER_FLOOR_CONFIG.monthlyIncomePerFloor / PULAU_TOWER_FLOOR_CONFIG.roomsPerFloor
  );
  const extraRooms = Math.max(0, unlockedRooms - starterRooms);
  return (
    proj.monthlyIncome +
    (floors - 1) * PULAU_TOWER_FLOOR_CONFIG.monthlyIncomePerFloor +
    extraRooms * perRoomIncome
  );
}

export function computeMonthlyProjection(state) {
  let rentIncome = 0;
  for (const prop of Object.values(state.properties || {})) {
    if (!prop.owned) continue;
    for (const room of prop.rooms || []) {
      if (room.unlocked && room.tenant) {
        rentIncome += computeEffectiveRoomRent(room, prop, state);
      }
    }
  }

  // Warung estimate (monthly = 30 days)
  let warungEstimate = 0;
  if (state.warung?.opened && state.warung.tier > 0) {
    const tierCfg = WARUNG_TIERS[state.warung.tier - 1];
    const tenantsCount = countTotalOccupiedRooms(state);
    const footTraffic = 4 + tenantsCount * 1.4;
    warungEstimate = Math.round(footTraffic * (tierCfg?.demandMult || 1) * 18_000 * 30);
  }

  // Kavling estimate
  let lotEstimate = 0;
  for (const lot of state.landLots || []) {
    if (lot.owned && lot.businessId) {
      lotEstimate += computeLotMonthlyIncome(lot);
    }
  }

  // Mega facilities, cottages, pulau wisata, rival buyout
  let passivePropertyIncome = 0;
  if (state.megaFacilities?.bioskop_foodcourt) {
    const bioskop = MEGA_FACILITIES.find((m) => m.id === 'bioskop_foodcourt');
    if (bioskop) passivePropertyIncome += bioskop.monthlyIncome;
  }
  for (const cot of LAKE_COTTAGES) {
    const cotState = state.lakeCottages?.[cot.id];
    if (cotState) {
      const unlockedCottageRooms = typeof cotState === 'object' ? (cotState.unlockedRooms ?? 2) : cot.rooms;
      passivePropertyIncome += unlockedCottageRooms * cot.rentPerRoom;
    }
  }
  for (const proj of PULAU_WISATA_PROJECTS) {
    if (state.pulauProjects?.[proj.id]) {
      passivePropertyIncome += computePulauTowerMonthlyIncome(proj, state);
    }
  }
  if (state.rival?.buyoutOwned) {
    passivePropertyIncome += RIVAL_CONFIG.monthlyIncomeAfterBuyout;
  }

  const grossIncome = rentIncome + warungEstimate + lotEstimate + passivePropertyIncome;
  const bills = computeMonthlyBills(state);
  const loanInstallments = computeMonthlyLoanInstallments(state);
  const tax = computeCrisisTax(state.level, grossIncome - bills);
  const netProfit = grossIncome - bills - loanInstallments - tax;

  return {
    rentIncome,
    warungEstimate,
    lotEstimate,
    passivePropertyIncome,
    grossIncome,
    bills,
    loanInstallments,
    tax,
    netProfit,
  };
}

export function computeReputationTarget(state) {
  const buffs = computePassiveBuffs(state);
  let totalMood = 0;
  let tenantCount = 0;

  for (const prop of Object.values(state.properties || {})) {
    if (!prop.owned) continue;
    for (const room of prop.rooms || []) {
      if (room.unlocked && room.tenant) {
        totalMood += computeTenantHappiness(room, prop, state);
        tenantCount += 1;
      }
    }
  }

  if (tenantCount === 0) {
    return clamp(Math.round(35 + buffs.repBonus + (state.cleanliness - 80) * 0.15), 10, 100);
  }

  const avgMood = totalMood / tenantCount;
  const cleanFactor = ((state.cleanliness || 80) - 50) * 0.25;
  const secFactor = (computeEffectiveSecurity(state) - 20) * 0.15;
  const pinjolCount = (state.loans || []).filter((l) => l.isPinjol && l.remainingMonths > 0).length;

  return clamp(
    Math.round(avgMood * 0.65 + 15 + buffs.repBonus + cleanFactor + secFactor - pinjolCount * 5),
    5,
    100
  );
}

export function computeReputationFactors(state) {
  const buffs = computePassiveBuffs(state);
  let totalMood = 0;
  let tenantCount = 0;

  for (const prop of Object.values(state.properties || {})) {
    if (!prop.owned) continue;
    for (const room of prop.rooms || []) {
      if (room.unlocked && room.tenant) {
        totalMood += computeTenantHappiness(room, prop, state);
        tenantCount += 1;
      }
    }
  }

  const target = computeReputationTarget(state);
  const factors = [];
  if (tenantCount === 0) {
    factors.push({ label: 'Dasar kos baru (belum berpenghuni)', delta: 35 });
    const cleanDelta = Math.round((state.cleanliness - 80) * 0.15);
    factors.push({ label: `Kebersihan gedung (${state.cleanliness}/100)`, delta: cleanDelta });
    if (buffs.repBonus > 0) {
      factors.push({ label: 'Bonus fasilitas, dekorasi & gelar', delta: buffs.repBonus });
    }
  } else {
    const avgMood = Math.round(totalMood / tenantCount);
    factors.push({ label: `Rata-rata senang ${tenantCount} penghuni (${avgMood}%)`, delta: Math.round(avgMood * 0.65 + 15) });
    factors.push({ label: `Kebersihan (${state.cleanliness}/100)`, delta: Math.round(((state.cleanliness || 80) - 50) * 0.25) });
    const sec = computeEffectiveSecurity(state);
    factors.push({ label: `Keamanan (${sec}/100)`, delta: Math.round((sec - 20) * 0.15) });
    if (buffs.repBonus > 0) {
      factors.push({ label: 'Fasilitas bersama, dekorasi & gelar', delta: buffs.repBonus });
    }
    const pinjolCount = (state.loans || []).filter((l) => l.isPinjol && l.remainingMonths > 0).length;
    if (pinjolCount > 0) {
      factors.push({ label: `Penalti Pinjol aktif (${pinjolCount})`, delta: -pinjolCount * 5 });
    }
  }

  return {
    current: state.reputation,
    target,
    direction: target > state.reputation ? 'up' : target < state.reputation ? 'down' : 'flat',
    factors,
  };
}

export function calculateNetWorth(state) {
  let assetValue = INITIAL_CONFIG.baseBuildingAssetValue;

  for (const prop of Object.values(state.properties || {})) {
    if (!prop.owned) continue;
    const cat = PROPERTIES_CATALOG.find((p) => p.id === prop.id);
    if (cat && cat.buyCost > 0) {
      assetValue += Math.round(cat.buyCost * 0.85);
    }
    if (prop.id === 'kos_cabang' && prop.renovated) {
      assetValue += Math.round((cat?.renovateCost || 90_000_000) * 0.8);
    }
    if (prop.isApartment) {
      assetValue += Math.round(APARTMENT_CONVERSION.cost * 0.8);
    }
    const baseFloors = cat ? cat.initialFloors : 1;
    const floorMult = prop.id === 'kos_utama' ? 1 : FLOOR_BUILD_CONFIG.sideFloorCostMultiplier;
    for (let fl = baseFloors + 1; fl <= (prop.floors || 1); fl += 1) {
      const fCfg = FLOOR_BUILD_CONFIG.costByFloor[fl];
      if (fCfg) assetValue += Math.round(fCfg.cost * floorMult * 0.75);
    }
    const initialUnlocked =
      prop.id === 'kos_cabang' && prop.renovated
        ? (cat?.renovatedUnlockedRooms || 6)
        : (cat ? cat.initialUnlockedRooms : 3);
    const extraUnlocked = Math.max(0, (prop.rooms || []).filter((r) => r.unlocked).length - initialUnlocked);
    assetValue += Math.round(extraUnlocked * 2_800_000 * 0.7);

    for (const room of prop.rooms || []) {
      for (const fac of ROOM_FACILITIES) {
        const lv = Number(room.facilities?.[fac.id]) || 0;
        for (let i = 0; i < Math.min(lv, fac.levels.length); i += 1) {
          assetValue += Math.round(fac.levels[i].cost * 0.65);
        }
      }
    }
  }

  for (const fac of SHARED_FACILITIES) {
    const lv = Number(state.sharedFacilities?.[fac.id]) || 0;
    for (let i = 0; i < Math.min(lv, fac.levels.length); i += 1) {
      assetValue += Math.round(fac.levels[i].cost * 0.65);
    }
  }

  for (const mega of MEGA_FACILITIES) {
    if (state.megaFacilities?.[mega.id]) assetValue += Math.round(mega.cost * 0.85);
  }

  if (state.warung?.opened) {
    assetValue += Math.round(WARUNG_OPEN_COST * 0.75);
    for (let i = 1; i < (state.warung.tier || 1); i += 1) {
      assetValue += Math.round((WARUNG_TIERS[i]?.cost || 0) * 0.75);
    }
  }

  for (const lot of state.landLots || []) {
    if (lot.owned) {
      assetValue += Math.round(lot.price * 0.9);
      if (lot.businessId && LOT_BUSINESS_MAP[lot.businessId]) {
        assetValue += Math.round(LOT_BUSINESS_MAP[lot.businessId].buildCost * 0.8 * Math.max(1, lot.level || 1));
      }
    }
  }

  for (const cot of LAKE_COTTAGES) {
    if (state.lakeCottages?.[cot.id]) assetValue += Math.round(cot.cost * 0.85);
  }

  for (const proj of PULAU_WISATA_PROJECTS) {
    if (state.pulauProjects?.[proj.id]) {
      assetValue += Math.round(proj.cost * 0.85);
      if (proj.kind === 'tower') {
        const extraFloors = Math.max(0, (Number(state.pulauTowerFloors?.[proj.id]) || 1) - 1);
        assetValue += Math.round(extraFloors * PULAU_TOWER_FLOOR_CONFIG.cost * 0.8);
      }
    }
  }

  if (state.rival?.buyoutOwned) {
    assetValue += Math.round(RIVAL_CONFIG.buyoutCost * 0.85);
  }

  let investmentValue = 0;
  for (const inv of INVESTMENTS) {
    const units = Number(state.investments?.holdings?.[inv.id]?.units) || 0;
    const price = Number(state.investments?.prices?.[inv.id]) || inv.basePrice;
    investmentValue += units * price;
  }

  let debt = 0;
  for (const loan of state.loans || []) {
    debt += Math.max(0, loan.remainingBalance || 0);
  }

  return Math.round((state.cash || 0) + assetValue + investmentValue - debt);
}

export function countTotalOccupiedRooms(state) {
  let count = 0;
  for (const prop of Object.values(state.properties || {})) {
    if (!prop.owned) continue;
    for (const room of prop.rooms || []) {
      if (room.unlocked && room.tenant) count += 1;
    }
  }
  return count;
}

export function countTotalUnlockedRooms(state) {
  let count = 0;
  for (const prop of Object.values(state.properties || {})) {
    if (!prop.owned) continue;
    for (const room of prop.rooms || []) {
      if (room.unlocked) count += 1;
    }
  }
  return count;
}

export function computeEffectiveSecurity(state) {
  const buffs = computePassiveBuffs(state);
  return clamp(Math.round((state.security || INITIAL_CONFIG.initialSecurity) + buffs.securityBonus), 0, 100);
}

export function computeTheftRiskPct(state) {
  const occupied = countTotalOccupiedRooms(state);
  if (occupied === 0) return 0;
  const sec = computeEffectiveSecurity(state);
  return clamp(Math.round(Math.max(0, 42 - sec * 0.55)), 0, 45);
}

// ---------- Generators ----------

function emptyRoomFacilities() {
  return {
    goodBed: 0,
    wardrobe: 0,
    desk: 0,
    ac: 0,
    ensuite: 0,
    tv: 0,
    fridge: 0,
  };
}

function createFloorRooms(floorNumber, unlockedCount = 0, roomPrefix = '', costMultiplier = 1) {
  const unlockCfg = FLOOR_BUILD_CONFIG.roomUnlockCostByFloor[floorNumber] || { cost: 3_000_000, buildMinutes: 1 };
  const rooms = [];
  for (let slot = 1; slot <= INITIAL_CONFIG.roomsPerFloor; slot += 1) {
    const code = `${roomPrefix}${floorNumber}0${slot}`;
    const unlocked = slot <= unlockedCount;
    rooms.push({
      id: `r_${code}`,
      code,
      floor: floorNumber,
      slot,
      unlocked,
      condition: unlocked ? INITIAL_CONFIG.unlockedCondition : INITIAL_CONFIG.lockedCondition,
      dirty: 0,
      rent: INITIAL_CONFIG.baseRent,
      accrued: 0,
      unlockCost: unlockCfg.cost * costMultiplier,
      unlockMinutes: unlockCfg.buildMinutes,
      unlockHours: Number(((unlockCfg.buildMinutes * 60) / REAL_SEC_PER_GAME_HOUR).toFixed(2)),
      facilities: emptyRoomFacilities(),
      tenant: null,
      breakdown: null,
    });
  }
  return rooms;
}

const AVATAR_COLORS = ['#ef4444', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6', '#ec4899', '#14b8a6', '#f97316'];

function pickWeightedJob(rng, qualityBoost = 0) {
  const weighted = JOBS.map((j) => ({
    job: j,
    w: j.weight * (1 + qualityBoost * (j.preferredTier >= 1 ? 1.4 : -0.3)),
  }));
  const total = weighted.reduce((acc, x) => acc + Math.max(1, x.w), 0);
  let r = rng() * total;
  for (const item of weighted) {
    r -= Math.max(1, item.w);
    if (r <= 0) return item.job;
  }
  return JOBS[0];
}

function generateApplicant(rng, idSeq, qualityBoost = 0) {
  const job = pickWeightedJob(rng, qualityBoost);
  const first = TENANT_FIRST_NAMES[Math.floor(rng() * TENANT_FIRST_NAMES.length)];
  const last = TENANT_LAST_NAMES[Math.floor(rng() * TENANT_LAST_NAMES.length)];
  const budgetRange = job.budgetMax - job.budgetMin;
  const budgetRaw = job.budgetMin + rng() * budgetRange * (1 + qualityBoost * 0.15);
  const maxRent = Math.round(budgetRaw / 50_000) * 50_000;

  const traits = [...(job.forcedTraits || [])];
  const traitTarget = rng() < 0.55 ? 2 : 1;
  let guard = 0;
  while (traits.length < traitTarget && guard < 16) {
    guard += 1;
    const candidate = TRAITS[Math.floor(rng() * TRAITS.length)];
    if (traits.includes(candidate.id)) continue;
    if (qualityBoost > 0.25 && candidate.polarity === 'negative' && rng() < 0.6) continue;
    traits.push(candidate.id);
  }

  return {
    id: `app_${idSeq}`,
    name: `${first} ${last}`,
    jobId: job.id,
    jobName: job.name,
    jobIcon: job.icon,
    maxRent,
    budget: maxRent,
    preferredTier: job.preferredTier,
    traits,
    avatarColor: AVATAR_COLORS[idSeq % AVATAR_COLORS.length],
    patienceHours: 48,
    maxPatienceHours: 48,
    rgbWindow: Boolean(job.rgbWindow || traits.includes('gamer')),
  };
}

function addOrReplaceMoodBuff(tenant, id, label, delta, daysRemaining) {
  const current = Array.isArray(tenant.moodBuffs) ? tenant.moodBuffs : [];
  const filtered = current.filter((b) => b.id !== id);
  tenant.moodBuffs = [...filtered, { id, label, delta, daysRemaining }];
}

function createInitialInvestments() {
  const prices = {};
  const holdings = {};
  const history = {};
  for (const inv of INVESTMENTS) {
    prices[inv.id] = inv.basePrice;
    holdings[inv.id] = { units: 0, avgCost: 0 };
    history[inv.id] = [inv.basePrice];
  }
  return {
    prices,
    holdings,
    history,
    activeNews: INSIDER_NEWS[0],
  };
}

function createInitialState(seed = 42) {
  let s = seed;
  const seededRng = () => {
    s = (s * 1664525 + 1013904223) % 4294967296;
    return s / 4294967296;
  };

  const initialApplicants = [];
  for (let i = 1; i <= INITIAL_CONFIG.initialApplicants; i += 1) {
    initialApplicants.push(generateApplicant(seededRng, i, 0.1));
  }

  const warungStock = {};
  for (const p of WARUNG_PRODUCTS) {
    warungStock[p.id] = 0;
  }

  return {
    version: 4,
    phase: 'intro',
    comicPage: 0,
    kosName: 'Kos Sejahtera',
    ownerName: 'Papi Budi',
    month: 1,
    day: 1,
    gameHour: TIME_CONFIG.dayStartHour,
    totalGameHours: 0,
    isNight: false,
    weather: 'cerah',
    speed: 1,
    visualHD: true,
    cameraTarget: 'overview',
    cameraNonce: 0,
    radioChannel: 'classic',
    cash: INITIAL_CONFIG.cash,
    diamonds: 0,
    renameCards: 0,
    reputation: INITIAL_CONFIG.reputation,
    reputationTrend: 'down',
    level: 1,
    xp: 0,
    pendingLevelUps: [],
    isJuragan: false,
    isVip: false,
    juraganUnlockedVia: null,
    cleanliness: INITIAL_CONFIG.initialCleanliness,
    security: INITIAL_CONFIG.initialSecurity,
    tukangSlots: INITIAL_CONFIG.tukangBaseSlots,
    tukangLv10Granted: false,
    tukangExtraBought: 0,
    tukangQueue: [],
    bonus2xHoursRemaining: INITIAL_CONFIG.bonus2xDefaultHours,
    rivalShieldDays: 0,
    kerjaBaktiCooldownDays: 0,
    skyPoolActive: true,
    registrationOpen: true,
    activePropertyId: 'kos_utama',
    properties: {
      kos_utama: {
        id: 'kos_utama',
        name: 'Kos Utama',
        owned: true,
        renovated: true,
        floors: 1,
        maxFloors: FLOOR_BUILD_CONFIG.maxStandardFloors,
        isApartment: false,
        rentMultiplier: 1.0,
        wallPaint: 'mint',
        stairStyle: 'beton',
        roofColor: 'putih',
        roofShape: 'datar',
        signboard: 'kuning',
        rooms: createFloorRooms(1, INITIAL_CONFIG.unlockedRooms, '', 1),
      },
      kos_cabang: {
        id: 'kos_cabang',
        name: 'Kos Kedua (Blok B)',
        owned: false,
        renovated: false,
        floors: 0,
        maxFloors: 4,
        isApartment: false,
        rentMultiplier: 1.0,
        wallPaint: 'mint',
        stairStyle: 'beton',
        roofColor: 'putih',
        roofShape: 'datar',
        signboard: 'kuning',
        rooms: [],
      },
      kos_ketiga: {
        id: 'kos_ketiga',
        name: 'Kos Ketiga (Blok C)',
        owned: false,
        renovated: false,
        floors: 0,
        maxFloors: 4,
        isApartment: false,
        rentMultiplier: 1.0,
        wallPaint: 'mint',
        stairStyle: 'beton',
        roofColor: 'putih',
        roofShape: 'datar',
        signboard: 'kuning',
        rooms: [],
      },
    },
    applicants: initialApplicants,
    applicantSeq: INITIAL_CONFIG.initialApplicants + 1,
    sharedFacilities: Object.fromEntries(SHARED_FACILITIES.map((f) => [f.id, 0])),
    megaFacilities: {},
    staffTeams: {
      cleaner: { count: 0, level: 1 },
      guard: { count: 0, level: 1 },
    },
    staff: { cleaner: false, guard: false, keeper: false, mandor: false, shopkeeper: false },
    keeperRepairThreshold: INITIAL_CONFIG.defaultKeeperThreshold,
    keeperCollectMode: 'auto',
    likedNpcIds: [],
    lastRentAdjustments: [],
    warung: {
      opened: false,
      tier: 0,
      keeperHired: false,
      autoRestock: true,
      stock: warungStock,
      todayRevenue: 0,
      monthRevenue: 0,
      totalRevenue: 0,
    },
    landLots: LAND_LOTS.map((l) => ({
      ...l,
      owned: false,
      businessId: null,
      level: 0,
      investedCost: 0,
      mortgaged: false,
      accrued: 0,
      pendingIncome: 0,
    })),
    lakeCottages: {},
    pulauProjects: {},
    pulauTowerFloors: {},
    pulauTowerUnlockedRooms: {},
    rival: {
      active: false,
      buyoutOwned: false,
      ownerName: RIVAL_CONFIG.ownerName,
      kosName: RIVAL_CONFIG.kosName,
    },
    loans: [],
    investments: createInitialInvestments(),
    casino: {
      fairMode: false,
      totalBet: 0,
      totalWon: 0,
      lastResult: null,
    },
    cosmetics: {
      ownedPaints: ['mint'],
      ownedStairs: ['beton'],
      ownedRoofColors: ['putih'],
      ownedRoofShapes: ['datar'],
      ownedSignboards: ['kuning'],
      ownedYardProps: [],
      activeYardProps: [],
      ownedPets: [],
      activePets: [],
      ownedFrames: ['classic'],
      activeFrame: 'classic',
      ownedTitles: [],
      activeTitle: null,
    },
    moneyDrops: [],
    chats: [],
    eventQueue: [],
    dailyLogin: {
      streak: 0,
      lastClaimedDay: 0,
    },
    missions: {
      claimed: [],
      chestsClaimed: [],
      stats: {
        tenantsAccepted: 0,
        roomsMaintained: 0,
        dropsCollected: 0,
        roomUpgrades: 0,
        chatsReplied: 0,
        adsStarted: 0,
        warungRestocks: 0,
        roomsUnlocked: 0,
        sharedUpgrades: 0,
        peakOccupied: 0,
        warungOpened: 0,
        warungTier: 0,
        floorsBuilt: 1,
        lotsOwned: 0,
        lotBusinessesBuilt: 0,
        investmentsBought: 0,
        peakReputation: INITIAL_CONFIG.reputation,
        cosmeticsBought: 0,
        propertiesOwned: 1,
        apartmentsBuilt: 0,
        cottagesOwned: 0,
        rivalBoughtOut: 0,
        pulauProjectsBuilt: 0,
      },
    },
    achievementsUnlocked: [],
    achievementsClaimed: [],
    activeAds: {},
    activeAd: null,
    financeHistory: [],
    monthLedger: {
      rentIncome: 0,
      warungIncome: 0,
      lotIncome: 0,
      otherIncome: 0,
      billsPaid: 0,
      staffPaid: 0,
      loanPaid: 0,
      taxPaid: 0,
    },
    consecutiveBankruptMonths: 0,
    isBankrupt: false,
    likes: 12,
    toasts: [],
    monthStartCash: INITIAL_CONFIG.cash,
    lastMonthlyReport: null,
    lastOfflineReport: null,
    lastSavedAt: Date.now(),
    nextId: 100,
    lastApplicantSpawnHour: 0,
    lastEventHour: 0,
    lastCourierHour: 0,
  };
}

// ---------- Store Factory ----------

export function createGameStore(options = {}) {
  let state = createInitialState(options.seed || 42);
  const listeners = new Set();
  const particleListeners = new Set();
  const autoHydrate = Boolean(options.autoHydrate);
  const autoPersist = Boolean(options.autoPersist);
  let lastAutosaveWriteMs = 0;
  let autosaveTimer = null;
  let isHydrating = false;
  let lastTickWallMs = 0;
  let offlineTrack = null;

  let prngState = options.seed || Date.now() % 2147483647 || 1337;
  function rng() {
    prngState = (prngState * 16807) % 2147483647;
    return (prngState - 1) / 2147483646;
  }

  function nextUid(prefix = 'id') {
    state.nextId = (state.nextId || 100) + 1;
    return `${prefix}_${state.nextId}`;
  }

  function writeAutosaveNow() {
    if (autosaveTimer !== null) {
      clearTimeout(autosaveTimer);
      autosaveTimer = null;
    }
    if (state.phase !== 'playing') return false;
    const storage = getSafeStorage();
    if (!storage) return false;
    try {
      const now = Date.now();
      state.lastSavedAt = now;
      lastAutosaveWriteMs = now;
      storage.setItem(`${SAVE_STORAGE_PREFIX}autosave`, JSON.stringify(state));
      return true;
    } catch (err) {
      console.error('Gagal menyimpan autosave:', err);
      return false;
    }
  }

  function scheduleAutosave(immediate = false) {
    if (!autoPersist || isHydrating || state.phase !== 'playing') return;
    if (!getSafeStorage()) return;
    const now = Date.now();
    if (immediate || now - lastAutosaveWriteMs >= 2000) {
      writeAutosaveNow();
      return;
    }
    if (autosaveTimer === null) {
      autosaveTimer = setTimeout(() => {
        autosaveTimer = null;
        writeAutosaveNow();
      }, 1200);
      if (typeof autosaveTimer?.unref === 'function') {
        autosaveTimer.unref();
      }
    }
  }

  function emit(persistNow = false) {
    state = { ...state };
    for (const fn of listeners) fn();
    scheduleAutosave(persistNow);
  }

  function emitParticle(type, label, extra = {}) {
    const evt = { id: nextUid('pt'), type, label, ...extra };
    for (const fn of particleListeners) fn(evt);
  }

  function addToast(text, kind = 'info') {
    const toast = { id: nextUid('toast'), text, kind, createdAt: Date.now() };
    state.toasts = [...(state.toasts || []).slice(-3), toast];
  }

  function addXp(amount) {
    if (!amount || amount <= 0) return;
    state.xp = (state.xp || 0) + Math.round(amount);

    while (state.level < LEVEL_TITLES.length) {
      const nextLvCfg = LEVEL_TITLES[state.level];
      if (!nextLvCfg || state.xp < nextLvCfg.xpRequired) break;
      state.level = nextLvCfg.level;
      state.pendingLevelUps = [
        ...(state.pendingLevelUps || []),
        {
          level: nextLvCfg.level,
          title: nextLvCfg.title,
          cashReward: nextLvCfg.cashReward,
          diamondReward: nextLvCfg.diamondReward,
        },
      ];

      // Level 10 automatic free 3rd Tukang slot!
      if (state.level >= INITIAL_CONFIG.tukangFreeSlotLevel && !state.tukangLv10Granted) {
        state.tukangLv10Granted = true;
        state.tukangSlots = Math.min(INITIAL_CONFIG.tukangMaxSlots, (state.tukangSlots || 2) + 1);
        addToast(`Bonus Level 10! Kamu mendapat +1 Slot Tukang GRATIS (total ${state.tukangSlots} slot)!`, 'good');
      }

      // Level 40 Rival activation
      if (state.level >= RIVAL_CONFIG.minLevel && !state.rival.buyoutOwned) {
        state.rival = { ...state.rival, active: true };
      }

      sfx.play('levelUp');
      emitParticle('confetti', `Naik Lv ${state.level}!`);
      addToast(`Selamat! Naik ke Level ${state.level}: ${nextLvCfg.title}`, 'good');
    }
  }

  function checkAutoAchievements() {
    const unlocked = new Set(state.achievementsUnlocked || []);
    let xpToGrant = 0;
    const newlyUnlocked = [];

    for (const ach of ACHIEVEMENTS) {
      if (unlocked.has(ach.id)) continue;
      const prog = state.missions?.stats?.[ach.metric] || 0;
      if (prog >= ach.target) {
        unlocked.add(ach.id);
        newlyUnlocked.push(ach);
        xpToGrant += ach.xp || 0;
      }
    }

    if (newlyUnlocked.length > 0) {
      state.achievementsUnlocked = Array.from(unlocked);
      for (const ach of newlyUnlocked) {
        sfx.play('achievement');
        emitParticle('confetti', ach.title);
        addToast(`Pencapaian "${ach.title}" terbuka! (+${ach.xp} XP)`, 'good');
      }
      if (xpToGrant > 0) {
        addXp(xpToGrant);
      }
    }
  }

  function updateStat(key, deltaOrValue, mode = 'add') {
    const stats = { ...state.missions.stats };
    if (mode === 'max') {
      stats[key] = Math.max(stats[key] || 0, deltaOrValue);
    } else {
      stats[key] = (stats[key] || 0) + deltaOrValue;
    }
    state.missions = { ...state.missions, stats };
    checkAutoAchievements();
  }

  function findRoom(propertyId, roomId) {
    const prop = state.properties[propertyId];
    if (!prop) return { prop: null, room: null };
    const cleanId = String(roomId || '');
    const room =
      (prop.rooms || []).find(
        (r) =>
          r.id === cleanId ||
          r.code === cleanId ||
          r.id === `r_${cleanId}` ||
          (cleanId.startsWith('r_') && r.code.endsWith(cleanId.slice(2)))
      ) || null;
    return { prop, room };
  }

  function syncActiveAdCompat() {
    const list = Object.values(state.activeAds || {});
    if (list.length === 0) {
      state.activeAd = null;
      return;
    }
    const best = list.sort((a, b) => (b.qualityBoost || 0) - (a.qualityBoost || 0))[0];
    state.activeAd = best || null;
  }

  function canUseTukang() {
    return (state.tukangQueue || []).length < (state.tukangSlots || INITIAL_CONFIG.tukangBaseSlots);
  }

  function enqueueTukang(task) {
    const durationMinutes = Math.max(1, Number(task.durationMinutes) || 1);
    const totalSec = durationMinutes * 60;
    const totalHours = Number((totalSec / REAL_SEC_PER_GAME_HOUR).toFixed(2));
    state.tukangQueue = [
      ...(state.tukangQueue || []),
      {
        id: nextUid('tukang'),
        ...task,
        durationMinutes,
        totalSec,
        remainingSec: totalSec,
        totalHours,
        remainingHours: totalHours,
      },
    ];
  }

  function completeTukangTask(task) {
    if (task.type === 'unlockRoom') {
      const { prop, room } = findRoom(task.propertyId, task.roomId);
      if (prop && room) {
        room.unlocked = true;
        room.condition = INITIAL_CONFIG.unlockedCondition;
        room.rent = computeRoomReferenceRent(room, prop, state);
        updateStat('roomsUnlocked', 1);
        addXp(35);
        addToast(`Kamar ${room.code} selesai direnovasi dan siap disewakan!`, 'good');
      }
    } else if (task.type === 'buildFloor') {
      const prop = state.properties[task.propertyId];
      if (prop && prop.floors < task.targetFloor) {
        const cat = PROPERTIES_CATALOG.find((p) => p.id === prop.id);
        const prefix = cat?.roomPrefix || '';
        const mult = prop.id === 'kos_utama' ? 1 : FLOOR_BUILD_CONFIG.sideUnlockMultiplier;
        prop.floors = task.targetFloor;
        const newRooms = createFloorRooms(task.targetFloor, 2, prefix, mult);
        prop.rooms = [...prop.rooms, ...newRooms];
        updateStat('floorsBuilt', prop.floors, 'max');
        addXp(100);
        emitParticle('confetti', `Lantai ${task.targetFloor} Jadi!`);
        addToast(`Lantai ${task.targetFloor} di ${prop.name} selesai dibangun!`, 'good');
      }
    } else if (task.type === 'lift' || task.type === 'upgradeSharedFacility') {
      const facId = task.facilityId || 'lift';
      state.sharedFacilities = {
        ...state.sharedFacilities,
        [facId]: task.targetLevel || 1,
      };
      updateStat('sharedUpgrades', 1);
      addXp(120);
      const fac = SHARED_FACILITY_MAP[facId];
      emitParticle('confetti', `${fac?.name || 'Lift'} Aktif!`);
      addToast(`${fac?.name || 'Lift Gedung'} selesai dipasang! (+3 mood, +5% sewa semua kamar)`, 'good');
    } else if (task.type === 'renovateAnnex') {
      const prop = state.properties.kos_cabang;
      if (prop && prop.owned) {
        prop.renovated = true;
        prop.floors = Math.max(1, prop.floors || 1);
        if (!Array.isArray(prop.rooms) || prop.rooms.length === 0) {
          prop.rooms = createFloorRooms(1, 6, 'B', FLOOR_BUILD_CONFIG.sideUnlockMultiplier);
        } else {
          for (const r of prop.rooms) {
            if (r.floor === 1) {
              r.unlocked = true;
              r.condition = INITIAL_CONFIG.unlockedCondition;
              r.rent = computeRoomReferenceRent(r, prop, state);
            }
          }
        }
        addXp(150);
        emitParticle('confetti', 'Blok B Siap Huni!');
        addToast('Renovasi Kos Kedua selesai! 6 kamar B101 sampai B106 siap disewakan!', 'good');
      }
    } else if (task.type === 'convertToApartment') {
      const prop = state.properties[task.propertyId || 'kos_utama'];
      if (prop && prop.owned) {
        prop.isApartment = true;
        prop.maxFloors = APARTMENT_CONVERSION.maxFloors;
        updateStat('apartmentsBuilt', getCompletedApartmentsCount(state), 'max');
        addXp(APARTMENT_CONVERSION.xpReward);
        emitParticle('confetti', 'Apartemen Resmi Berdiri!');
        addToast(`${prop.name} resmi jadi Apartemen 8 Lantai (sewa x1.6 & perabot tier Apt terbuka)!`, 'good');
      }
    } else if (task.type === 'buildLotBusiness') {
      const idx = state.landLots.findIndex((l) => l.id === task.lotId);
      const biz = LOT_BUSINESS_MAP[task.businessId];
      if (idx !== -1 && biz) {
        const nextLots = [...state.landLots];
        nextLots[idx] = {
          ...nextLots[idx],
          businessId: biz.id,
          level: 1,
          investedCost: (nextLots[idx].investedCost || 0) + biz.buildCost,
          accrued: 0,
        };
        state.landLots = nextLots;
        updateStat('lotBusinessesBuilt', 1);
        addXp(65);
        emitParticle('confetti', `${biz.name} Buka!`);
        addToast(`${biz.name} selesai dibangun di ${nextLots[idx].name}!`, 'good');
      }
    } else if (task.type === 'upgradeLotBusiness') {
      const idx = state.landLots.findIndex((l) => l.id === task.lotId);
      if (idx !== -1) {
        const lot = state.landLots[idx];
        const biz = LOT_BUSINESS_MAP[lot.businessId];
        const nextLots = [...state.landLots];
        nextLots[idx] = {
          ...lot,
          level: Math.min(LOT_BUSINESS_MAX_LEVEL, task.targetLevel || (lot.level || 1) + 1),
          investedCost: (lot.investedCost || 0) + (task.cost || 0),
        };
        state.landLots = nextLots;
        addXp(45);
        addToast(`${biz?.name || 'Usaha kavling'} naik ke Level ${nextLots[idx].level}!`, 'good');
      }
    } else if (task.type === 'buildMegaFacility') {
      const mega = MEGA_FACILITIES.find((m) => m.id === task.facilityId);
      state.megaFacilities = { ...state.megaFacilities, [task.facilityId]: true };
      if (task.facilityId === 'sky_pool') state.skyPoolActive = true;
      addXp(mega?.xpReward || 600);
      emitParticle('confetti', `${task.label} Resmi Dibuka!`);
      addToast(`${task.label} selesai dibangun!`, 'good');
    } else if (task.type === 'buyLakeCottage') {
      const cot = LAKE_COTTAGES.find((c) => c.id === task.cottageId);
      const maxRooms = cot?.rooms || 6;
      const initialRooms = Math.min(2, maxRooms);
      state.lakeCottages = {
        ...state.lakeCottages,
        [task.cottageId]: { owned: true, unlockedRooms: initialRooms },
      };
      updateStat('cottagesOwned', Object.keys(state.lakeCottages).length, 'max');
      addXp(cot?.xpReward || 600);
      emitParticle('confetti', `${cot?.name || 'Kos Terapung'} Siap!`);
      addToast(`${cot?.name || 'Kos Terapung'} selesai dibangun (${initialRooms}/${maxRooms} kamar awal siap huni)!`, 'good');
    } else if (task.type === 'unlockCottageRoom') {
      const cot = LAKE_COTTAGES.find((c) => c.id === task.cottageId);
      const maxRooms = cot?.rooms || 6;
      const cur = state.lakeCottages?.[task.cottageId];
      if (cur) {
        const curRooms = typeof cur === 'object' ? (cur.unlockedRooms || 0) : maxRooms;
        state.lakeCottages = {
          ...state.lakeCottages,
          [task.cottageId]: {
            ...(typeof cur === 'object' ? cur : { owned: true, unlockedRooms: maxRooms }),
            unlockedRooms: Math.min(maxRooms, curRooms + 1),
          },
        };
        addXp(50);
        addToast('Kamar baru di Kos Terapung resmi dibuka!', 'good');
      }
    } else if (task.type === 'buildPulauProject' || task.type === 'buildPulauTower') {
      const proj = PULAU_WISATA_PROJECTS.find((p) => p.id === task.projectId);
      state.pulauProjects = { ...state.pulauProjects, [task.projectId]: true };
      if (proj?.kind === 'tower') {
        state.pulauTowerFloors = { ...state.pulauTowerFloors, [task.projectId]: 1 };
        state.pulauTowerUnlockedRooms = { ...state.pulauTowerUnlockedRooms, [task.projectId]: 2 };
      }
      updateStat('pulauProjectsBuilt', Object.keys(state.pulauProjects).length, 'max');
      addXp(500);
      emitParticle('confetti', `${proj?.name || 'Proyek Pulau'} Selesai!`);
      addToast(`${proj?.name || 'Proyek Pulau Wisata'} resmi beroperasi!`, 'good');
    } else if (task.type === 'buildPulauTowerFloor') {
      const curFl = Number(state.pulauTowerFloors?.[task.towerId]) || 1;
      const nextFl = Math.min(PULAU_TOWER_FLOOR_CONFIG.maxFloors, task.targetFloor || curFl + 1);
      const addedFloors = Math.max(0, nextFl - curFl);
      const maxRooms = nextFl * PULAU_TOWER_FLOOR_CONFIG.roomsPerFloor;
      const curRooms = Number(state.pulauTowerUnlockedRooms?.[task.towerId]) || curFl * 2;
      state.pulauTowerFloors = {
        ...state.pulauTowerFloors,
        [task.towerId]: nextFl,
      };
      state.pulauTowerUnlockedRooms = {
        ...state.pulauTowerUnlockedRooms,
        [task.towerId]: Math.min(maxRooms, curRooms + addedFloors * 2),
      };
      addXp(250);
      addToast(`Lantai ${nextFl} di ${task.towerId} selesai dibangun (+2 kamar awal siap huni)!`, 'good');
    } else if (task.type === 'unlockPulauRoom') {
      const floors = Math.max(1, Number(state.pulauTowerFloors?.[task.towerId]) || 1);
      const maxRooms = floors * PULAU_TOWER_FLOOR_CONFIG.roomsPerFloor;
      const curRooms = Number(state.pulauTowerUnlockedRooms?.[task.towerId]) || 0;
      state.pulauTowerUnlockedRooms = {
        ...state.pulauTowerUnlockedRooms,
        [task.towerId]: Math.min(maxRooms, curRooms + 1),
      };
      addXp(50);
      addToast(`Kamar baru di ${task.towerId} Pulau Wisata resmi dibuka!`, 'good');
    }
    sfx.play('build');
  }

  function advanceTukangTimers(deltaSec) {
    if (!deltaSec || deltaSec <= 0 || (state.tukangQueue || []).length === 0) return;
    const remaining = [];
    const done = [];
    for (const task of state.tukangQueue) {
      const nextRemSec = (task.remainingSec ?? (task.remainingHours || 1) * REAL_SEC_PER_GAME_HOUR) - deltaSec;
      if (nextRemSec <= 0) {
        done.push(task);
      } else {
        remaining.push({
          ...task,
          remainingSec: nextRemSec,
          remainingHours: Number((nextRemSec / REAL_SEC_PER_GAME_HOUR).toFixed(2)),
        });
      }
    }
    state.tukangQueue = remaining;
    for (const d of done) completeTukangTask(d);
  }

  function spawnChatForTenant(propertyId, room, templateKey = 'welcome') {
    if (!room || !room.tenant) return;
    const tpl = CHAT_TEMPLATES[templateKey] || CHAT_TEMPLATES.welcome;
    const chat = {
      id: nextUid('chat'),
      propertyId,
      roomId: room.id,
      roomCode: room.code,
      tenantName: room.tenant.name,
      jobIcon: room.tenant.jobIcon,
      text: tpl.text.replace('{roomCode}', room.code),
      replies: tpl.replies,
      replied: false,
      replyChosen: null,
      createdAtDay: state.day,
      createdAtMonth: state.month,
    };
    state.chats = [chat, ...(state.chats || []).slice(0, 24)];
    sfx.play('chat');
  }

  function collectAllAccruedInternal({ silent = false } = {}) {
    let total = 0;
    let count = 0;

    for (const prop of Object.values(state.properties || {})) {
      if (!prop.owned) continue;
      for (const room of prop.rooms || []) {
        if (!room.unlocked || !room.tenant) continue;
        // Skip tenants with active arrears!
        if ((room.tenant.arrears || 0) > 0) continue;
        const amt = Math.round(room.accrued || 0);
        if (amt > 0) {
          room.accrued = 0;
          state.cash += amt;
          state.monthLedger.rentIncome += amt;
          if (offlineTrack) offlineTrack.rent += amt;
          total += amt;
          count += 1;
        }
      }
    }

    for (const lot of state.landLots || []) {
      if (!lot.owned || !lot.businessId) continue;
      const amt = Math.round(lot.accrued || 0);
      if (amt > 0) {
        lot.accrued = 0;
        lot.pendingIncome = 0;
        state.cash += amt;
        state.monthLedger.lotIncome += amt;
        if (offlineTrack) offlineTrack.business += amt;
        total += amt;
        count += 1;
      }
    }

    const drops = state.moneyDrops || [];
    if (drops.length > 0) {
      for (const drop of drops) {
        const amt = Math.round(drop.amount || 0);
        total += amt;
        count += 1;
        state.cash += amt;
        if (drop.source === 'rent') {
          state.monthLedger.rentIncome += amt;
          if (offlineTrack) offlineTrack.rent += amt;
        } else if (drop.source === 'lot') {
          state.monthLedger.lotIncome += amt;
          if (offlineTrack) offlineTrack.business += amt;
        } else if (drop.source === 'warung') {
          state.monthLedger.warungIncome += amt;
          if (offlineTrack) offlineTrack.business += amt;
        } else {
          state.monthLedger.otherIncome += amt;
        }
      }
      state.moneyDrops = [];
    }

    if (count > 0) {
      updateStat('dropsCollected', count);
      if (!silent) {
        sfx.play('cash');
        emitParticle('coin', `+${formatShortRp(total)}`);
      }
    }
    return total;
  }

  function processSixHourDrops() {
    const hasKeeper = Boolean(state.staff?.keeper || state.staff?.mandor);
    const collectMode = state.keeperCollectMode || 'auto';
    const autoCollectNow = hasKeeper && collectMode === 'auto';

    // 1. Rooms accrued every 6 game hours (= effectiveRent / 120)
    for (const prop of Object.values(state.properties || {})) {
      if (!prop.owned) continue;
      for (const room of prop.rooms || []) {
        if (!room.unlocked || !room.tenant) continue;
        const dropAmt = Math.round(computeEffectiveRoomRent(room, prop, state) / 120);
        if (dropAmt <= 0) continue;
        if (autoCollectNow && !(room.tenant.arrears > 0)) {
          state.cash += dropAmt;
          state.monthLedger.rentIncome += dropAmt;
          if (offlineTrack) offlineTrack.rent += dropAmt;
          updateStat('dropsCollected', 1);
        } else {
          room.accrued = (room.accrued || 0) + dropAmt;
        }
      }
    }

    // 2. Land lot businesses accrued every 6 game hours (= monthlyIncome / 120)
    for (const lot of state.landLots || []) {
      if (!lot.owned || !lot.businessId) continue;
      const monthly = computeLotMonthlyIncome(lot);
      const dropAmt = Math.round(monthly / 120);
      if (dropAmt <= 0) continue;
      if (autoCollectNow) {
        state.cash += dropAmt;
        state.monthLedger.lotIncome += dropAmt;
        if (offlineTrack) offlineTrack.business += dropAmt;
        updateStat('dropsCollected', 1);
      } else {
        lot.accrued = (lot.accrued || 0) + dropAmt;
        lot.pendingIncome = lot.accrued;
      }
    }
  }

  function processMorningShopkeeperRestock() {
    if (!state.warung?.opened || !(state.warung.keeperHired || state.staff?.shopkeeper) || !state.warung.autoRestock) {
      return;
    }
    const tierCfg = WARUNG_TIERS[Math.max(0, (state.warung.tier || 1) - 1)];
    if (!tierCfg) return;
    const nextStock = { ...state.warung.stock };
    let restockedAny = false;

    for (const prod of WARUNG_PRODUCTS) {
      if (prod.category > tierCfg.unlockedCategories) continue;
      const cur = nextStock[prod.id] || 0;
      if (cur <= Math.ceil(prod.packSize * 0.35) && cur + prod.packSize <= tierCfg.stockCap) {
        if (state.cash >= prod.packCost) {
          state.cash -= prod.packCost;
          nextStock[prod.id] = cur + prod.packSize;
          restockedAny = true;
        }
      }
    }
    if (restockedAny) {
      state.warung = { ...state.warung, stock: nextStock };
    }
  }

  function processWarungHour() {
    const tierCfg = WARUNG_TIERS[Math.max(0, (state.warung.tier || 1) - 1)];
    if (!tierCfg) return;
    const occupied = countTotalOccupiedRooms(state);
    const foodieCount = Object.values(state.properties)
      .filter((p) => p.owned)
      .flatMap((p) => p.rooms)
      .filter((r) => r.tenant && (r.tenant.traits || []).includes('foodie')).length;
    const demandFactor = (0.45 + occupied * 0.14 + foodieCount * 0.1) * tierCfg.demandMult;

    let hourRevenue = 0;
    const nextStock = { ...state.warung.stock };

    for (const prod of WARUNG_PRODUCTS) {
      if (prod.category > tierCfg.unlockedCategories) continue;
      const avail = nextStock[prod.id] || 0;
      if (avail <= 0) continue;
      const sold = Math.min(avail, Math.floor((prod.baseDemand * demandFactor) / 14 + (rng() < 0.35 ? 1 : 0)));
      if (sold > 0) {
        nextStock[prod.id] = avail - sold;
        hourRevenue += sold * prod.sellPrice;
      }
    }

    state.warung = {
      ...state.warung,
      stock: nextStock,
      todayRevenue: (state.warung.todayRevenue || 0) + hourRevenue,
      monthRevenue: (state.warung.monthRevenue || 0) + hourRevenue,
      totalRevenue: (state.warung.totalRevenue || 0) + hourRevenue,
    };

    if (hourRevenue > 0) {
      state.cash += hourRevenue;
      state.monthLedger.warungIncome += hourRevenue;
      if (offlineTrack) offlineTrack.business += hourRevenue;
    }
  }

  function processHourlySimulation(deltaHours, explicitRealSec = null) {
    const prevHourInt = Math.floor(state.totalGameHours);
    state.totalGameHours += deltaHours;
    const newHourInt = Math.floor(state.totalGameHours);

    // Bonus 2x countdown
    if (state.bonus2xHoursRemaining > 0) {
      state.bonus2xHoursRemaining = Math.max(0, state.bonus2xHoursRemaining - deltaHours);
    }

    // Active ad countdowns (spanduk is permanent)
    const nextAds = {};
    for (const [adId, ad] of Object.entries(state.activeAds || {})) {
      if (ad.permanent) {
        nextAds[adId] = ad;
      } else {
        const rem = (ad.remainingHours || 0) - deltaHours;
        if (rem > 0) {
          nextAds[adId] = { ...ad, remainingHours: rem, remainingDays: Math.ceil(rem / 24) };
        }
      }
    }
    state.activeAds = nextAds;
    syncActiveAdCompat();

    // Advance Tukang construction timers (real seconds scaled by speed!)
    const deltaSec = explicitRealSec !== null ? explicitRealSec : deltaHours * REAL_SEC_PER_GAME_HOUR;
    advanceTukangTimers(deltaSec);

    // Advance calendar clock
    let hour = state.gameHour + deltaHours;
    let dayCrossed = 0;
    while (hour >= TIME_CONFIG.hoursPerDay) {
      hour -= TIME_CONFIG.hoursPerDay;
      dayCrossed += 1;
    }
    state.gameHour = hour;
    state.isNight = hour < 5.75 || hour >= 18.25;

    // Integer game hours crossed
    for (let h = prevHourInt + 1; h <= newHourInt; h += 1) {
      const hourOfDay = Math.floor((TIME_CONFIG.dayStartHour + h) % 24);

      // Penagihan sewa & kavling tiap 6 jam game (00:00, 06:00, 12:00, 18:00)
      if (hourOfDay % TIME_CONFIG.rentDropIntervalHours === 0) {
        processSixHourDrops();
      }

      // Penjaga Toko auto-restock tiap pagi (06:00) + Penjaga Kos mode 1x sehari
      if (hourOfDay === 6) {
        processMorningShopkeeperRestock();
        const hasKeeperDaily = Boolean(state.staff?.keeper || state.staff?.mandor);
        if (hasKeeperDaily && (state.keeperCollectMode || 'auto') === 'daily') {
          collectAllAccruedInternal({ silent: true });
        }
      }

      // Tim Cleaning Service membersihkan kos tiap 07:00
      const cleanerCount = state.staffTeams?.cleaner?.count || (state.staff?.cleaner ? 1 : 0);
      if (hourOfDay === 7 && cleanerCount > 0) {
        const lv = state.staffTeams?.cleaner?.level || 1;
        const cleanGain = Math.min(35, 10 + cleanerCount * (4 + lv * 2));
        state.cleanliness = clamp(state.cleanliness + cleanGain, 0, 100);
        for (const prop of Object.values(state.properties)) {
          if (!prop.owned) continue;
          for (const room of prop.rooms) {
            if (room.unlocked) room.dirty = Math.max(0, (room.dirty || 0) - (15 + lv * 5));
          }
        }
      }

      // Applicant patience decay
      if ((state.applicants || []).length > 0) {
        state.applicants = state.applicants
          .map((a) => ({ ...a, patienceHours: a.patienceHours - 1 }))
          .filter((a) => a.patienceHours > 0);
      }

      // Spawn new applicants periodically when registration is open
      const buffs = computePassiveBuffs(state);
      const hasAnyAd = Object.keys(state.activeAds || {}).length > 0;
      const spawnInterval = hasAnyAd ? 5 : Math.max(8, 16 - buffs.applicantBonus * 2);
      const maxApplicants = 6 + buffs.applicantBonus;
      if (
        state.registrationOpen &&
        state.applicants.length < maxApplicants &&
        h - (state.lastApplicantSpawnHour || 0) >= spawnInterval
      ) {
        state.lastApplicantSpawnHour = h;
        const adQuality = state.activeAd?.qualityBoost || 0;
        const quality = adQuality + (state.reputation - 40) / 150;
        const newApp = generateApplicant(rng, state.applicantSeq, quality);
        state.applicantSeq += 1;
        state.applicants = [...state.applicants, newApp];
      }

      // Warung hourly sales (07:00 - 22:00)
      if (state.warung?.opened && hourOfDay >= 7 && hourOfDay <= 22) {
        processWarungHour();
      }

      // Courier visual particle
      if (h - (state.lastCourierHour || 0) >= 9 && countTotalOccupiedRooms(state) > 0 && rng() < 0.35) {
        state.lastCourierHour = h;
        emitParticle('courier', 'Paket anak kos tiba!');
      }

      // Random event cards every ~36 game hours
      if ((state.eventQueue || []).length < 2 && h - (state.lastEventHour || 0) >= 36 && rng() < 0.25) {
        state.lastEventHour = h;
        const picked = EVENT_CARDS[Math.floor(rng() * EVENT_CARDS.length)];
        if (picked) {
          state.eventQueue = [...state.eventQueue, { ...picked, instanceId: nextUid('ev') }];
          sfx.play('notif');
          addToast(`Kejadian baru: ${picked.title}`, 'info');
        }
      }
    }

    // Daily updates
    for (let d = 0; d < dayCrossed; d += 1) {
      processEndOfDay();
    }
  }

  function processEndOfDay() {
    state.day += 1;

    // Weather roll
    const wRoll = rng();
    state.weather = wRoll < 0.65 ? 'cerah' : wRoll < 0.86 ? 'mendung' : 'hujan';

    // Rival shield & kerja bakti cooldown
    if ((state.rivalShieldDays || 0) > 0) {
      state.rivalShieldDays = Math.max(0, state.rivalShieldDays - 1);
    }
    if ((state.kerjaBaktiCooldownDays || 0) > 0) {
      state.kerjaBaktiCooldownDays = Math.max(0, state.kerjaBaktiCooldownDays - 1);
    }

    // Juragan daily bonus
    if (state.isJuragan) {
      state.cash += PAKET_JURAGAN.benefits.dailyCashBonus;
      state.diamonds += PAKET_JURAGAN.benefits.dailyDiamondBonus;
    }

    // Bioskop & Foodcourt daily revenue (1,35jt +-35%) minus opex (470rb/hr)
    if (state.megaFacilities?.bioskop_foodcourt) {
      const bioskop = MEGA_FACILITIES.find((m) => m.id === 'bioskop_foodcourt');
      if (bioskop) {
        const variance = (rng() * 2 - 1) * bioskop.dailyRevenueVariance;
        const dailyRev = Math.round(bioskop.dailyRevenueBase * (1 + variance));
        const netDaily = dailyRev - bioskop.dailyOpex;
        state.cash += netDaily;
        state.monthLedger.otherIncome += Math.max(0, dailyRev);
        state.monthLedger.billsPaid += bioskop.dailyOpex;
      }
    }

    const hasCleaner = (state.staffTeams?.cleaner?.count || 0) > 0 || Boolean(state.staff?.cleaner);
    const cleanerMult = hasCleaner ? 0.5 : 1.0;
    const hasKeeper = Boolean(state.staff?.keeper || state.staff?.mandor);
    const repairThreshold = Number(state.keeperRepairThreshold) || INITIAL_CONFIG.defaultKeeperThreshold;

    let messyCount = 0;
    let neatCount = 0;

    for (const prop of Object.values(state.properties)) {
      if (!prop.owned) continue;
      for (const room of prop.rooms) {
        if (!room.unlocked) continue;

        // Penjaga Kos auto-repair rooms below threshold while keeping Rp 2jt cash buffer!
        if (hasKeeper && room.condition < repairThreshold) {
          const repairCost = Math.max(20_000, Math.round((100 - room.condition) * 20_000));
          if (state.cash - repairCost >= INITIAL_CONFIG.keeperCashBuffer) {
            state.cash -= repairCost;
            room.condition = 100;
            room.breakdown = null;
            updateStat('roomsMaintained', 1);
          }
        }

        if (room.tenant) {
          const tenant = room.tenant;
          const traits = tenant.traits || [];
          if (traits.includes('messy')) messyCount += 1;
          if (traits.includes('neat')) neatCount += 1;

          // Daily room dirt
          const dirtyGain = (traits.includes('messy') ? 5.5 : traits.includes('neat') ? 1.5 : 3.0) * cleanerMult;
          room.dirty = clamp(Math.round((room.dirty || 0) + dirtyGain), 0, 100);

          // Small breakdown chance if condition low
          if (!room.breakdown && room.condition < 45 && rng() < 0.12) {
            room.breakdown = {
              label: rng() < 0.5 ? 'Kran bocor' : 'Lampu konslet',
              repairCost: 400_000,
            };
          }

          // Decrement tenant cooldowns & VVIP days & timed moodBuffs
          if ((tenant.moveCooldownDays || 0) > 0) tenant.moveCooldownDays -= 1;
          if ((tenant.warnCooldownDays || 0) > 0) tenant.warnCooldownDays -= 1;
          if ((tenant.behavedDays || 0) > 0) tenant.behavedDays -= 1;
          if ((tenant.arrearsCollectCooldownDays || 0) > 0) tenant.arrearsCollectCooldownDays -= 1;
          if (tenant.isVvip && (tenant.vvipDaysLeft || 0) > 0) {
            tenant.vvipDaysLeft -= 1;
            if (tenant.vvipDaysLeft <= 0) {
              tenant.isVvip = false;
              addToast(`Masa sewa VVIP ${tenant.name} di kamar ${room.code} telah selesai.`, 'info');
            }
          }
          if (Array.isArray(tenant.moodBuffs) && tenant.moodBuffs.length > 0) {
            tenant.moodBuffs = tenant.moodBuffs
              .map((b) => ({ ...b, daysRemaining: (b.daysRemaining || 0) - 1 }))
              .filter((b) => b.daysRemaining > 0);
          }
          if (tenant.moodOffset) {
            tenant.moodOffset = Math.round(tenant.moodOffset * 0.8);
          }

          // Random tenant chat
          if ((state.chats || []).filter((c) => !c.replied).length < 3 && rng() < 0.08) {
            const keys = ['facilityRequest', 'compliment', 'maintenance'];
            spawnChatForTenant(prop.id, room, keys[Math.floor(rng() * keys.length)]);
          }

          tenant.happiness = computeTenantHappiness(room, prop, state);
        }
      }
    }

    const cleanDrop = (2.5 + messyCount * 1.8 - neatCount * 0.6) * cleanerMult;
    if (state.cleanliness > 30 || messyCount > 0) {
      state.cleanliness = clamp(Math.round(state.cleanliness - Math.max(0, cleanDrop)), 10, 100);
    }

    // Reset warung daily tracker
    if (state.warung) {
      state.warung = { ...state.warung, todayRevenue: 0 };
    }

    // End of month closing (every 30 days)
    if (state.day > TIME_CONFIG.daysPerMonth) {
      state.day = 1;
      processEndOfMonth();
    }
  }

  function updateMonthlyInvestmentsAndDividends() {
    const prices = { ...state.investments.prices };
    const history = { ...state.investments.history };
    const activeNews = state.investments.activeNews;
    let totalDividends = 0;

    for (const inv of INVESTMENTS) {
      const cur = prices[inv.id] || inv.basePrice;
      const units = Number(state.investments.holdings?.[inv.id]?.units) || 0;

      // Monthly dividend
      if (units > 0 && inv.dividendRate > 0) {
        totalDividends += Math.round(units * cur * inv.dividendRate);
      }

      // Monthly price movement (Box-Muller approx from 3 uniforms)
      const z = (rng() + rng() + rng() - 1.5) * 1.6;
      const newsBias = activeNews && activeNews.target === inv.id ? activeNews.bias : 0;
      const pct = clamp(inv.meanReturn + newsBias + z * inv.stdev, -0.35, 0.45);
      const nextPrice = Math.max(Math.round(inv.basePrice * 0.2), Math.round(cur * (1 + pct)));
      prices[inv.id] = nextPrice;
      history[inv.id] = [...(history[inv.id] || []).slice(-23), nextPrice];
    }

    if (totalDividends > 0) {
      state.cash += totalDividends;
      state.monthLedger.otherIncome += totalDividends;
      addToast(`Dividen investasi bulanan cair +${formatShortRp(totalDividends)}!`, 'good');
    }

    // Rotate Insider News every monthly closing
    const nextNews = INSIDER_NEWS[Math.floor(rng() * INSIDER_NEWS.length)];
    state.investments = {
      ...state.investments,
      prices,
      history,
      activeNews: nextNews,
    };
  }

  function processEndOfMonth() {
    state.month += 1;

    // 1. Sweep all accrued rent (except delinquent tenants -> tenant.arrears) & lot businesses
    const hasCleaner = (state.staffTeams?.cleaner?.count || 0) > 0 || Boolean(state.staff?.cleaner);
    for (const prop of Object.values(state.properties)) {
      if (!prop.owned) continue;
      for (const room of prop.rooms) {
        if (!room.unlocked) continue;
        if (room.tenant) {
          const tenant = room.tenant;
          const traits = tenant.traits || [];
          const job = JOB_MAP[tenant.jobId] || JOBS[0];
          const baseRisk = job.risk || 0.05;
          const lateMod = traits.includes('onTime') ? -0.9 : traits.includes('latePayer') ? 0.25 : 0;
          const defaultChance = clamp(baseRisk + lateMod, 0, 0.4);
          const accrued = Math.round(room.accrued || 0);

          if ((tenant.arrears || 0) > 0 || (accrued > 0 && rng() < defaultChance)) {
            const addedArrears = Math.max(accrued, Math.round(room.rent * 0.25));
            tenant.arrears = (tenant.arrears || 0) + addedArrears;
            room.accrued = 0;
            addToast(`${tenant.name} (Kamar ${room.code}) menunggak sewa ${formatShortRp(addedArrears)}!`, 'warn');
          } else if (accrued > 0) {
            state.cash += accrued;
            state.monthLedger.rentIncome += accrued;
            room.accrued = 0;
          }

          // Exact monthly condition decay: -3/bln (-5/bln messy), x0.7 with Cleaning Service!
          const rawDecay = traits.includes('messy') ? 5 : 3;
          const handyMult = traits.includes('handy') ? 0.6 : 1.0;
          const csMult = hasCleaner ? 0.7 : 1.0;
          const condDrop = Number((rawDecay * handyMult * csMult).toFixed(1));
          room.condition = clamp(Number((room.condition - condDrop).toFixed(1)), 10, 100);
        }
      }
    }

    for (const lot of state.landLots || []) {
      if (lot.owned && lot.businessId && (lot.accrued || 0) > 0) {
        const amt = Math.round(lot.accrued);
        state.cash += amt;
        state.monthLedger.lotIncome += amt;
        lot.accrued = 0;
        lot.pendingIncome = 0;
      }
    }

    // Sweep remaining moneyDrops
    if ((state.moneyDrops || []).length > 0) {
      for (const drop of state.moneyDrops) {
        state.cash += drop.amount;
        state.monthLedger.otherIncome += drop.amount;
      }
      state.moneyDrops = [];
    }

    // 2. Collect monthly passive income (cottages, pulau wisata, rival buyout)
    let passiveIncome = 0;
    for (const cot of LAKE_COTTAGES) {
      const cotState = state.lakeCottages?.[cot.id];
      if (cotState) {
        const roomsCount = typeof cotState === 'object' ? (cotState.unlockedRooms ?? 2) : cot.rooms;
        passiveIncome += roomsCount * cot.rentPerRoom;
      }
    }
    for (const proj of PULAU_WISATA_PROJECTS) {
      if (state.pulauProjects?.[proj.id]) {
        passiveIncome += computePulauTowerMonthlyIncome(proj, state);
      }
    }
    if (state.rival?.buyoutOwned) {
      passiveIncome += RIVAL_CONFIG.monthlyIncomeAfterBuyout;
    }
    if (passiveIncome > 0) {
      state.cash += passiveIncome;
      state.monthLedger.otherIncome += passiveIncome;
    }

    // 3. Pay dividends & update 6 investment prices at monthly closing!
    updateMonthlyInvestmentsAndDividends();

    // 4. Pay monthly bills & staff salaries (includes +8% inflation per 12 months)
    const billBreakdown = computeMonthlyBillsBreakdown(state);
    const bills = billBreakdown.total;
    state.cash -= bills;
    state.monthLedger.billsPaid += bills - billBreakdown.staffSalaries;
    state.monthLedger.staffPaid += billBreakdown.staffSalaries;

    // 5. Loan installments (Bank, Pinjol & Lot Mortgages)
    const remainingLoans = [];
    for (const loan of state.loans || []) {
      const payment = loan.monthlyPayment;
      if (state.cash >= payment) {
        state.cash -= payment;
        state.monthLedger.loanPaid += payment;
        const leftMonths = loan.remainingMonths - 1;
        const leftBal = Math.max(0, loan.remainingBalance - loan.principalPerMonth);
        if (leftMonths > 0) {
          remainingLoans.push({ ...loan, remainingMonths: leftMonths, remainingBalance: leftBal });
        } else {
          if (loan.mortgageLotId) {
            const lIdx = state.landLots.findIndex((l) => l.id === loan.mortgageLotId);
            if (lIdx !== -1) {
              const nextLots = [...state.landLots];
              nextLots[lIdx] = { ...nextLots[lIdx], mortgaged: false };
              state.landLots = nextLots;
            }
          }
          addToast(`Pinjaman ${loan.name} resmi LUNAS!`, 'good');
        }
      } else {
        state.cash -= Math.round(payment * 0.5);
        if (loan.isPinjol) {
          state.reputation = clamp(state.reputation - (loan.repPenaltyOnArrears || 12), 0, 100);
          addToast(`Menunggak ${loan.name}! DC meneror kos, reputasi -12!`, 'bad');
        } else {
          state.reputation = clamp(state.reputation - 5, 0, 100);
          addToast(`Menunggak cicilan ${loan.name}, reputasi -5.`, 'warn');
        }
        remainingLoans.push({ ...loan, arrearsCount: (loan.arrearsCount || 0) + 1 });
      }
    }
    state.loans = remainingLoans;

    // 6. Crisis Tax for Level 35+ (20% / 40% / 50% on profit > 500jt)
    const totalIncome =
      state.monthLedger.rentIncome +
      state.monthLedger.warungIncome +
      state.monthLedger.lotIncome +
      state.monthLedger.otherIncome;
    const tax = computeCrisisTax(state.level, totalIncome - bills);
    if (tax > 0) {
      state.cash -= tax;
      state.monthLedger.taxPaid += tax;
    }

    // 7. Tenant retention & voluntary monthly rent adjustment comments
    const rentAdjustments = [];
    const happyRaiseNotes = [
      'Habis naik gaji, nggak masalah sewa naik dikit!',
      'Betah banget di sini, fasilitasnya rapi dan bersih.',
      'Teman kantor iri lihat kosku, siap lanjut panjang!',
      'Suasana kos nyaman, saya setuju penyesuaian sewanya.',
    ];
    for (const prop of Object.values(state.properties)) {
      if (!prop.owned) continue;
      for (const room of prop.rooms) {
        if (!room.unlocked || !room.tenant) continue;
        const happy = computeTenantHappiness(room, prop, state);
        room.tenant.happiness = happy;
        room.tenant.monthsStayed = (room.tenant.monthsStayed || 0) + 1;
        if (happy >= 70) {
          room.tenant.bond = clamp((room.tenant.bond ?? 50) + 4, 0, 100);
          room.tenant.hearts = Math.min(5, Math.floor(room.tenant.bond / 20));
          room.tenant.affinity = room.tenant.hearts;
          if (room.tenant.monthsStayed >= 2 && rng() < 0.35) {
            const refRent = computeRoomReferenceRent(room, prop, state);
            const cap = Math.min(refRent, Math.round((room.tenant.maxRent || room.rent) * 1.15));
            const raise = happy >= 85 ? 100_000 : 50_000;
            const nextRent = Math.min(cap, room.rent + raise);
            if (nextRent > room.rent) {
              const delta = nextRent - room.rent;
              room.rent = nextRent;
              rentAdjustments.push({
                tenantName: room.tenant.name,
                jobIcon: room.tenant.jobIcon,
                roomCode: room.code,
                delta,
                happiness: happy,
                comment: happyRaiseNotes[Math.floor(rng() * happyRaiseNotes.length)],
              });
            }
          }
        }
        const homebodyBonus = (room.tenant.traits || []).includes('homebody') ? 0.25 : 0;
        if (happy < 35 && rng() > homebodyBonus + 0.35) {
          addToast(`${room.tenant.name} pindah dari kamar ${room.code} karena kurang nyaman.`, 'warn');
          room.tenant = null;
          room.accrued = 0;
          sfx.play('tenantOut');
        }
      }
    }
    state.lastRentAdjustments = rentAdjustments;

    // 8. Security theft risk roll
    const theftRisk = computeTheftRiskPct(state);
    if (theftRisk > 5 && rng() * 100 < theftRisk * 0.4) {
      const loss = Math.min(Math.max(250_000, Math.round(Math.abs(state.cash) * 0.04)), 1_500_000);
      state.cash -= loss;
      state.reputation = clamp(state.reputation - 4, 0, 100);
      addToast(`Ada maling menyelinap malam tadi! Kerugian ${formatShortRp(loss)}. Pasang CCTV atau Satpam!`, 'bad');
      sfx.play('bad');
    }

    // 9. Reputation drift toward target
    const targetRep = computeReputationTarget(state);
    const prevRep = state.reputation;
    if (targetRep > state.reputation) {
      state.reputation = clamp(state.reputation + Math.min(4, Math.ceil((targetRep - state.reputation) * 0.3)), 0, 100);
    } else if (targetRep < state.reputation) {
      state.reputation = clamp(state.reputation - Math.min(4, Math.ceil((state.reputation - targetRep) * 0.3)), 0, 100);
    }
    state.reputationTrend = targetRep > prevRep ? 'up' : targetRep < prevRep ? 'down' : 'flat';
    updateStat('peakReputation', state.reputation, 'max');
    state.likes += Math.max(1, Math.round(state.reputation / 15));

    // 10. Record monthly finance history (12-month archive with full breakdown) & Monthly Closing Report Modal (TUTUP BUKU · 06.00)
    const closedMonth = Math.max(1, state.month - 1);
    const totalExpenses = bills + state.monthLedger.loanPaid + state.monthLedger.taxPaid;
    const netProfit = totalIncome - totalExpenses;
    const cashStart = Number.isFinite(state.monthStartCash) ? state.monthStartCash : state.cash - netProfit;
    const occupiedNow = countTotalOccupiedRooms(state);
    const unlockedNow = countTotalUnlockedRooms(state);
    const reportEntry = {
      month: closedMonth,
      income: totalIncome,
      expenses: totalExpenses,
      profit: netProfit,
      netWorth: calculateNetWorth(state),
      rentIncome: state.monthLedger.rentIncome,
      warungIncome: state.monthLedger.warungIncome,
      lotIncome: state.monthLedger.lotIncome,
      otherIncome: state.monthLedger.otherIncome,
      billsPaid: state.monthLedger.billsPaid,
      staffPaid: state.monthLedger.staffPaid,
      loanPaid: state.monthLedger.loanPaid,
      taxPaid: state.monthLedger.taxPaid,
      billBreakdown,
      cashStart,
      cashEnd: state.cash,
      occupiedRooms: occupiedNow,
      unlockedRooms: unlockedNow,
      reputation: state.reputation,
      rentAdjustments: rentAdjustments.slice(0, 6),
    };
    state.financeHistory = [...(state.financeHistory || []).slice(-11), reportEntry];
    state.lastMonthlyReport = reportEntry;
    state.monthStartCash = state.cash;

    // 11. Reset monthly ledger & warung month revenue
    state.monthLedger = {
      rentIncome: 0,
      warungIncome: 0,
      lotIncome: 0,
      otherIncome: 0,
      billsPaid: 0,
      staffPaid: 0,
      loanPaid: 0,
      taxPaid: 0,
    };
    if (state.warung) {
      state.warung = { ...state.warung, monthRevenue: 0 };
    }

    // 12. Bankruptcy check
    if (state.cash <= INITIAL_CONFIG.bankruptcyDebtThreshold && (state.loans || []).length > 0) {
      state.consecutiveBankruptMonths += 1;
      if (state.consecutiveBankruptMonths >= INITIAL_CONFIG.bankruptcyConsecutiveMonths) {
        state.isBankrupt = true;
        state.speed = 0;
        addToast('Kas defisit parah selama 2 bulan berturut-turut dengan hutang menumpuk. Kos dinyatakan bangkrut!', 'bad');
      } else {
        addToast('Peringatan! Saldo minus di bawah -Rp 3jt dengan hutang aktif. Segera perbaiki arus kas!', 'warn');
      }
    } else {
      state.consecutiveBankruptMonths = 0;
    }

    addXp(25);
  }

  function applyOfflineProgress(loadedState, { now = Date.now() } = {}) {
    if (state.phase !== 'playing' || state.isBankrupt) return null;
    const last = Number(loadedState?.lastSavedAt) || now;
    const elapsedMs = clamp(now - last, 0, TIME_CONFIG.offlineCapMs);
    if (elapsedMs < 5_000) return null;

    // Tukang construction timers keep running in real time while offline!
    const tukangBefore = (state.tukangQueue || []).length;
    const realSecOffline = elapsedMs / 1000;
    advanceTukangTimers(realSecOffline);
    const tukangFinished = Math.max(0, tukangBefore - (state.tukangQueue || []).length);

    const isJuragan = Boolean(loadedState?.isJuragan || loadedState?.isVip);
    const slowdown = isJuragan ? TIME_CONFIG.offlineSlowdownJuragan : TIME_CONFIG.offlineSlowdown;
    const effectiveGameHours = Math.min(
      isJuragan ? 2 * TIME_CONFIG.daysPerMonth * TIME_CONFIG.hoursPerDay : 30 * 24,
      elapsedMs / (TIME_CONFIG.msPerGameHour * slowdown)
    );

    const cashBefore = state.cash;
    const appBefore = (state.applicants || []).length;
    const track = { rent: 0, business: 0 };
    offlineTrack = track;
    try {
      if (effectiveGameHours > 0) {
        const steps = Math.min(120, Math.max(1, Math.ceil(effectiveGameHours / 2)));
        const perStep = effectiveGameHours / steps;
        for (let i = 0; i < steps; i += 1) {
          if (state.isBankrupt) break;
          processHourlySimulation(perStep, 0);
        }
      }

      // Auto-collect accumulated offline non-delinquent drops when away >= 1 real minute
      if (elapsedMs >= 60_000) {
        collectAllAccruedInternal({ silent: true });
      }
    } finally {
      offlineTrack = null;
    }

    if (elapsedMs < 60_000) {
      return null;
    }

    const notes = [];
    if (tukangFinished > 0) {
      notes.push(`${tukangFinished} proyek tukang selesai saat kamu offline`);
    }
    const appAfter = (state.applicants || []).length;
    if (appAfter < appBefore) {
      notes.push(`${appBefore - appAfter} calon penghuni capek menunggu & pergi`);
    }

    return {
      elapsedMinutes: Math.round(elapsedMs / 60_000),
      gameHoursSimulated: Number(effectiveGameHours.toFixed(1)),
      rentDelta: track.rent,
      businessDelta: track.business,
      cashDelta: state.cash - cashBefore,
      tukangFinished,
      notes,
    };
  }

  function resolveBankLoanCfg(loanId) {
    const aliasMap = {
      kur_mikro: 'kur',
      modal_kerja: 'sedang',
      ekspansi: 'besar',
      konstruksi_agung: 'besar',
    };
    const key = aliasMap[loanId] || loanId;
    return BANK_LOANS.find((l) => l.id === key) || null;
  }

  function resolvePinjolLoanCfg(loanId) {
    const aliasMap = {
      danacepat: 'pinjol_kilat',
      dompetdarurat: 'pinjol_santai',
      kilatmaxi: 'pinjol_sultan',
    };
    const key = aliasMap[loanId] || loanId;
    return PINJOL_LOANS.find((l) => l.id === key) || null;
  }

  function resolveMegaId(megaId) {
    const aliasMap = {
      skyPoolBar: 'sky_pool',
      bioskopFoodcourt: 'bioskop_foodcourt',
    };
    return aliasMap[megaId] || megaId;
  }

  function resolveAdId(adId) {
    const aliasMap = {
      gratisan: 'brosur',
      grupWa: 'brosur',
      igAds: 'aplikasi',
      influencer: 'medsos',
    };
    return aliasMap[adId] || adId;
  }

  // ---------- Public API Actions ----------

  const store = {
    getState() {
      return state;
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    subscribeParticles(listener) {
      particleListeners.add(listener);
      return () => particleListeners.delete(listener);
    },

    // --- Intro & Setup ---
    advanceComic() {
      if (state.phase !== 'intro') return;
      sfx.play('click');
      if (state.comicPage < 2) {
        state.comicPage += 1;
      } else {
        state.phase = 'setup';
      }
      emit();
    },

    skipComic() {
      sfx.play('click');
      state.phase = 'setup';
      emit();
    },

    createNewKos(kosName, ownerName) {
      const cleanKos = String(kosName || '').trim() || 'Kos Sejahtera';
      const cleanOwner = String(ownerName || '').trim() || 'Papi Budi';
      state.kosName = cleanKos.slice(0, 28);
      state.ownerName = cleanOwner.slice(0, 24);
      state.phase = 'playing';
      state.lastSavedAt = Date.now();
      lastTickWallMs = state.lastSavedAt;
      sfx.play('good');
      addToast(`Selamat datang di ${state.kosName}, ${state.ownerName}!`, 'good');
      emit(true);
    },

    renameKos(kosName, ownerName) {
      const cleanKos = String(kosName || '').trim();
      const cleanOwner = String(ownerName || '').trim();
      if (!cleanKos && !cleanOwner) {
        return { ok: false, reason: 'Isi nama kos atau nama juragan baru.' };
      }

      if ((state.renameCards || 0) > 0) {
        state.renameCards -= 1;
      } else if ((state.diamonds || 0) >= RENAME_CARD_COST) {
        state.diamonds -= RENAME_CARD_COST;
      } else {
        return { ok: false, reason: `Butuh Kartu ganti nama (${RENAME_CARD_COST} Diamond).` };
      }

      if (cleanKos) state.kosName = cleanKos.slice(0, 28);
      if (cleanOwner) state.ownerName = cleanOwner.slice(0, 24);
      sfx.play('good');
      addToast(`Identitas kos diperbarui: ${state.kosName} (${state.ownerName})!`, 'good');
      emit();
      return { ok: true, kosName: state.kosName, ownerName: state.ownerName };
    },

    // --- Simulation Tick ---
    tick(dtSec) {
      if (state.phase !== 'playing' || state.speed <= 0 || state.isBankrupt) return;
      const now = Date.now();
      if (lastTickWallMs > 0 && now - lastTickWallMs >= 15_000) {
        store.syncOfflineCatchup(now);
        return;
      }
      lastTickWallMs = now;
      const clampedDt = clamp(Number(dtSec) || 0, 0, 2.0);
      if (clampedDt <= 0) return;
      const deltaGameHours = ((clampedDt * 1000) / TIME_CONFIG.msPerGameHour) * state.speed;
      const deltaRealSecScaled = clampedDt * state.speed;
      processHourlySimulation(deltaGameHours, deltaRealSecScaled);
      emit();
    },

    // --- Rooms & Floors (EXACT 1:1 Tukang vs Instant!) ---

    // TUKANG: Unlock room (1m F1-F4 / 2m F5-F8, 2x cost Kos 2/3)
    unlockRoom(propertyId, roomId) {
      const { prop, room } = findRoom(propertyId, roomId);
      if (!prop || !room || room.unlocked) return { ok: false, reason: 'Kamar sudah terbuka.' };
      if (prop.id === 'kos_cabang' && !prop.renovated) {
        return { ok: false, reason: 'Renovasi Kos Kedua dulu sebelum membuka kamar tambahan.' };
      }
      if (!canUseTukang()) return { ok: false, reason: 'Semua tukang sedang sibuk!' };
      if (
        (state.tukangQueue || []).some(
          (t) =>
            t.type === 'unlockRoom' &&
            (t.propertyId || 'kos_utama') === propertyId &&
            t.roomId === room.id
        )
      ) {
        return { ok: false, reason: 'Kamar ini sedang dikerjakan tukang.' };
      }

      const floorCfg = FLOOR_BUILD_CONFIG.roomUnlockCostByFloor[room.floor] || { cost: 2_800_000, buildMinutes: 1 };
      const mult = propertyId === 'kos_utama' ? 1 : FLOOR_BUILD_CONFIG.sideUnlockMultiplier;
      const cost = room.unlockCost || floorCfg.cost * mult;
      const durationMinutes = room.unlockMinutes || floorCfg.buildMinutes;

      if (state.cash < cost) return { ok: false, reason: 'Uang kos belum cukup.' };

      state.cash -= cost;
      enqueueTukang({
        type: 'unlockRoom',
        label: `Buka Kamar ${room.code}`,
        propertyId,
        roomId: room.id,
        durationMinutes,
      });
      sfx.play('pay');
      addToast(`Tukang mulai merenovasi Kamar ${room.code} (${durationMinutes} menit)!`, 'info');
      emit();
      return { ok: true, cost, durationMinutes };
    },

    // 100% INSTANT (0 Tukang, 0 tunggu!): Upgrade fasilitas kamar!
    upgradeRoomFacility(propertyId, roomId, facilityId) {
      const { prop, room } = findRoom(propertyId, roomId);
      const fac = ROOM_FACILITY_MAP[facilityId];
      if (!prop || !room || !room.unlocked || !fac) {
        return { ok: false, reason: 'Kamar atau fasilitas tidak valid.' };
      }

      const currentLv = Number(room.facilities?.[facilityId]) || 0;
      const nextCfg = fac.levels[currentLv];
      if (!nextCfg) return { ok: false, reason: 'Fasilitas sudah level maksimal.' };
      if (nextCfg.aptOnly && !prop.isApartment) {
        return { ok: false, reason: 'Level ini hanya tersedia setelah konversi Apartemen.' };
      }
      if (state.cash < nextCfg.cost) return { ok: false, reason: 'Uang kos belum cukup.' };

      state.cash -= nextCfg.cost;
      room.facilities = { ...room.facilities, [facilityId]: nextCfg.level };

      const marketRent = computeRoomReferenceRent(room, prop, state);
      if (room.tenant) {
        addOrReplaceMoodBuff(room.tenant, 'room_upgrade', 'Fasilitas kamar di-upgrade', 6, 14);
        const maxAbility = room.tenant.maxRent || room.tenant.budget || marketRent;
        const targetRent = Math.min(marketRent, Math.floor(maxAbility / 50_000) * 50_000);
        if (targetRent > room.rent) {
          room.rent = targetRent;
        }
        room.tenant.happiness = computeTenantHappiness(room, prop, state);
      } else if (room.rent < marketRent) {
        room.rent = marketRent;
      }

      const xpGain = 25 + Math.min(100, Math.floor(nextCfg.cost / 1_000_000) * 10);
      updateStat('roomUpgrades', 1);
      addXp(xpGain);
      sfx.play('build');
      addToast(`${fac.name} Kamar ${room.code} langsung naik ke Lv ${nextCfg.level} (+${xpGain} XP)!`, 'good');
      emit();
      return { ok: true, level: nextCfg.level, cost: nextCfg.cost, xpGain };
    },

    // 100% INSTANT (0 Tukang, -10% diskon 1 lantai): Batch upgrade!
    batchUpgradeFloor(propertyId, floorNumber, facilityId) {
      const prop = state.properties[propertyId];
      const fac = ROOM_FACILITY_MAP[facilityId];
      if (!prop || !prop.owned || !fac) return { ok: false, reason: 'Data tidak valid.' };

      const floorRooms = prop.rooms.filter((r) => r.floor === floorNumber && r.unlocked);
      let upgraded = 0;
      let totalSpent = 0;
      let totalXp = 0;

      for (const room of floorRooms) {
        const curLv = Number(room.facilities?.[facilityId]) || 0;
        const nextCfg = fac.levels[curLv];
        if (!nextCfg) continue;
        if (nextCfg.aptOnly && !prop.isApartment) continue;
        const discountedCost = Math.round(nextCfg.cost * 0.9);
        if (state.cash < discountedCost) break;

        state.cash -= discountedCost;
        totalSpent += discountedCost;
        room.facilities = { ...room.facilities, [facilityId]: nextCfg.level };

        const marketRent = computeRoomReferenceRent(room, prop, state);
        if (room.tenant) {
          addOrReplaceMoodBuff(room.tenant, 'room_upgrade', 'Fasilitas kamar di-upgrade', 6, 14);
          const maxAbility = room.tenant.maxRent || room.tenant.budget || marketRent;
          const targetRent = Math.min(marketRent, Math.floor(maxAbility / 50_000) * 50_000);
          if (targetRent > room.rent) room.rent = targetRent;
          room.tenant.happiness = computeTenantHappiness(room, prop, state);
        } else if (room.rent < marketRent) {
          room.rent = marketRent;
        }

        const roomXp = 25 + Math.min(100, Math.floor(discountedCost / 1_000_000) * 10);
        totalXp += roomXp;
        upgraded += 1;
        updateStat('roomUpgrades', 1);
      }

      if (upgraded === 0) {
        return { ok: false, reason: 'Tidak ada kamar yang bisa di-upgrade atau kas kurang.' };
      }

      addXp(totalXp);
      sfx.play('build');
      addToast(
        `Batch upgrade ${fac.name} instan di ${upgraded} kamar Lt ${floorNumber} (-${formatShortRp(totalSpent)})!`,
        'good'
      );
      emit();
      return { ok: true, upgraded, totalSpent, xpGain: totalXp };
    },

    setRoomRent(propertyId, roomId, newRent) {
      const { prop, room } = findRoom(propertyId, roomId);
      if (!prop || !room || !room.unlocked) return { ok: false };
      const parsed = Math.round(clamp(Number(newRent) || INITIAL_CONFIG.baseRent, 300_000, 50_000_000) / 50_000) * 50_000;
      room.rent = parsed;
      if (room.tenant) {
        room.tenant.happiness = computeTenantHappiness(room, prop, state);
      }
      sfx.play('click');
      emit();
      return { ok: true, rent: parsed };
    },

    repairRoom(propertyId, roomId) {
      const { room } = findRoom(propertyId, roomId);
      if (!room || !room.unlocked) return { ok: false };
      const missing = Math.max(0, 100 - room.condition);
      if (missing <= 0) return { ok: false, reason: 'Kondisi kamar sudah prima.' };
      const cost = Math.max(20_000, Math.round(missing * 20_000));
      if (state.cash < cost) return { ok: false, reason: 'Uang kos belum cukup.' };

      state.cash -= cost;
      room.condition = 100;
      updateStat('roomsMaintained', 1);
      addXp(8);
      sfx.play('build');
      addToast(`Kamar ${room.code} diperbaiki hingga 100%!`, 'good');
      emit();
      return { ok: true, cost };
    },

    repairAllRooms(propertyId = null) {
      let totalCost = 0;
      let count = 0;
      const targets = propertyId ? [state.properties[propertyId]] : Object.values(state.properties);

      for (const prop of targets) {
        if (!prop || !prop.owned) continue;
        for (const room of prop.rooms) {
          if (!room.unlocked || (room.condition >= 100 && !room.breakdown)) continue;
          const cost = Math.max(20_000, Math.round((100 - room.condition) * 20_000));
          if (state.cash >= cost) {
            state.cash -= cost;
            room.condition = 100;
            room.breakdown = null;
            totalCost += cost;
            count += 1;
          }
        }
      }

      if (count === 0) return { ok: false, reason: 'Semua kamar sudah terawat atau kas tidak cukup.' };
      updateStat('roomsMaintained', count);
      addXp(count * 6);
      sfx.play('build');
      addToast(`${count} kamar diperbaiki menyeluruh (-${formatShortRp(totalCost)})!`, 'good');
      emit();
      return { ok: true, count, totalCost };
    },

    cleanRoom(propertyId, roomId) {
      const { room } = findRoom(propertyId, roomId);
      if (!room || !room.unlocked) return { ok: false };
      const cost = 40_000;
      if (state.cash < cost) return { ok: false, reason: 'Uang kos belum cukup.' };
      state.cash -= cost;
      room.dirty = 0;
      state.cleanliness = clamp(state.cleanliness + 4, 0, 100);
      updateStat('roomsMaintained', 1);
      addXp(6);
      sfx.play('good');
      emit();
      return { ok: true };
    },

    fixRoomBreakdown(propertyId, roomId) {
      const { room } = findRoom(propertyId, roomId);
      if (!room || !room.breakdown) return { ok: false };
      const cost = room.breakdown.repairCost || 400_000;
      if (state.cash < cost) return { ok: false, reason: 'Uang kos belum cukup.' };
      state.cash -= cost;
      room.breakdown = null;
      room.condition = clamp(room.condition + 15, 0, 100);
      updateStat('roomsMaintained', 1);
      addXp(12);
      sfx.play('build');
      addToast(`Kerusakan di kamar ${room.code} berhasil diperbaiki!`, 'good');
      emit();
      return { ok: true };
    },

    evictTenant(propertyId, roomId) {
      const { room } = findRoom(propertyId, roomId);
      if (!room || !room.tenant) return { ok: false };
      const name = room.tenant.name;
      room.tenant = null;
      room.accrued = 0;
      state.reputation = clamp(state.reputation - 2, 0, 100);
      sfx.play('tenantOut');
      addToast(`${name} dikeluarkan dari kamar ${room.code}.`, 'warn');
      emit();
      return { ok: true };
    },

    // Pindah (Rp 150rb) atau Tukar (Rp 300rb) penghuni, cooldown 7 hari, +3 mood 7 hari
    moveOrSwapTenant(fromPropId, fromRoomId, toPropId, toRoomId) {
      const { prop: fromProp, room: fromRoom } = findRoom(fromPropId, fromRoomId);
      const { prop: toProp, room: toRoom } = findRoom(toPropId, toRoomId);
      if (!fromProp || !fromRoom || !fromRoom.tenant) {
        return { ok: false, reason: 'Kamar asal tidak memiliki penghuni.' };
      }
      if (!toProp || !toProp.owned || !toRoom || !toRoom.unlocked) {
        return { ok: false, reason: 'Kamar tujuan belum terbuka.' };
      }
      if (fromProp.id === toProp.id && fromRoom.id === toRoom.id) {
        return { ok: false, reason: 'Pilih kamar tujuan yang berbeda.' };
      }
      if ((fromRoom.tenant.moveCooldownDays || 0) > 0) {
        return { ok: false, reason: `Tunggu ${fromRoom.tenant.moveCooldownDays} hari lagi sebelum pindah kamar.` };
      }
      if (toRoom.tenant && (toRoom.tenant.moveCooldownDays || 0) > 0) {
        return { ok: false, reason: `Penghuni kamar tujuan masih cooldown (${toRoom.tenant.moveCooldownDays} hari).` };
      }

      const isSwap = Boolean(toRoom.tenant);
      const cost = isSwap ? INITIAL_CONFIG.swapTenantCost : INITIAL_CONFIG.moveTenantCost;
      if (state.cash < cost) return { ok: false, reason: `Uang kos belum cukup (butuh ${formatShortRp(cost)}).` };

      state.cash -= cost;
      const tenantA = fromRoom.tenant;
      const tenantB = toRoom.tenant;
      const accruedA = fromRoom.accrued || 0;
      const accruedB = toRoom.accrued || 0;

      toRoom.tenant = tenantA;
      toRoom.accrued = accruedA;
      fromRoom.tenant = tenantB;
      fromRoom.accrued = accruedB;

      tenantA.moveCooldownDays = INITIAL_CONFIG.moveCooldownDays;
      addOrReplaceMoodBuff(tenantA, 'move_room', 'Suasana kamar baru', 3, 7);
      tenantA.happiness = computeTenantHappiness(toRoom, toProp, state);

      if (tenantB) {
        tenantB.moveCooldownDays = INITIAL_CONFIG.moveCooldownDays;
        addOrReplaceMoodBuff(tenantB, 'move_room', 'Suasana kamar baru', 3, 7);
        tenantB.happiness = computeTenantHappiness(fromRoom, fromProp, state);
      }

      sfx.play('good');
      addToast(
        isSwap
          ? `${tenantA.name} & ${tenantB.name} bertukar kamar (${formatShortRp(cost)})!`
          : `${tenantA.name} dipindahkan ke Kamar ${toRoom.code} (${formatShortRp(cost)})!`,
        'good'
      );
      emit();
      return { ok: true, isSwap, cost };
    },

    // Beri peringatan SP1 / SP2 / SP3 (cooldown 7d, tertib 30d, -4/-8/-12 mood 14d, -4 bond)
    warnTenant(propertyId, roomId) {
      const { prop, room } = findRoom(propertyId, roomId);
      if (!prop || !room || !room.tenant) {
        return { ok: false, reason: 'Tidak ada penghuni di kamar ini.' };
      }
      const tenant = room.tenant;
      if ((tenant.warnCooldownDays || 0) > 0) {
        return { ok: false, reason: `Penghuni baru diperingatkan (cooldown ${tenant.warnCooldownDays} hari).` };
      }
      if ((tenant.warnings || 0) >= 3) {
        return { ok: false, reason: 'Penghuni sudah mencapai SP3.' };
      }

      const nextSp = (tenant.warnings || 0) + 1;
      const moodPenalty = nextSp === 1 ? -4 : nextSp === 2 ? -8 : -12;
      tenant.warnings = nextSp;
      tenant.warnCooldownDays = INITIAL_CONFIG.warnCooldownDays;
      tenant.behavedDays = INITIAL_CONFIG.warnBehavedDays;
      tenant.bond = clamp((tenant.bond ?? 50) - 4, 0, 100);
      tenant.hearts = Math.min(5, Math.floor(tenant.bond / 20));
      tenant.affinity = tenant.hearts;
      addOrReplaceMoodBuff(tenant, 'warning_sp', `Surat Peringatan SP${nextSp}`, moodPenalty, 14);
      tenant.happiness = computeTenantHappiness(room, prop, state);

      sfx.play('warn');
      addToast(`SP${nextSp} diberikan ke ${tenant.name} (tertib 30 hari, mood ${moodPenalty}).`, 'warn');
      emit();
      return { ok: true, warningLevel: nextSp, moodPenalty };
    },

    // Tagih tunggakan: 'soft' (min(80%, 30%+10%*hearts), 50%, tanpa penalti) vs 'hard' (50%, 100%, selalu -15 mood 14d & -4 bond)
    collectTenantArrears(propertyId, roomId, mode = 'soft') {
      const { prop, room } = findRoom(propertyId, roomId);
      if (!prop || !room || !room.tenant || !(room.tenant.arrears > 0)) {
        return { ok: false, reason: 'Tidak ada tunggakan di kamar ini.' };
      }
      const tenant = room.tenant;
      if ((tenant.arrearsCollectCooldownDays || 0) > 0) {
        return {
          ok: false,
          reason: `Penagihan baru dilakukan (cooldown ${tenant.arrearsCollectCooldownDays} hari).`,
        };
      }

      const cleanMode = mode === 'hard' ? 'hard' : 'soft';
      tenant.arrearsCollectCooldownDays = INITIAL_CONFIG.arrearsCooldownDays;
      const hearts = tenant.hearts ?? Math.min(5, Math.floor((tenant.bond ?? 50) / 20));
      let collected = 0;
      let success = false;

      if (cleanMode === 'hard') {
        addOrReplaceMoodBuff(tenant, 'hard_collect', 'Ditagih keras', -15, 14);
        tenant.bond = clamp((tenant.bond ?? 50) - 4, 0, 100);
        tenant.hearts = Math.min(5, Math.floor(tenant.bond / 20));
        tenant.affinity = tenant.hearts;
        success = rng() < 0.5;
        if (success) {
          collected = Math.round(tenant.arrears);
          tenant.arrears = 0;
        }
      } else {
        const chance = Math.min(0.8, 0.3 + 0.1 * hearts);
        success = rng() < chance;
        if (success) {
          collected = Math.round(tenant.arrears * 0.5);
          tenant.arrears = Math.max(0, Math.round(tenant.arrears - collected));
          if (tenant.arrears < 10_000) tenant.arrears = 0;
        }
      }

      if (collected > 0) {
        state.cash += collected;
        state.monthLedger.rentIncome += collected;
        sfx.play('cash');
        emitParticle('coin', `+${formatShortRp(collected)}`);
        addToast(`Penagihan (${cleanMode === 'hard' ? 'keras' : 'baik-baik'}) berhasil! +${formatShortRp(collected)}`, 'good');
      } else {
        sfx.play('warn');
        addToast(
          cleanMode === 'hard'
            ? `${tenant.name} belum mampu membayar meski ditagih keras.`
            : `${tenant.name} berjanji segera melunasi tunggakannya.`,
          'warn'
        );
      }

      tenant.happiness = computeTenantHappiness(room, prop, state);
      emit();
      return { ok: true, mode: cleanMode, success, amount: collected, remainingArrears: tenant.arrears };
    },

    // TUKANG: Build floor (F2 Rp 25jt 15m, F3 50jt 30m, F4 75jt 60m Lv12, F5-F8 Apt)
    buildFloor(propertyId = 'kos_utama') {
      const prop = state.properties[propertyId];
      if (!prop || !prop.owned) return { ok: false, reason: 'Properti belum dimiliki.' };
      if (prop.id === 'kos_cabang' && !prop.renovated) {
        return { ok: false, reason: 'Renovasi Kos Kedua dulu sebelum menambah lantai.' };
      }
      const nextFloor = prop.floors + 1;
      const maxAllowed = prop.isApartment ? FLOOR_BUILD_CONFIG.maxApartmentFloors : prop.maxFloors;
      if (nextFloor > maxAllowed) {
        return { ok: false, reason: 'Lantai sudah mencapai batas maksimal gedung ini.' };
      }
      const cfg = FLOOR_BUILD_CONFIG.costByFloor[nextFloor];
      if (!cfg) return { ok: false, reason: 'Konfigurasi lantai tidak ditemukan.' };
      if (cfg.aptOnly && !prop.isApartment) {
        return { ok: false, reason: 'Konversi ke Apartemen dulu untuk membangun lantai 5 sampai 8.' };
      }
      if (state.level < cfg.minLevel) {
        return { ok: false, reason: `Butuh Level ${cfg.minLevel} untuk membangun Lantai ${nextFloor}.` };
      }
      if (!canUseTukang()) return { ok: false, reason: 'Semua tukang sedang sibuk!' };
      if ((state.tukangQueue || []).some((t) => t.type === 'buildFloor' && t.propertyId === propertyId)) {
        return { ok: false, reason: 'Pembangunan lantai sedang berjalan di gedung ini.' };
      }

      const isSide = propertyId !== 'kos_utama';
      const cost = isSide ? cfg.cost * FLOOR_BUILD_CONFIG.sideFloorCostMultiplier : cfg.cost;
      const durationMinutes = isSide ? (cfg.sideBuildMinutes || cfg.buildMinutes) : cfg.buildMinutes;
      if (state.cash < cost) return { ok: false, reason: 'Uang kos belum cukup.' };

      state.cash -= cost;
      enqueueTukang({
        type: 'buildFloor',
        label: `Bangun Lantai ${nextFloor} (${prop.name})`,
        propertyId,
        targetFloor: nextFloor,
        durationMinutes,
      });
      sfx.play('pay');
      addToast(`Konstruksi Lantai ${nextFloor} dimulai (${durationMinutes} menit Tukang)!`, 'good');
      emit();
      return { ok: true, cost, durationMinutes };
    },

    // --- Rent & Business Drops Collection ---
    collectRoomAccrued(propertyId, roomId) {
      const { room } = findRoom(propertyId, roomId);
      if (!room || !room.tenant) return { ok: false, reason: 'Kamar tidak berpenghuni.' };
      if ((room.tenant.arrears || 0) > 0) {
        return { ok: false, reason: 'Penghuni sedang menunggak, gunakan fitur Tagih Tunggakan.' };
      }
      const amount = Math.round(room.accrued || 0);
      if (amount <= 0) return { ok: false, reason: 'Belum ada koin sewa terkumpul.' };

      room.accrued = 0;
      state.cash += amount;
      state.monthLedger.rentIncome += amount;
      updateStat('dropsCollected', 1);
      sfx.play('cash');
      emitParticle('coin', `+${formatShortRp(amount)}`);
      emit();
      return { ok: true, amount };
    },

    collectLotAccrued(lotId) {
      const idx = state.landLots.findIndex((l) => l.id === lotId);
      if (idx === -1) return { ok: false, reason: 'Kavling tidak ditemukan.' };
      const lot = state.landLots[idx];
      if (!lot.owned || !lot.businessId) return { ok: false, reason: 'Belum ada usaha di kavling ini.' };
      const amount = Math.round(lot.accrued || 0);
      if (amount <= 0) return { ok: false, reason: 'Belum ada hasil usaha terkumpul.' };

      const nextLots = [...state.landLots];
      nextLots[idx] = { ...lot, accrued: 0, pendingIncome: 0 };
      state.landLots = nextLots;
      state.cash += amount;
      state.monthLedger.lotIncome += amount;
      updateStat('dropsCollected', 1);
      sfx.play('cash');
      emitParticle('coin', `+${formatShortRp(amount)}`);
      emit();
      return { ok: true, amount };
    },

    collectDrop(dropId) {
      const drop = (state.moneyDrops || []).find((d) => d.id === dropId);
      if (!drop) return 0;
      state.cash += drop.amount;
      if (drop.source === 'rent') state.monthLedger.rentIncome += drop.amount;
      else if (drop.source === 'lot') state.monthLedger.lotIncome += drop.amount;
      else state.monthLedger.otherIncome += drop.amount;

      state.moneyDrops = state.moneyDrops.filter((d) => d.id !== dropId);
      updateStat('dropsCollected', 1);
      sfx.play('cash');
      emitParticle('coin', `+${formatShortRp(drop.amount)}`);
      emit();
      return drop.amount;
    },

    collectAllDrops() {
      const total = collectAllAccruedInternal({ silent: false });
      if (total > 0) emit();
      return total;
    },

    // --- Applicants & Ads (0 DP!) ---
    toggleRegistration() {
      state.registrationOpen = !state.registrationOpen;
      sfx.play('click');
      emit();
    },

    acceptApplicant(applicantId, propertyId = 'kos_utama', roomId = null) {
      const appIdx = state.applicants.findIndex((a) => a.id === applicantId);
      if (appIdx === -1) return { ok: false, reason: 'Pelamar tidak ditemukan.' };
      const applicant = state.applicants[appIdx];

      const prop = state.properties[propertyId];
      if (!prop || !prop.owned) return { ok: false, reason: 'Properti tidak valid.' };

      const targetRoom = roomId
        ? prop.rooms.find(
            (r) =>
              (r.id === roomId || r.code === roomId || r.id === `r_${roomId}`) &&
              r.unlocked &&
              !r.tenant
          )
        : prop.rooms.find((r) => r.unlocked && !r.tenant);

      if (!targetRoom) {
        return { ok: false, reason: 'Tidak ada kamar kosong yang terbuka.' };
      }

      // Exact 1:1 auto-calculated rent, NO upfront deposit (0 DP)!
      const marketRent = computeRoomReferenceRent(targetRoom, prop, state);
      const maxRent = applicant.maxRent || applicant.budget || INITIAL_CONFIG.baseRent;
      const autoRent = Math.max(300_000, Math.min(marketRent, Math.round((maxRent * 0.85) / 50_000) * 50_000));
      targetRoom.rent = autoRent;
      targetRoom.accrued = 0;

      targetRoom.tenant = {
        id: nextUid('ten'),
        name: applicant.name,
        jobId: applicant.jobId,
        jobName: applicant.jobName,
        jobIcon: applicant.jobIcon,
        maxRent,
        budget: maxRent,
        traits: [...applicant.traits],
        avatarColor: applicant.avatarColor,
        rgbWindow: applicant.rgbWindow,
        monthsStayed: 0,
        bond: 50,
        hearts: 2,
        affinity: 2,
        arrears: 0,
        isVvip: false,
        vvipDaysLeft: 0,
        warnings: 0,
        warnCooldownDays: 0,
        behavedDays: 0,
        moveCooldownDays: 0,
        arrearsCollectCooldownDays: 0,
        moodOffset: 0,
        moodBuffs: [],
        happiness: 75,
      };
      targetRoom.tenant.happiness = computeTenantHappiness(targetRoom, prop, state);

      state.applicants = state.applicants.filter((a) => a.id !== applicantId);

      updateStat('tenantsAccepted', 1);
      updateStat('peakOccupied', countTotalOccupiedRooms(state), 'max');
      addXp(25);
      sfx.play('tenantIn');
      addToast(
        `${applicant.name} menempati Kamar ${targetRoom.code} (sewa ${formatShortRp(autoRent)}/bln, koin masuk tiap 6 jam)!`,
        'good'
      );

      spawnChatForTenant(propertyId, targetRoom, 'welcome');
      emit();
      return { ok: true, roomCode: targetRoom.code, rent: autoRent };
    },

    rejectApplicant(applicantId) {
      state.applicants = state.applicants.filter((a) => a.id !== applicantId);
      sfx.play('close');
      emit();
    },

    rejectAllApplicants() {
      if ((state.applicants || []).length === 0) return { ok: false };
      const count = state.applicants.length;
      state.applicants = [];
      sfx.play('close');
      addToast(`${count} pelamar ditolak dari antrean.`, 'info');
      emit();
      return { ok: true, count };
    },

    startAdCampaign(campaignId) {
      const resolvedId = resolveAdId(campaignId);
      const ad = AD_CAMPAIGNS.find((c) => c.id === resolvedId);
      if (!ad) return { ok: false, reason: 'Kampanye iklan tidak ditemukan.' };
      if (ad.permanent && state.activeAds?.[ad.id]) {
        return { ok: false, reason: 'Spanduk permanen sudah terpasang.' };
      }
      if (state.cash < ad.cost) return { ok: false, reason: 'Uang kos belum cukup.' };

      state.cash -= ad.cost;
      state.activeAds = {
        ...(state.activeAds || {}),
        [ad.id]: {
          ...ad,
          remainingHours: ad.permanent ? Infinity : ad.durationHours,
          remainingDays: ad.permanent ? null : ad.durationDays,
        },
      };
      syncActiveAdCompat();

      for (let i = 0; i < ad.applicantsAdded; i += 1) {
        if (state.applicants.length >= 12) break;
        state.applicants = [
          ...state.applicants,
          generateApplicant(rng, state.applicantSeq, ad.qualityBoost),
        ];
        state.applicantSeq += 1;
      }

      updateStat('adsStarted', 1);
      addXp(15);
      sfx.play('good');
      addToast(`Iklan "${ad.name}" aktif! +${ad.applicantsAdded} pelamar datang.`, 'good');
      emit();
      return { ok: true };
    },

    // --- Shared Facilities (9 INSTAN + Lift 60m Tukang) & Mega Facilities ---
    upgradeSharedFacility(facilityId) {
      const legacyAlias = { parking: 'coveredParking', laundry: 'washer', garden: 'mushola' };
      const id = legacyAlias[facilityId] || facilityId;
      const fac = SHARED_FACILITY_MAP[id];
      if (!fac) return { ok: false, reason: 'Fasilitas tidak ditemukan.' };

      const curLv = Number(state.sharedFacilities?.[id]) || 0;
      const nextCfg = fac.levels[curLv];
      if (!nextCfg) return { ok: false, reason: 'Sudah level maksimal.' };

      if (fac.requiresFloors && (state.properties.kos_utama?.floors || 1) < fac.requiresFloors) {
        return { ok: false, reason: `${fac.name} membutuhkan Kos Utama minimal ${fac.requiresFloors} lantai.` };
      }
      if (state.cash < nextCfg.cost) return { ok: false, reason: 'Uang kos belum cukup.' };

      // ONLY 'lift' uses Tukang (60m)! All other 9 shared facilities are 100% INSTANT!
      if (fac.usesTukang) {
        if (!canUseTukang()) return { ok: false, reason: 'Semua tukang sedang sibuk!' };
        if ((state.tukangQueue || []).some((t) => (t.type === 'lift' || t.type === 'upgradeSharedFacility') && t.facilityId === id)) {
          return { ok: false, reason: `${fac.name} sedang dipasang oleh tukang.` };
        }
        state.cash -= nextCfg.cost;
        enqueueTukang({
          type: 'lift',
          label: `${fac.name} (60m)`,
          facilityId: id,
          targetLevel: nextCfg.level,
          durationMinutes: nextCfg.buildMinutes || 60,
        });
        sfx.play('pay');
        addToast(`Tukang mulai memasang ${fac.name} (${nextCfg.buildMinutes || 60} menit)!`, 'info');
        emit();
        return { ok: true, queued: true, durationMinutes: nextCfg.buildMinutes || 60 };
      }

      // 100% INSTANT for all 9 non-lift shared facilities!
      state.cash -= nextCfg.cost;
      state.sharedFacilities = {
        ...state.sharedFacilities,
        [id]: nextCfg.level,
      };
      const xpGain = 25 + Math.min(100, Math.floor(nextCfg.cost / 1_000_000) * 10);
      updateStat('sharedUpgrades', 1);
      addXp(xpGain);
      sfx.play('build');
      addToast(`${fac.name} langsung naik ke Lv ${nextCfg.level}: ${nextCfg.label} (+${xpGain} XP)!`, 'good');
      emit();
      return { ok: true, queued: false, level: nextCfg.level, xpGain };
    },

    buildMegaFacility(megaId) {
      const id = resolveMegaId(megaId);
      const mega = MEGA_FACILITIES.find((m) => m.id === id);
      if (!mega) return { ok: false, reason: 'Mega fasilitas tidak ditemukan.' };
      if (state.megaFacilities?.[id]) return { ok: false, reason: 'Sudah dibangun.' };
      if (mega.requiresMainAndBranchApt) {
        if (!state.properties.kos_utama?.isApartment || !state.properties.kos_cabang?.isApartment) {
          return { ok: false, reason: 'Butuh Kos Utama & Kos Kedua sudah menjadi Apartemen.' };
        }
      } else if (state.level < mega.minLevel) {
        return { ok: false, reason: `Terbuka di Level ${mega.minLevel}.` };
      }
      if (!canUseTukang()) return { ok: false, reason: 'Semua tukang sedang sibuk!' };
      if ((state.tukangQueue || []).some((t) => t.type === 'buildMegaFacility' && t.facilityId === id)) {
        return { ok: false, reason: 'Megafasilitas ini sedang dibangun tukang.' };
      }
      if (state.cash < mega.cost) return { ok: false, reason: 'Uang kos belum cukup.' };

      state.cash -= mega.cost;
      enqueueTukang({
        type: 'buildMegaFacility',
        label: mega.name,
        facilityId: mega.id,
        durationMinutes: mega.buildMinutes || 360,
      });
      sfx.play('pay');
      addToast(`Pembangunan ${mega.name} dimulai (${mega.buildMinutes} menit Tukang)!`, 'good');
      emit();
      return { ok: true, durationMinutes: mega.buildMinutes };
    },

    toggleSkyPool() {
      if (!state.megaFacilities?.sky_pool) {
        return { ok: false, reason: 'Sky Pool & Rooftop Bar belum dibangun.' };
      }
      state.skyPoolActive = !state.skyPoolActive;
      sfx.play('click');
      addToast(`Sky Pool & Rooftop Bar ${state.skyPoolActive ? 'DIAKTIFKAN (+5% sewa Kos 1 & 2)' : 'dinonaktifkan'}.`, 'info');
      emit();
      return { ok: true, active: state.skyPoolActive };
    },

    // --- Staff Teams, Penjaga Kos & Penjaga Toko ---
    setStaffTeamCount(teamId, count) {
      const cfg = STAFF_TEAMS[teamId];
      if (!cfg) return { ok: false, reason: 'Tim staf tidak dikenali.' };
      const target = clamp(Math.floor(Number(count) || 0), 0, cfg.maxCount);
      const curTeam = state.staffTeams?.[teamId] || { count: 0, level: 1 };
      state.staffTeams = {
        ...state.staffTeams,
        [teamId]: { ...curTeam, count: target },
      };
      state.staff = { ...state.staff, [teamId]: target > 0 };
      sfx.play('click');
      addToast(`${cfg.name} diatur menjadi ${target} orang.`, 'info');
      emit();
      return { ok: true, count: target };
    },

    trainStaffTeam(teamId) {
      const cfg = STAFF_TEAMS[teamId];
      if (!cfg) return { ok: false, reason: 'Tim staf tidak dikenali.' };
      const curTeam = state.staffTeams?.[teamId] || { count: 0, level: 1 };
      if (curTeam.count <= 0) {
        return { ok: false, reason: `Rekrut minimal 1 anggota ${cfg.name} sebelum melatih.` };
      }
      const nextLvCfg = cfg.levels[curTeam.level];
      if (!nextLvCfg) return { ok: false, reason: `${cfg.name} sudah level Profesional (maksimal).` };

      const cost = nextLvCfg.trainCostPerPerson * curTeam.count;
      if (state.cash < cost) {
        return { ok: false, reason: `Uang kos belum cukup (butuh ${formatShortRp(cost)}).` };
      }

      state.cash -= cost;
      state.staffTeams = {
        ...state.staffTeams,
        [teamId]: { ...curTeam, level: nextLvCfg.level },
      };
      addXp(30);
      sfx.play('good');
      addToast(`${cfg.name} naik tingkat ke ${nextLvCfg.label} (${formatShortRp(cost)})!`, 'good');
      emit();
      return { ok: true, level: nextLvCfg.level, cost };
    },

    setKeeperThreshold(val) {
      const allowed = INITIAL_CONFIG.keeperRepairThresholds;
      const parsed = Number(val);
      if (!allowed.includes(parsed)) {
        return { ok: false, reason: 'Batas rawat Penjaga Kos hanya boleh 50, 70, atau 90.' };
      }
      state.keeperRepairThreshold = parsed;
      sfx.play('click');
      addToast(`Penjaga Kos akan otomatis merawat kamar di bawah kondisi ${parsed}%.`, 'info');
      emit();
      return { ok: true, threshold: parsed };
    },

    setKeeperCollectMode(mode) {
      const allowed = ['auto', 'daily', 'manual'];
      if (!allowed.includes(mode)) {
        return { ok: false, reason: 'Mode penagihan Penjaga Kos tidak valid.' };
      }
      state.keeperCollectMode = mode;
      const labels = {
        auto: 'Otomatis tiap 6 jam',
        daily: '1x sehari (tiap pagi 06.00)',
        manual: 'Tidak (ambil sendiri)',
      };
      sfx.play('click');
      addToast(`Cara menagih Penjaga Kos diubah ke: ${labels[mode]}.`, 'info');
      emit();
      return { ok: true, mode };
    },

    hireStaff(roleId) {
      if (roleId === 'cleaner' || roleId === 'guard') {
        const cur = state.staffTeams?.[roleId]?.count || 0;
        return store.setStaffTeamCount(roleId, Math.max(1, cur));
      }
      if (roleId === 'shopkeeper') {
        return store.hireWarungKeeper();
      }
      if (roleId === 'keeper' || roleId === 'mandor') {
        if (state.staff?.keeper || state.staff?.mandor) {
          return { ok: false, reason: 'Penjaga Kos sudah aktif.' };
        }
        state.staff = { ...state.staff, keeper: true, mandor: true };
        addXp(25);
        sfx.play('good');
        addToast(
          `Penjaga Kos direkrut (gaji ${formatShortRp(computeKeeperSalary(state))}/bln)! Auto-pungut & auto-rawat aktif.`,
          'good'
        );
        emit();
        return { ok: true };
      }
      return { ok: false, reason: 'Staf tidak dikenali.' };
    },

    fireStaff(roleId) {
      if (roleId === 'cleaner' || roleId === 'guard') {
        return store.setStaffTeamCount(roleId, 0);
      }
      if (roleId === 'shopkeeper') {
        return store.fireWarungKeeper();
      }
      if (roleId === 'keeper' || roleId === 'mandor') {
        if (!state.staff?.keeper && !state.staff?.mandor) return { ok: false };
        state.staff = { ...state.staff, keeper: false, mandor: false };
        sfx.play('close');
        addToast('Penjaga Kos diberhentikan.', 'info');
        emit();
        return { ok: true };
      }
      return { ok: false };
    },

    kerjaBakti() {
      if ((state.kerjaBaktiCooldownDays || 0) > 0) {
        return {
          ok: false,
          reason: `Kerja bakti baru saja dilakukan (tunggu ${state.kerjaBaktiCooldownDays} hari lagi).`,
        };
      }
      const cost = INITIAL_CONFIG.kerjaBaktiCost;
      if (state.cash < cost) return { ok: false, reason: 'Uang kos belum cukup (butuh Rp 300rb).' };
      state.cash -= cost;
      state.kerjaBaktiCooldownDays = 7;
      state.cleanliness = clamp(state.cleanliness + INITIAL_CONFIG.kerjaBaktiCleanGain, 0, 100);
      for (const prop of Object.values(state.properties)) {
        if (!prop.owned) continue;
        for (const room of prop.rooms) {
          if (room.unlocked) {
            room.dirty = Math.max(0, (room.dirty || 0) - 35);
            if (room.tenant) {
              room.tenant.moodOffset = (room.tenant.moodOffset || 0) - INITIAL_CONFIG.kerjaBaktiMoodCost;
            }
          }
        }
      }
      updateStat('roomsMaintained', 1);
      addXp(15);
      sfx.play('good');
      addToast('Kerja bakti selesai! Kebersihan naik drastis (+30, cooldown 7 hari).', 'good');
      emit();
      return { ok: true };
    },

    // --- Warung Kopdes (Level 1 Unlock, 100% INSTANT, 15 Exact Pack Products!) ---
    openWarung() {
      if (state.warung.opened) return { ok: false, reason: 'Warung sudah dibuka.' };
      const tier1 = WARUNG_TIERS[0];
      if (state.level < tier1.minLevel) {
        return { ok: false, reason: `Warung Kopdes terbuka di Level ${tier1.minLevel}.` };
      }
      if (state.cash < WARUNG_OPEN_COST) return { ok: false, reason: 'Modal Rp 5jt belum cukup.' };

      state.cash -= WARUNG_OPEN_COST;

      // Bonus 1 pak starter gratis untuk seluruh 7 item Tier 1!
      const starterStock = { ...state.warung.stock };
      for (const prod of WARUNG_PRODUCTS) {
        if (prod.category === 1) {
          starterStock[prod.id] = (starterStock[prod.id] || 0) + prod.packSize;
        }
      }

      state.warung = {
        ...state.warung,
        opened: true,
        tier: 1,
        stock: starterStock,
      };

      // Memicu pencapaian 'Juragan warung' (+80 XP) -> langsung naik ke Level 2 (+Rp 200rb)!
      updateStat('warungOpened', 1, 'max');
      updateStat('warungTier', 1, 'max');

      sfx.play('achievement');
      emitParticle('confetti', 'Warung Kopdes Buka!');
      addToast('Warung Kopdes resmi dibuka dengan 1 pak starter gratis di semua item Tier 1!', 'good');
      emit();
      return { ok: true };
    },

    upgradeWarung() {
      if (!state.warung.opened) return store.openWarung();
      const nextTier = WARUNG_TIERS[state.warung.tier];
      if (!nextTier) return { ok: false, reason: 'Warung sudah mencapai level Hyper Kopdes!' };
      if (state.level < nextTier.minLevel) {
        return { ok: false, reason: `Upgrade ke ${nextTier.name} butuh Level ${nextTier.minLevel}.` };
      }
      if (state.cash < nextTier.cost) return { ok: false, reason: 'Uang kos belum cukup.' };

      state.cash -= nextTier.cost;

      // Bonus 1 pak starter gratis untuk tiap item baru terbuka di tier baru!
      const prevTier = WARUNG_TIERS[state.warung.tier - 1];
      const nextStock = { ...state.warung.stock };
      for (const prod of WARUNG_PRODUCTS) {
        if (prod.category > (prevTier?.unlockedCategories || 1) && prod.category <= nextTier.unlockedCategories) {
          nextStock[prod.id] = Math.min(nextTier.stockCap, (nextStock[prod.id] || 0) + prod.packSize);
        }
      }

      state.warung = { ...state.warung, tier: nextTier.level, stock: nextStock };
      updateStat('warungTier', nextTier.level, 'max');
      addXp(80);
      sfx.play('levelUp');
      emitParticle('confetti', `${nextTier.name}!`);
      addToast(`Warung naik kelas menjadi ${nextTier.name} (+bonus 1 pak gratis tiap item baru)!`, 'good');
      emit();
      return { ok: true, tier: nextTier.level };
    },

    // Restok per pak (packSize unit seharga packCost, 100% INSTANT!)
    restockProduct(productId, packs = 1) {
      if (!state.warung.opened) return { ok: false, reason: 'Buka warung dulu.' };
      const prod = WARUNG_PRODUCTS.find((p) => p.id === productId);
      const tierCfg = WARUNG_TIERS[state.warung.tier - 1];
      if (!prod || !tierCfg || prod.category > tierCfg.unlockedCategories) {
        return { ok: false, reason: 'Produk belum terbuka di tier warung saat ini.' };
      }
      const packCount = Math.max(1, Math.floor(Number(packs) || 1));
      const cur = state.warung.stock[productId] || 0;
      const maxAddUnits = Math.max(0, tierCfg.stockCap - cur);
      if (maxAddUnits < prod.packSize) {
        return { ok: false, reason: 'Rak produk ini sudah hampir penuh.' };
      }
      const actualPacks = Math.min(packCount, Math.floor(maxAddUnits / prod.packSize));
      const addUnits = actualPacks * prod.packSize;
      const cost = actualPacks * prod.packCost;
      if (state.cash < cost) return { ok: false, reason: 'Uang kos belum cukup.' };

      state.cash -= cost;
      state.warung = {
        ...state.warung,
        stock: { ...state.warung.stock, [productId]: cur + addUnits },
      };
      updateStat('warungRestocks', 1);
      sfx.play('pay');
      emit();
      return { ok: true, packs: actualPacks, addQty: addUnits, cost };
    },

    hireWarungKeeper() {
      if (!state.warung.opened) return { ok: false, reason: 'Buka warung dulu.' };
      if (state.warung.keeperHired) return { ok: false, reason: 'Penjaga Toko sudah aktif.' };
      state.warung = { ...state.warung, keeperHired: true, autoRestock: true };
      state.staff = { ...state.staff, shopkeeper: true };
      sfx.play('good');
      addToast(
        `Penjaga Toko direkrut (gaji ${formatShortRp(computeShopkeeperSalary(state))}/bln)! Auto-restok tiap pagi aktif.`,
        'good'
      );
      emit();
      return { ok: true };
    },

    fireWarungKeeper() {
      if (!state.warung.keeperHired) return { ok: false };
      state.warung = { ...state.warung, keeperHired: false };
      state.staff = { ...state.staff, shopkeeper: false };
      sfx.play('close');
      addToast('Penjaga Toko diberhentikan.', 'info');
      emit();
      return { ok: true };
    },

    toggleWarungAutoRestock() {
      if (!state.warung.keeperHired) return;
      state.warung = { ...state.warung, autoRestock: !state.warung.autoRestock };
      sfx.play('click');
      emit();
    },

    // --- Kavling (INSTAN beli/bongkar/gadai, TUKANG bangun/upgrade) ---
    buyLandLot(lotId) {
      const idx = state.landLots.findIndex((l) => l.id === lotId);
      if (idx === -1) return { ok: false, reason: 'Kavling tidak ditemukan.' };
      const lot = state.landLots[idx];
      if (lot.owned) return { ok: false, reason: 'Kavling sudah dimiliki.' };
      if (state.level < lot.minLevel) return { ok: false, reason: `Terbuka di Level ${lot.minLevel}.` };
      if (state.cash < lot.price) return { ok: false, reason: 'Uang kos belum cukup.' };

      state.cash -= lot.price;
      const nextLots = [...state.landLots];
      nextLots[idx] = { ...lot, owned: true };
      state.landLots = nextLots;
      updateStat('lotsOwned', nextLots.filter((l) => l.owned).length, 'max');
      addXp(65);
      sfx.play('achievement');
      addToast(`Kavling "${lot.name}" resmi jadi milikmu!`, 'good');
      emit();
      return { ok: true };
    },

    // TUKANG: Bangun usaha kavling (15m kecil / 60m menengah / 120m besar, max 2/jenis, danau only)
    buildLotBusiness(lotId, businessId) {
      const idx = state.landLots.findIndex((l) => l.id === lotId);
      const biz = LOT_BUSINESS_MAP[businessId];
      if (idx === -1 || !biz) return { ok: false, reason: 'Kavling atau bisnis tidak valid.' };
      const lot = state.landLots[idx];
      if (!lot.owned) return { ok: false, reason: 'Beli kavling ini dulu.' };
      if (lot.businessId) return { ok: false, reason: 'Sudah ada bisnis di kavling ini.' };
      if (biz.lakeOnly && lot.zone !== 'tepiDanau') {
        return { ok: false, reason: `${biz.name} hanya bisa dibangun di kavling Tepi Danau.` };
      }

      const activeSameType =
        state.landLots.filter((l) => l.businessId === biz.id).length +
        (state.tukangQueue || []).filter((t) => t.type === 'buildLotBusiness' && t.businessId === biz.id).length;
      if (activeSameType >= LOT_BUSINESS_MAX_PER_TYPE) {
        return { ok: false, reason: `Maksimal ${LOT_BUSINESS_MAX_PER_TYPE} unit usaha ${biz.name} di seluruh peta.` };
      }
      if (!canUseTukang()) return { ok: false, reason: 'Semua tukang sedang sibuk!' };
      if ((state.tukangQueue || []).some((t) => t.type === 'buildLotBusiness' && t.lotId === lotId)) {
        return { ok: false, reason: 'Kavling ini sedang dibangun tukang.' };
      }
      if (state.cash < biz.buildCost) return { ok: false, reason: 'Uang kos belum cukup.' };

      state.cash -= biz.buildCost;
      enqueueTukang({
        type: 'buildLotBusiness',
        label: `Bangun ${biz.name} (${lot.name})`,
        lotId,
        businessId: biz.id,
        durationMinutes: biz.buildMinutes,
      });
      sfx.play('pay');
      addToast(`Tukang mulai membangun ${biz.name} (${biz.buildMinutes} menit)!`, 'info');
      emit();
      return { ok: true, durationMinutes: biz.buildMinutes };
    },

    // TUKANG: Upgrade usaha kavling (Lv 1->6, cost round(buildCost * 0.6 * level), durasi 0.5x)
    upgradeLotBusiness(lotId) {
      const idx = state.landLots.findIndex((l) => l.id === lotId);
      if (idx === -1) return { ok: false };
      const lot = state.landLots[idx];
      const biz = LOT_BUSINESS_MAP[lot.businessId];
      if (!lot.owned || !biz) return { ok: false, reason: 'Belum ada bisnis di kavling ini.' };
      if (lot.level >= LOT_BUSINESS_MAX_LEVEL) {
        return { ok: false, reason: `Bisnis sudah level maksimal (Lv ${LOT_BUSINESS_MAX_LEVEL}).` };
      }
      if (!canUseTukang()) return { ok: false, reason: 'Semua tukang sedang sibuk!' };
      if ((state.tukangQueue || []).some((t) => t.type === 'upgradeLotBusiness' && t.lotId === lotId)) {
        return { ok: false, reason: 'Bisnis di kavling ini sedang di-upgrade tukang.' };
      }

      const cost = Math.round(biz.buildCost * 0.6 * lot.level);
      const durationMinutes = biz.upgradeMinutes || Math.ceil(biz.buildMinutes * 0.5);
      if (state.cash < cost) return { ok: false, reason: 'Uang kos belum cukup.' };

      state.cash -= cost;
      enqueueTukang({
        type: 'upgradeLotBusiness',
        label: `Upgrade ${biz.name} ke Lv ${lot.level + 1}`,
        lotId,
        targetLevel: lot.level + 1,
        cost,
        durationMinutes,
      });
      sfx.play('pay');
      addToast(`Tukang meng-upgrade ${biz.name} ke Lv ${lot.level + 1} (${durationMinutes} menit)!`, 'info');
      emit();
      return { ok: true, cost, durationMinutes };
    },

    // INSTAN: Bongkar usaha kavling (refund 10%)
    demolishLotBusiness(lotId) {
      const idx = state.landLots.findIndex((l) => l.id === lotId);
      if (idx === -1) return { ok: false, reason: 'Kavling tidak ditemukan.' };
      const lot = state.landLots[idx];
      if (!lot.owned || !lot.businessId) return { ok: false, reason: 'Tidak ada usaha di kavling ini.' };

      const biz = LOT_BUSINESS_MAP[lot.businessId];
      const baseInvested = lot.investedCost || biz?.buildCost || 0;
      const refund = Math.round(baseInvested * 0.1);

      state.cash += refund;
      const nextLots = [...state.landLots];
      nextLots[idx] = { ...lot, businessId: null, level: 0, investedCost: 0, accrued: 0, pendingIncome: 0 };
      state.landLots = nextLots;
      sfx.play('close');
      addToast(`${biz?.name || 'Usaha'} dibongkar (refund 10%: +${formatShortRp(refund)}).`, 'warn');
      emit();
      return { ok: true, refund };
    },

    // INSTAN: Gadai kavling (50% harga tanah, tenor 12 bulan)
    mortgageLandLot(lotId) {
      const idx = state.landLots.findIndex((l) => l.id === lotId);
      if (idx === -1) return { ok: false, reason: 'Kavling tidak ditemukan.' };
      const lot = state.landLots[idx];
      if (!lot.owned) return { ok: false, reason: 'Kavling belum dimiliki.' };
      if (lot.mortgaged) return { ok: false, reason: 'Kavling ini sedang dalam status gadai.' };

      const principal = Math.round(lot.price * 0.5);
      const tenorMonths = 12;
      const monthlyRate = 0.015;
      const principalPerMonth = Math.round(principal / tenorMonths);
      const interestPerMonth = Math.round(principal * monthlyRate);
      const monthlyPayment = principalPerMonth + interestPerMonth;

      state.cash += principal;
      const nextLots = [...state.landLots];
      nextLots[idx] = { ...lot, mortgaged: true };
      state.landLots = nextLots;

      state.loans = [
        ...state.loans,
        {
          id: nextUid('mort'),
          productId: `mortgage_${lot.id}`,
          mortgageLotId: lot.id,
          name: `Gadai ${lot.name}`,
          provider: 'Bank Nusantara',
          isPinjol: false,
          principal,
          monthlyRate,
          principalPerMonth,
          interestPerMonth,
          monthlyPayment,
          remainingMonths: tenorMonths,
          remainingBalance: principal,
          arrearsCount: 0,
        },
      ];
      sfx.play('cash');
      addToast(`Kavling "${lot.name}" digadaikan! Cair +${formatShortRp(principal)} (12 bulan).`, 'good');
      emit();
      return { ok: true, principal, monthlyPayment };
    },

    // --- Properti Ekspansi (Kos Kedua, Renovasi Annex, Kos Ketiga, Apartemen, Cottage, Rival, Pulau) ---
    buyProperty(propertyId, currency = 'cash') {
      const cat = PROPERTIES_CATALOG.find((p) => p.id === propertyId);
      const prop = state.properties[propertyId];
      if (!cat || !prop) return { ok: false, reason: 'Properti tidak ditemukan.' };
      if (prop.owned) return { ok: false, reason: 'Properti sudah dimiliki.' };

      if (propertyId === 'kos_ketiga') {
        if (currency === 'diamond') {
          if (state.diamonds < KOS_KETIGA_PURCHASE.diamondCost) {
            return { ok: false, reason: `Butuh ${KOS_KETIGA_PURCHASE.diamondCost} Diamond.` };
          }
          state.diamonds -= KOS_KETIGA_PURCHASE.diamondCost;
        } else {
          if (state.level < cat.minLevel) return { ok: false, reason: `Terbuka di Level ${cat.minLevel}.` };
          if (state.cash < KOS_KETIGA_PURCHASE.cashCost) return { ok: false, reason: 'Uang kos belum cukup (Rp 1M).' };
          state.cash -= KOS_KETIGA_PURCHASE.cashCost;
        }
        const rooms = createFloorRooms(1, 6, 'C', FLOOR_BUILD_CONFIG.sideUnlockMultiplier);
        state.properties = {
          ...state.properties,
          kos_ketiga: {
            ...prop,
            owned: true,
            renovated: true,
            floors: 1,
            maxFloors: cat.maxFloors,
            rooms,
          },
        };
        updateStat('propertiesOwned', Object.values(state.properties).filter((p) => p.owned).length, 'max');
        addXp(250);
        sfx.play('levelUp');
        emitParticle('confetti', 'Kos Ketiga Buka!');
        addToast('Kos Ketiga (Blok C) resmi dimiliki! Kamar C101 sampai C106 langsung siap huni!', 'good');
        emit();
        return { ok: true };
      }

      // kos_cabang: beli gedung Rp 180jt (INSTAN), lalu perlu renovateAnnex() Rp 90jt (30m Tukang)!
      if (state.level < cat.minLevel) return { ok: false, reason: `Terbuka di Level ${cat.minLevel}.` };
      if (state.cash < cat.buyCost) return { ok: false, reason: `Uang kos belum cukup (${formatShortRp(cat.buyCost)}).` };

      state.cash -= cat.buyCost;
      const rooms = createFloorRooms(1, cat.initialUnlockedRooms, cat.roomPrefix || '', FLOOR_BUILD_CONFIG.sideUnlockMultiplier);
      state.properties = {
        ...state.properties,
        [propertyId]: {
          ...prop,
          owned: true,
          renovated: !cat.requiresRenovation,
          floors: cat.initialFloors,
          maxFloors: cat.maxFloors,
          rooms,
        },
      };
      updateStat('propertiesOwned', Object.values(state.properties).filter((p) => p.owned).length, 'max');
      addXp(180);
      sfx.play('levelUp');
      emitParticle('confetti', `${cat.name} Dibeli!`);
      addToast(
        cat.requiresRenovation
          ? `${cat.name} dibeli! Lakukan Renovasi (${formatShortRp(cat.renovateCost)}, 30m Tukang) untuk membuka B101-B106.`
          : `${cat.name} resmi bergabung ke kerajaan kosmu!`,
        'good'
      );
      emit();
      return { ok: true };
    },

    // TUKANG: Renovasi Kos Kedua (Rp 90jt, 30m, +150 XP -> buka B101-B106)
    renovateAnnex() {
      const cat = PROPERTIES_CATALOG.find((p) => p.id === 'kos_cabang');
      const prop = state.properties.kos_cabang;
      if (!prop || !prop.owned) return { ok: false, reason: 'Beli gedung Kos Kedua dulu (Rp 180jt).' };
      if (prop.renovated) return { ok: false, reason: 'Kos Kedua sudah selesai direnovasi.' };
      if (!canUseTukang()) return { ok: false, reason: 'Semua tukang sedang sibuk!' };
      if ((state.tukangQueue || []).some((t) => t.type === 'renovateAnnex')) {
        return { ok: false, reason: 'Kos Kedua sedang direnovasi tukang.' };
      }
      const cost = cat?.renovateCost || 90_000_000;
      const durationMinutes = cat?.renovateMinutes || 30;
      if (state.cash < cost) return { ok: false, reason: 'Uang kos belum cukup (butuh Rp 90jt).' };

      state.cash -= cost;
      enqueueTukang({
        type: 'renovateAnnex',
        label: 'Renovasi Kos Kedua (B101-B106)',
        propertyId: 'kos_cabang',
        durationMinutes,
      });
      sfx.play('pay');
      addToast(`Tukang mulai merenovasi Kos Kedua (${durationMinutes} menit)!`, 'good');
      emit();
      return { ok: true, cost, durationMinutes };
    },

    // TUKANG: Konversi Apartemen (Rp 120jt / 800 Diamond, req 4 lantai, Main Lv18 / Branch Lv30, 240m, +400 XP)
    convertToApartment(propertyId = 'kos_utama', currency = 'cash') {
      const prop = state.properties[propertyId];
      if (!prop || !prop.owned) return { ok: false, reason: 'Properti belum dimiliki.' };
      if (prop.isApartment) return { ok: false, reason: 'Sudah dikonversi ke Apartemen.' };
      const minLv =
        propertyId === 'kos_utama' ? APARTMENT_CONVERSION.minLevelMain : APARTMENT_CONVERSION.minLevelBranch;
      if (state.level < minLv) {
        return { ok: false, reason: `Konversi Apartemen ${prop.name} terbuka di Level ${minLv}.` };
      }
      if ((prop.floors || 1) < APARTMENT_CONVERSION.minFloors) {
        return { ok: false, reason: `Gedung harus memiliki minimal ${APARTMENT_CONVERSION.minFloors} lantai.` };
      }
      if (!canUseTukang()) return { ok: false, reason: 'Semua tukang sedang sibuk!' };
      if ((state.tukangQueue || []).some((t) => t.type === 'convertToApartment' && t.propertyId === propertyId)) {
        return { ok: false, reason: 'Konversi apartemen gedung ini sedang dikerjakan tukang.' };
      }

      if (currency === 'diamond') {
        if (state.diamonds < APARTMENT_CONVERSION.diamondCost) {
          return { ok: false, reason: `Butuh ${APARTMENT_CONVERSION.diamondCost} Diamond.` };
        }
        state.diamonds -= APARTMENT_CONVERSION.diamondCost;
      } else {
        if (state.cash < APARTMENT_CONVERSION.cost) {
          return { ok: false, reason: 'Dana konversi Rp 120jt belum cukup.' };
        }
        state.cash -= APARTMENT_CONVERSION.cost;
      }

      enqueueTukang({
        type: 'convertToApartment',
        label: `Konversi Apartemen (${prop.name})`,
        propertyId,
        durationMinutes: APARTMENT_CONVERSION.buildMinutes,
      });
      sfx.play('pay');
      addToast(`Proyek konversi ${prop.name} ke Apartemen dimulai (${APARTMENT_CONVERSION.buildMinutes} menit Tukang)!`, 'good');
      emit();
      return { ok: true, durationMinutes: APARTMENT_CONVERSION.buildMinutes };
    },

    // TUKANG: Kos Terapung / Lake Cottage (4 cottage x 6 kamar, urut 1->4, req Main+Kos2 Apt, 360m, +600 XP)
    buyLakeCottage(cottageId) {
      const cot = LAKE_COTTAGES.find((c) => c.id === cottageId);
      if (!cot) return { ok: false, reason: 'Kos Terapung tidak ditemukan.' };
      if (state.lakeCottages?.[cottageId]) return { ok: false, reason: 'Sudah dimiliki.' };
      if (!state.properties.kos_utama?.isApartment || !state.properties.kos_cabang?.isApartment) {
        return { ok: false, reason: 'Butuh Kos Utama & Kos Kedua sudah menjadi Apartemen.' };
      }
      if (cot.requires && !state.lakeCottages?.[cot.requires]) {
        const reqName = LAKE_COTTAGES.find((c) => c.id === cot.requires)?.name;
        return { ok: false, reason: `Selesaikan "${reqName}" terlebih dahulu (harus berurutan 1-4).` };
      }
      if (!canUseTukang()) return { ok: false, reason: 'Semua tukang sedang sibuk!' };
      if ((state.tukangQueue || []).some((t) => t.type === 'buyLakeCottage' && t.cottageId === cottageId)) {
        return { ok: false, reason: `${cot.name} sedang dibangun tukang.` };
      }
      if (state.cash < cot.cost) return { ok: false, reason: 'Uang kos belum cukup.' };

      state.cash -= cot.cost;
      enqueueTukang({
        type: 'buyLakeCottage',
        label: `Bangun ${cot.name}`,
        cottageId: cot.id,
        durationMinutes: cot.buildMinutes,
      });
      sfx.play('pay');
      addToast(`Pembangunan ${cot.name} dimulai (${cot.buildMinutes} menit Tukang)!`, 'good');
      emit();
      return { ok: true, durationMinutes: cot.buildMinutes };
    },

    unlockCottageRoom(cottageId) {
      const cot = LAKE_COTTAGES.find((c) => c.id === cottageId);
      const cur = state.lakeCottages?.[cottageId];
      if (!cot || !cur) return { ok: false, reason: 'Cottage belum dimiliki.' };
      const maxRooms = cot.rooms || 6;
      const curRooms = typeof cur === 'object' ? (cur.unlockedRooms || 0) : maxRooms;
      const queuedCount = (state.tukangQueue || []).filter(
        (t) => t.type === 'unlockCottageRoom' && t.cottageId === cottageId
      ).length;
      if (curRooms + queuedCount >= maxRooms) {
        return { ok: false, reason: 'Semua kamar di cottage ini sudah terbuka.' };
      }
      if (!canUseTukang()) return { ok: false, reason: 'Semua tukang sedang sibuk!' };
      const cost = FLOOR_BUILD_CONFIG.terapungPulauRoomUnlockCost;
      if (state.cash < cost) return { ok: false, reason: 'Uang kos belum cukup (Rp 60jt).' };

      state.cash -= cost;
      enqueueTukang({
        type: 'unlockCottageRoom',
        label: `Buka Kamar ${cot.name}`,
        cottageId,
        durationMinutes: FLOOR_BUILD_CONFIG.terapungPulauRoomUnlockMinutes,
      });
      sfx.play('pay');
      emit();
      return { ok: true, cost, durationMinutes: FLOOR_BUILD_CONFIG.terapungPulauRoomUnlockMinutes };
    },

    buyoutRival() {
      if (state.rival.buyoutOwned) return { ok: false, reason: 'Kos Primadona sudah diakuisisi.' };
      if (state.level < RIVAL_CONFIG.minLevel) {
        return { ok: false, reason: `Akuisisi Kos Primadona terbuka di Level ${RIVAL_CONFIG.minLevel}.` };
      }
      if (state.cash < RIVAL_CONFIG.buyoutCost) {
        return { ok: false, reason: 'Kas belum cukup (butuh Rp 8,5M).' };
      }

      state.cash -= RIVAL_CONFIG.buyoutCost;
      state.rival = { ...state.rival, active: false, buyoutOwned: true };
      updateStat('rivalBoughtOut', 1, 'max');
      addXp(500);
      sfx.play('levelUp');
      emitParticle('confetti', 'Kos Primadona Diakuisisi!');
      addToast('Koh Hendra menyerah! Kos Primadona (48 kamar) resmi menjadi Kos Keempatmu!', 'good');
      emit();
      return { ok: true };
    },

    // TUKANG: Pulau Wisata (Lv 50: Jembatan 15M/360m, Reklamasi 35M/480m, Mall 40M/480m, 4 Tower 4M/4M/6M/6M 240m)
    buildPulauProject(projectId) {
      const proj = PULAU_WISATA_PROJECTS.find((p) => p.id === projectId);
      if (!proj) return { ok: false, reason: 'Proyek tidak ditemukan.' };
      if (state.pulauProjects?.[projectId]) return { ok: false, reason: 'Proyek sudah selesai.' };
      if (state.level < proj.minLevel) return { ok: false, reason: `Terbuka di Level ${proj.minLevel}.` };
      if (proj.requires && !state.pulauProjects?.[proj.requires]) {
        const reqName = PULAU_WISATA_PROJECTS.find((p) => p.id === proj.requires)?.name;
        return { ok: false, reason: `Selesaikan "${reqName}" terlebih dahulu.` };
      }
      if (!canUseTukang()) return { ok: false, reason: 'Semua tukang sedang sibuk!' };
      if (
        (state.tukangQueue || []).some(
          (t) => (t.type === 'buildPulauProject' || t.type === 'buildPulauTower') && t.projectId === projectId
        )
      ) {
        return { ok: false, reason: `${proj.name} sedang dikerjakan tukang.` };
      }
      if (state.cash < proj.cost) return { ok: false, reason: 'Kas belum cukup.' };

      state.cash -= proj.cost;
      enqueueTukang({
        type: proj.kind === 'tower' ? 'buildPulauTower' : 'buildPulauProject',
        label: proj.name,
        projectId: proj.id,
        durationMinutes: proj.buildMinutes,
      });
      sfx.play('pay');
      addToast(`Pembangunan ${proj.name} dimulai (${proj.buildMinutes} menit Tukang)!`, 'good');
      emit();
      return { ok: true, durationMinutes: proj.buildMinutes };
    },

    // TUKANG: Lantai 2-8 Tower Pulau (Rp 1,2M, 240m)
    buildPulauTowerFloor(towerId) {
      if (!state.pulauProjects?.[towerId]) return { ok: false, reason: 'Tower pulau ini belum dibangun.' };
      const curFloor = Number(state.pulauTowerFloors?.[towerId]) || 1;
      if (curFloor >= PULAU_TOWER_FLOOR_CONFIG.maxFloors) {
        return { ok: false, reason: 'Tower sudah mencapai 8 lantai maksimal.' };
      }
      if (!canUseTukang()) return { ok: false, reason: 'Semua tukang sedang sibuk!' };
      if ((state.tukangQueue || []).some((t) => t.type === 'buildPulauTowerFloor' && t.towerId === towerId)) {
        return { ok: false, reason: 'Lantai tower ini sedang dibangun tukang.' };
      }
      if (state.cash < PULAU_TOWER_FLOOR_CONFIG.cost) {
        return { ok: false, reason: 'Uang kos belum cukup (butuh Rp 1,2M).' };
      }

      state.cash -= PULAU_TOWER_FLOOR_CONFIG.cost;
      enqueueTukang({
        type: 'buildPulauTowerFloor',
        label: `Lantai ${curFloor + 1} (${towerId})`,
        towerId,
        targetFloor: curFloor + 1,
        durationMinutes: PULAU_TOWER_FLOOR_CONFIG.buildMinutes,
      });
      sfx.play('pay');
      emit();
      return { ok: true, targetFloor: curFloor + 1, durationMinutes: PULAU_TOWER_FLOOR_CONFIG.buildMinutes };
    },

    // TUKANG: Buka kamar Pulau (Rp 60jt, 2m)
    unlockPulauRoom(towerId) {
      if (!state.pulauProjects?.[towerId]) return { ok: false, reason: 'Tower pulau ini belum dibangun.' };
      const floors = Math.max(1, Number(state.pulauTowerFloors?.[towerId]) || 1);
      const maxRooms = floors * PULAU_TOWER_FLOOR_CONFIG.roomsPerFloor;
      const curRooms = Number(state.pulauTowerUnlockedRooms?.[towerId]) || 0;
      const queuedRooms = (state.tukangQueue || []).filter(
        (t) => t.type === 'unlockPulauRoom' && t.towerId === towerId
      ).length;
      if (curRooms + queuedRooms >= maxRooms) {
        return { ok: false, reason: 'Semua kamar di lantai tersedia sudah terbuka. Bangun lantai baru dulu.' };
      }
      if (!canUseTukang()) return { ok: false, reason: 'Semua tukang sedang sibuk!' };
      const cost = PULAU_TOWER_FLOOR_CONFIG.roomUnlockCost;
      if (state.cash < cost) return { ok: false, reason: 'Uang kos belum cukup (Rp 60jt).' };

      state.cash -= cost;
      enqueueTukang({
        type: 'unlockPulauRoom',
        label: `Buka Kamar (${towerId})`,
        towerId,
        durationMinutes: PULAU_TOWER_FLOOR_CONFIG.roomUnlockMinutes,
      });
      sfx.play('pay');
      emit();
      return { ok: true, cost, durationMinutes: PULAU_TOWER_FLOOR_CONFIG.roomUnlockMinutes };
    },

    // --- Finance: Bank (1.5% flat, 50% early interest discount), Pinjol (20%, max 20jt), Investments, Casino ---
    takeBankLoan(loanId) {
      const cfg = resolveBankLoanCfg(loanId);
      if (!cfg) return { ok: false, reason: 'Produk bank tidak ditemukan.' };
      if (state.level < cfg.minLevel) return { ok: false, reason: `Butuh Level ${cfg.minLevel}.` };
      if (state.reputation < cfg.minReputation) {
        return { ok: false, reason: `Reputasi minimal ${cfg.minReputation} untuk ${cfg.name}.` };
      }
      if (state.loans.some((l) => l.productId === cfg.id)) {
        return { ok: false, reason: 'Pinjaman jenis ini masih berjalan.' };
      }

      const principalPerMonth = Math.round(cfg.principal / cfg.tenorMonths);
      const interestPerMonth = Math.round(cfg.principal * cfg.monthlyRate);
      const monthlyPayment = principalPerMonth + interestPerMonth;

      state.cash += cfg.principal;
      state.loans = [
        ...state.loans,
        {
          id: nextUid('loan'),
          productId: cfg.id,
          name: cfg.name,
          provider: cfg.provider,
          isPinjol: false,
          principal: cfg.principal,
          monthlyRate: cfg.monthlyRate,
          principalPerMonth,
          interestPerMonth,
          monthlyPayment,
          remainingMonths: cfg.tenorMonths,
          remainingBalance: cfg.principal,
          arrearsCount: 0,
        },
      ];
      sfx.play('cash');
      addToast(`${cfg.name} cair +${formatShortRp(cfg.principal)}!`, 'good');
      emit();
      return { ok: true };
    },

    takePinjol(loanId) {
      const cfg = resolvePinjolLoanCfg(loanId);
      if (!cfg) return { ok: false, reason: 'Pinjol tidak ditemukan.' };
      const currentPinjolTotal = (state.loans || [])
        .filter((l) => l.isPinjol)
        .reduce((sum, l) => sum + (l.remainingBalance || 0), 0);
      if (currentPinjolTotal + cfg.principal > PINJOL_MAX_TOTAL) {
        return { ok: false, reason: `Batas maksimal total Pinjol aktif adalah ${formatShortRp(PINJOL_MAX_TOTAL)}.` };
      }

      const principalPerMonth = Math.round(cfg.principal / cfg.tenorMonths);
      const interestPerMonth = Math.round(cfg.principal * cfg.monthlyRate);
      const monthlyPayment = principalPerMonth + interestPerMonth;

      state.cash += cfg.principal;
      state.reputation = clamp(state.reputation - cfg.repPenaltyOnTake, 0, 100);
      state.loans = [
        ...state.loans,
        {
          id: nextUid('pinjol'),
          productId: cfg.id,
          name: cfg.name,
          provider: cfg.provider,
          isPinjol: true,
          principal: cfg.principal,
          monthlyRate: cfg.monthlyRate,
          principalPerMonth,
          interestPerMonth,
          monthlyPayment,
          remainingMonths: cfg.tenorMonths,
          remainingBalance: cfg.principal,
          repPenaltyOnArrears: cfg.repPenaltyOnArrears,
          arrearsCount: 0,
        },
      ];
      sfx.play('warn');
      addToast(`Dana ${cfg.name} cair ${formatShortRp(cfg.principal)}, tapi reputasi -${cfg.repPenaltyOnTake}!`, 'warn');
      emit();
      return { ok: true };
    },

    // Early payoff: remaining principal + 50% discount on remaining interest!
    repayLoan(loanInstanceId) {
      const loan = state.loans.find((l) => l.id === loanInstanceId);
      if (!loan) return { ok: false, reason: 'Pinjaman tidak ditemukan.' };
      const interestPerMo = loan.interestPerMonth ?? Math.round((loan.principal || loan.remainingBalance) * (loan.monthlyRate || 0.015));
      const remainingInterest = interestPerMo * (loan.remainingMonths || 0);
      const payoff = Math.round(loan.remainingBalance + remainingInterest * 0.5);
      if (state.cash < payoff) return { ok: false, reason: `Uang kos belum cukup (butuh ${formatShortRp(payoff)}).` };

      state.cash -= payoff;
      state.loans = state.loans.filter((l) => l.id !== loanInstanceId);
      if (loan.mortgageLotId) {
        const lIdx = state.landLots.findIndex((l) => l.id === loan.mortgageLotId);
        if (lIdx !== -1) {
          const nextLots = [...state.landLots];
          nextLots[lIdx] = { ...nextLots[lIdx], mortgaged: false };
          state.landLots = nextLots;
        }
      }
      sfx.play('good');
      addToast(`${loan.name} dilunasi cepat (diskon 50% sisa bunga: ${formatShortRp(payoff)})!`, 'good');
      emit();
      return { ok: true, payoff };
    },

    buyInvestment(invId, units = 1) {
      const inv = INVESTMENTS.find((i) => i.id === invId);
      if (!inv) return { ok: false, reason: 'Instrumen tidak ditemukan.' };
      if (state.level < inv.minLevel) return { ok: false, reason: `Terbuka di Level ${inv.minLevel}.` };
      const qty = Math.max(1, Math.floor(Number(units) || 1));
      const price = state.investments.prices[invId] || inv.basePrice;
      const totalCost = Math.round(price * qty * (1 + inv.fee));
      if (state.cash < totalCost) return { ok: false, reason: 'Uang kos belum cukup.' };

      const cur = state.investments.holdings[invId] || { units: 0, avgCost: 0 };
      const newUnits = cur.units + qty;
      const newAvg = Math.round((cur.units * cur.avgCost + qty * price) / newUnits);

      state.cash -= totalCost;
      state.investments = {
        ...state.investments,
        holdings: {
          ...state.investments.holdings,
          [invId]: { units: newUnits, avgCost: newAvg },
        },
      };
      updateStat('investmentsBought', 1);
      addXp(12);
      sfx.play('pay');
      addToast(`Beli ${qty} unit ${inv.name} (${formatShortRp(totalCost)}).`, 'good');
      emit();
      return { ok: true };
    },

    sellInvestment(invId, units = 1) {
      const inv = INVESTMENTS.find((i) => i.id === invId);
      const cur = state.investments.holdings[invId];
      if (!inv || !cur || cur.units <= 0) return { ok: false, reason: 'Belum punya aset ini.' };
      const qty = Math.min(cur.units, Math.max(1, Math.floor(Number(units) || 1)));
      const price = state.investments.prices[invId] || inv.basePrice;
      const proceeds = Math.round(price * qty * (1 - inv.fee));

      state.cash += proceeds;
      state.investments = {
        ...state.investments,
        holdings: {
          ...state.investments.holdings,
          [invId]: { units: cur.units - qty, avgCost: cur.units - qty > 0 ? cur.avgCost : 0 },
        },
      };
      sfx.play('cash');
      addToast(`Jual ${qty} unit ${inv.name} (+${formatShortRp(proceeds)}).`, 'good');
      emit();
      return { ok: true, proceeds };
    },

    toggleFairCasino() {
      state.casino = { ...state.casino, fairMode: !state.casino.fairMode };
      sfx.play('click');
      emit();
    },

    // Slot: 50x / 5x / 2x (+ fairMode toggle)
    playSlot(betAmount) {
      const bet = Math.max(50_000, Math.round(Number(betAmount) || 0));
      if (state.cash < bet) return { ok: false, reason: 'Saldo tidak cukup.' };
      state.cash -= bet;

      const symbols = ['🍒', '🍋', '🔔', '💎', '7️⃣'];
      const fair = Boolean(state.casino.fairMode);
      const roll = rng();
      let winMult = 0;
      let reels = [
        symbols[Math.floor(rng() * symbols.length)],
        symbols[Math.floor(rng() * symbols.length)],
        symbols[Math.floor(rng() * symbols.length)],
      ];
      if (reels[0] === reels[1] && reels[1] === reels[2]) {
        reels[2] = symbols[(symbols.indexOf(reels[2]) + 1) % symbols.length];
      }

      if (fair) {
        if (roll < 0.006) { winMult = 50; reels = ['7️⃣', '7️⃣', '7️⃣']; }
        else if (roll < 0.066) { winMult = 5; reels = ['💎', '💎', '💎']; }
        else if (roll < 0.256) { winMult = 2; reels = ['🍒', '🍒', '🔔']; }
      } else {
        if (roll < 0.002) { winMult = 50; reels = ['7️⃣', '7️⃣', '7️⃣']; }
        else if (roll < 0.032) { winMult = 5; reels = ['💎', '💎', '💎']; }
        else if (roll < 0.142) { winMult = 2; reels = ['🍒', '🍒', '🍋']; }
      }

      const payout = Math.round(bet * winMult);
      state.cash += payout;
      const result = {
        game: 'slot',
        reels,
        bet,
        winMult,
        payout,
        won: payout > 0,
        note:
          payout > bet
            ? `Jackpot ${winMult}x! Menang ${formatShortRp(payout)}.`
            : fair
              ? 'Belum beruntung di putaran ini.'
              : 'Rungkad lagi! Bandar selalu unggul jangka panjang.',
      };
      state.casino = {
        ...state.casino,
        totalBet: state.casino.totalBet + bet,
        totalWon: state.casino.totalWon + payout,
        lastResult: result,
      };
      sfx.play(payout > bet ? 'cash' : 'slot');
      emit();
      return { ok: true, result };
    },

    // Togel: 70x payout
    playTogel(betAmount, guessNumber = 7) {
      const bet = Math.max(50_000, Math.round(Number(betAmount) || 0));
      if (state.cash < bet) return { ok: false, reason: 'Saldo tidak cukup.' };
      state.cash -= bet;

      const guess = clamp(Math.floor(Number(guessNumber) || 0), 0, 99);
      const fair = Boolean(state.casino.fairMode);
      const hitChance = fair ? 1 / 72 : 1 / 140;
      const won = rng() < hitChance;
      let drawn = guess;
      if (!won) {
        drawn = Math.floor(rng() * 100);
        if (drawn === guess) drawn = (drawn + 1) % 100;
      }

      const payout = won ? bet * 70 : 0;
      state.cash += payout;
      const result = {
        game: 'togel',
        guess,
        drawn,
        bet,
        winMult: won ? 70 : 0,
        payout,
        won,
        note: won
          ? `Tembus angka ${String(drawn).padStart(2, '0')} (70x)! +${formatShortRp(payout)}`
          : `Keluar angka ${String(drawn).padStart(2, '0')}. Melenceng!`,
      };
      state.casino = {
        ...state.casino,
        totalBet: state.casino.totalBet + bet,
        totalWon: state.casino.totalWon + payout,
        lastResult: result,
      };
      sfx.play(won ? 'cash' : 'dice');
      emit();
      return { ok: true, result };
    },

    // Rolet: 2x (merah/hitam) / 36x (hijau/angka tunggal 0-36)
    playRolet(betAmount, choice = 'merah') {
      const bet = Math.max(50_000, Math.round(Number(betAmount) || 0));
      if (state.cash < bet) return { ok: false, reason: 'Saldo tidak cukup.' };
      state.cash -= bet;

      const fair = Boolean(state.casino.fairMode);
      const isSingleNumber = choice === 'hijau' || (choice !== 'merah' && choice !== 'hitam');
      const winThreshold = isSingleNumber ? (fair ? 1 / 37 : 1 / 65) : (fair ? 18 / 37 : 0.34);
      const won = rng() < winThreshold;
      const mult = isSingleNumber ? 36 : 2;
      const landed = won
        ? choice
        : choice === 'merah'
          ? 'hitam'
          : choice === 'hitam'
            ? 'merah'
            : 'merah';
      const payout = won ? bet * mult : 0;
      state.cash += payout;

      const result = {
        game: 'rolet',
        choice,
        landed,
        bet,
        winMult: won ? mult : 0,
        payout,
        won,
        note: won
          ? `Bola jatuh di ${landed} (${mult}x)! +${formatShortRp(payout)}`
          : `Bola jatuh di ${landed}. Saldo melayang!`,
      };
      state.casino = {
        ...state.casino,
        totalBet: state.casino.totalBet + bet,
        totalWon: state.casino.totalWon + payout,
        lastResult: result,
      };
      sfx.play(won ? 'cash' : 'dice');
      emit();
      return { ok: true, result };
    },

    // --- Social: Chats & Events ---
    replyChat(chatId, replyIdx) {
      const idx = state.chats.findIndex((c) => c.id === chatId);
      if (idx === -1) return { ok: false };
      const chat = state.chats[idx];
      if (chat.replied) return { ok: false };
      const reply = chat.replies[replyIdx];
      if (!reply) return { ok: false };

      if (reply.cashDelta < 0 && state.cash < Math.abs(reply.cashDelta)) {
        return { ok: false, reason: 'Uang kos belum cukup untuk opsi ini.' };
      }

      state.cash += reply.cashDelta || 0;
      state.reputation = clamp(state.reputation + (reply.repDelta || 0), 0, 100);

      const { room } = findRoom(chat.propertyId, chat.roomId);
      if (room) {
        if (reply.conditionDelta) {
          room.condition = clamp(room.condition + reply.conditionDelta, 0, 100);
        }
        if (room.tenant) {
          room.tenant.moodOffset = (room.tenant.moodOffset || 0) + (reply.moodDelta || 0);
          if ((reply.moodDelta || 0) > 0) {
            room.tenant.bond = clamp((room.tenant.bond ?? 50) + 10, 0, 100);
          } else if ((reply.moodDelta || 0) < 0) {
            room.tenant.bond = clamp((room.tenant.bond ?? 50) - 10, 0, 100);
          }
          room.tenant.hearts = Math.min(5, Math.floor(room.tenant.bond / 20));
          room.tenant.affinity = room.tenant.hearts;
        }
      }

      const nextChats = [...state.chats];
      nextChats[idx] = { ...chat, replied: true, replyChosen: reply.label };
      state.chats = nextChats;

      updateStat('chatsReplied', 1);
      addXp(12);
      sfx.play(reply.moodDelta >= 0 ? 'good' : 'warn');
      addToast(reply.replyNote, reply.moodDelta >= 0 ? 'good' : 'warn');
      emit();
      return { ok: true };
    },

    replyAllChats() {
      const unread = (state.chats || []).filter((c) => !c.replied);
      if (unread.length === 0) {
        return { ok: false, reason: 'Tidak ada pesan menunggu yang perlu dibalas.' };
      }
      let repliedCount = 0;
      const nextChats = [...state.chats];
      for (let i = 0; i < nextChats.length; i += 1) {
        const chat = nextChats[i];
        if (chat.replied) continue;
        // Pick the highest-mood free reply option
        let bestIdx = 0;
        let bestScore = -Infinity;
        for (let rIdx = 0; rIdx < (chat.replies || []).length; rIdx += 1) {
          const r = chat.replies[rIdx];
          if ((r.cashDelta || 0) < 0) continue;
          const sc = (r.moodDelta || 0) + (r.repDelta || 0) * 2;
          if (sc > bestScore) {
            bestScore = sc;
            bestIdx = rIdx;
          }
        }
        const reply = chat.replies?.[bestIdx];
        if (!reply) continue;
        state.reputation = clamp(state.reputation + (reply.repDelta || 0), 0, 100);
        const { room } = findRoom(chat.propertyId, chat.roomId);
        if (room) {
          if (reply.conditionDelta) {
            room.condition = clamp(room.condition + reply.conditionDelta, 0, 100);
          }
          if (room.tenant) {
            room.tenant.moodOffset = (room.tenant.moodOffset || 0) + (reply.moodDelta || 0);
            if ((reply.moodDelta || 0) > 0) {
              room.tenant.bond = clamp((room.tenant.bond ?? 50) + 10, 0, 100);
            }
            room.tenant.hearts = Math.min(5, Math.floor(room.tenant.bond / 20));
            room.tenant.affinity = room.tenant.hearts;
          }
        }
        nextChats[i] = { ...chat, replied: true, replyChosen: reply.label };
        repliedCount += 1;
      }
      if (repliedCount === 0) {
        return { ok: false, reason: 'Tidak ada pesan gratis yang dapat dibalas otomatis.' };
      }
      state.chats = nextChats;
      updateStat('chatsReplied', repliedCount);
      addXp(12 * repliedCount);
      sfx.play('good');
      addToast(`${repliedCount} pesan penghuni dibalas otomatis! (+${12 * repliedCount} XP)`, 'good');
      emit();
      return { ok: true, count: repliedCount };
    },

    chatAllTenants() {
      const existingUnreadRooms = new Set(
        (state.chats || []).filter((c) => !c.replied).map((c) => `${c.propertyId}::${c.roomId}`)
      );
      const keys = ['compliment', 'facilityRequest', 'welcome'];
      let started = 0;
      for (const prop of Object.values(state.properties || {})) {
        if (!prop.owned) continue;
        for (const room of prop.rooms || []) {
          if (!room.unlocked || !room.tenant) continue;
          const k = `${prop.id}::${room.id}`;
          if (existingUnreadRooms.has(k)) continue;
          if (started >= 5) break;
          spawnChatForTenant(prop.id, room, keys[started % keys.length]);
          started += 1;
        }
        if (started >= 5) break;
      }
      if (started === 0) {
        return { ok: false, reason: 'Belum ada penghuni yang bisa diajak ngobrol sekarang.' };
      }
      addToast(`Menyapa ${started} penghuni! Cek pesan masuk untuk balas.`, 'info');
      emit();
      return { ok: true, count: started };
    },

    toggleLikeNpc(npcId) {
      if (!npcId) return { ok: false };
      const cur = state.likedNpcIds || [];
      const exists = cur.includes(npcId);
      state.likedNpcIds = exists ? cur.filter((id) => id !== npcId) : [...cur, npcId];
      sfx.play('click');
      if (!exists) addToast('Kamu kasih ❤️ Keren! untuk kos tetangga.', 'good');
      emit();
      return { ok: true, liked: !exists };
    },

    resolveEvent(instanceId, choiceIdx) {
      const ev = (state.eventQueue || []).find((e) => e.instanceId === instanceId);
      if (!ev) return { ok: false };
      const choice = ev.choices[choiceIdx];
      if (!choice) return { ok: false };

      if (choice.cashDelta < 0 && state.cash < Math.abs(choice.cashDelta)) {
        return { ok: false, reason: 'Uang kos belum cukup.' };
      }

      state.cash += choice.cashDelta || 0;
      state.reputation = clamp(state.reputation + (choice.repDelta || 0), 0, 100);
      if (choice.cleanDelta) state.cleanliness = clamp(state.cleanliness + choice.cleanDelta, 0, 100);
      if (choice.securityDelta) state.security = clamp(state.security + choice.securityDelta, 0, 100);

      if (choice.moodDelta) {
        for (const prop of Object.values(state.properties)) {
          if (!prop.owned) continue;
          for (const room of prop.rooms) {
            if (room.tenant) {
              room.tenant.moodOffset = (room.tenant.moodOffset || 0) + choice.moodDelta;
            }
          }
        }
      }

      if (choice.spawnApplicants) {
        for (let i = 0; i < choice.spawnApplicants; i += 1) {
          state.applicants = [...state.applicants, generateApplicant(rng, state.applicantSeq, 0.25)];
          state.applicantSeq += 1;
        }
      }

      state.eventQueue = state.eventQueue.filter((e) => e.instanceId !== instanceId);
      addXp(choice.xpDelta || 15);
      sfx.play((choice.repDelta || 0) >= 0 ? 'good' : 'warn');
      addToast(choice.resultText, 'info');
      emit();
      return { ok: true };
    },

    // --- Missions (4-tier scaling + Scope Chests), Achievements, Daily Login, Level Up ---
    claimDailyLogin() {
      const todayNumber = (state.month - 1) * TIME_CONFIG.daysPerMonth + state.day;
      if (state.dailyLogin.lastClaimedDay >= todayNumber) {
        return { ok: false, reason: 'Hadiah harian hari ini sudah diklaim.' };
      }
      const nextStreak = (state.dailyLogin.streak % DAILY_LOGIN_REWARDS.length) + 1;
      const reward = DAILY_LOGIN_REWARDS[nextStreak - 1];
      state.diamonds += reward.diamonds;
      state.dailyLogin = { streak: nextStreak, lastClaimedDay: todayNumber };
      sfx.play('achievement');
      emitParticle('xp', `+${reward.diamonds} 💎`);
      addToast(`Klaim login Hari ${nextStreak}: +${reward.diamonds} Diamond!`, 'good');
      emit();
      return { ok: true, diamonds: reward.diamonds };
    },

    claimMission(missionId) {
      const scaled = getScaledMissions(state.level);
      const allMissions = [...scaled.daily, ...scaled.weekly, ...scaled.monthly];
      const mission = allMissions.find((m) => m.id === missionId);
      if (!mission) return { ok: false };
      if (state.missions.claimed.includes(missionId)) return { ok: false, reason: 'Sudah diklaim.' };
      const progress = state.missions.stats[mission.metric] || 0;
      if (progress < mission.target) return { ok: false, reason: 'Target misi belum tercapai.' };

      state.missions = {
        ...state.missions,
        claimed: [...state.missions.claimed, missionId],
      };
      state.cash += mission.cash || 0;
      state.diamonds += mission.diamonds || 0;
      addXp(mission.xp || 0);
      sfx.play('achievement');
      addToast(`Misi "${mission.title}" selesai! +${mission.diamonds}💎 +${formatShortRp(mission.cash)}`, 'good');
      emit();
      return { ok: true };
    },

    claimScopeChest(scope) {
      if (!['daily', 'weekly', 'monthly'].includes(scope)) {
        return { ok: false, reason: 'Kategori peti misi tidak valid.' };
      }
      const scaled = getScaledMissions(state.level);
      const list = scaled[scope] || [];
      const chest = scaled.chests[scope];
      if (!chest) return { ok: false };
      if ((state.missions.chestsClaimed || []).includes(scope)) {
        return { ok: false, reason: 'Peti hadiah kategori ini sudah diklaim.' };
      }
      const allClaimed = list.every((m) => state.missions.claimed.includes(m.id));
      if (!allClaimed) {
        return { ok: false, reason: 'Selesaikan dan klaim semua misi di tab ini terlebih dahulu.' };
      }

      state.missions = {
        ...state.missions,
        chestsClaimed: [...(state.missions.chestsClaimed || []), scope],
      };
      state.cash += chest.cash;
      state.diamonds += chest.diamonds;
      addXp(chest.xp);
      sfx.play('levelUp');
      emitParticle('confetti', chest.name);
      addToast(`${chest.name} dibuka! +${formatShortRp(chest.cash)}, +${chest.diamonds}💎, +${chest.xp} XP!`, 'good');
      emit();
      return { ok: true, reward: chest };
    },

    claimAchievement(achId) {
      const ach = ACHIEVEMENTS.find((a) => a.id === achId);
      if (!ach) return { ok: false };
      if (state.achievementsClaimed.includes(achId)) return { ok: false, reason: 'Sudah diklaim.' };
      const progress = state.missions.stats[ach.metric] || 0;
      if (progress < ach.target) return { ok: false, reason: 'Pencapaian belum terbuka.' };

      const alreadyAutoGrantedXp = (state.achievementsUnlocked || []).includes(achId);
      if (!alreadyAutoGrantedXp) {
        state.achievementsUnlocked = [...(state.achievementsUnlocked || []), achId];
        addXp(ach.xp || 0);
      }
      state.achievementsClaimed = [...state.achievementsClaimed, achId];
      state.diamonds += ach.diamonds || 0;
      sfx.play('achievement');
      emitParticle('confetti', ach.title);
      addToast(`Hadiah Diamond pencapaian "${ach.title}" diklaim! +${ach.diamonds}💎`, 'good');
      emit();
      return { ok: true };
    },

    claimLevelUp() {
      const pending = state.pendingLevelUps || [];
      if (pending.length === 0) return { ok: false };
      let totalCash = 0;
      let totalDiamonds = 0;
      for (const lv of pending) {
        totalCash += lv.cashReward || 0;
        totalDiamonds += lv.diamondReward || 0;
      }
      state.cash += totalCash;
      state.diamonds += totalDiamonds;
      state.pendingLevelUps = [];
      sfx.play('cash');
      emitParticle('confetti', `+${formatShortRp(totalCash)}`);
      addToast(`Hadiah naik level diklaim: +${formatShortRp(totalCash)} & +${totalDiamonds}💎!`, 'good');
      emit();
      return { ok: true, totalCash, totalDiamonds };
    },

    // --- Paket Juragan & Toko (Zero QRIS) ---
    buyPaketJuragan(method = 'cash') {
      const check = validatePaketJuraganClaim(state, method);
      if (!check.ok) return check;

      if (method === 'cash') state.cash -= PAKET_JURAGAN.cashCost;
      if (method === 'diamond') state.diamonds -= PAKET_JURAGAN.diamondCost;

      state.isJuragan = true;
      state.isVip = true;
      state.juraganUnlockedVia = method;
      state.cash += PAKET_JURAGAN.starterCashBonus;
      state.diamonds += PAKET_JURAGAN.starterDiamondBonus;
      state.tukangSlots = Math.min(
        INITIAL_CONFIG.tukangMaxSlots,
        state.tukangSlots + PAKET_JURAGAN.benefits.extraTukangSlot
      );

      sfx.play('levelUp');
      emitParticle('confetti', 'Paket Juragan Aktif!');
      addToast('Paket Juragan aktif! +Rp 50jt, +500 Diamond, +1 Tukang & Badge Juragan!', 'good');
      emit();
      return { ok: true };
    },

    exchangeCashToDiamonds(packId) {
      const pack = getCashToDiamondPack(packId);
      if (!pack) return { ok: false, reason: 'Paket tidak ditemukan.' };
      if (state.cash < pack.cashCost) return { ok: false, reason: 'Uang kos belum cukup.' };

      state.cash -= pack.cashCost;
      state.diamonds += pack.diamonds;
      sfx.play('cash');
      emitParticle('xp', `+${pack.diamonds} 💎`);
      addToast(`Berhasil menukar ${formatShortRp(pack.cashCost)} menjadi +${pack.diamonds} Diamond!`, 'good');
      emit();
      return { ok: true };
    },

    exchangeDiamondsToCash(packIdOrDiamonds) {
      const pack = getDiamondToCashPack(packIdOrDiamonds);
      const diamonds = pack ? pack.diamonds : Math.max(1, Math.floor(Number(packIdOrDiamonds) || 0));
      const cashGain = pack ? pack.cashGain : diamonds * DIAMOND_TO_CASH_RATE;
      if (state.diamonds < diamonds) return { ok: false, reason: 'Diamond belum mencukupi.' };

      state.diamonds -= diamonds;
      state.cash += cashGain;
      sfx.play('cash');
      emitParticle('coin', `+${formatShortRp(cashGain)}`);
      addToast(`Tukar ${diamonds} Diamond -> +${formatShortRp(cashGain)}!`, 'good');
      emit();
      return { ok: true, cashGain };
    },

    useInstantBoost(boostId) {
      const boost = getInstantBoost(boostId);
      if (!boost) return { ok: false, reason: 'Bantuan tidak ditemukan.' };
      if (state.diamonds < boost.diamondCost) return { ok: false, reason: 'Diamond belum cukup.' };

      // Validate target availability BEFORE deducting Diamonds
      if (boostId === 'fill_empty_rooms' || boostId === 'vvip_guest') {
        const hasEmpty = Object.values(state.properties).some(
          (prop) => prop.owned && (prop.rooms || []).some((r) => r.unlocked && !r.tenant)
        );
        if (!hasEmpty) {
          const reason = 'Semua kamar terbuka sudah terisi penuh.';
          addToast(reason, 'warn');
          emit();
          return { ok: false, reason };
        }
      }

      state.diamonds -= boost.diamondCost;

      if (boostId === 'rent_boost_2x') {
        state.bonus2xHoursRemaining = (state.bonus2xHoursRemaining || 0) + boost.durationHours;
        addToast('Boost sewa x2 aktif selama 3 hari game!', 'good');
      } else if (boostId === 'fill_empty_rooms') {
        let filled = 0;
        for (const prop of Object.values(state.properties)) {
          if (!prop.owned) continue;
          for (const room of prop.rooms) {
            if (room.unlocked && !room.tenant) {
              const app = generateApplicant(rng, state.applicantSeq, 0.45);
              state.applicantSeq += 1;
              const marketRent = computeRoomReferenceRent(room, prop, state);
              room.rent = Math.max(300_000, marketRent);
              room.accrued = 0;
              room.tenant = {
                id: nextUid('ten'),
                name: app.name,
                jobId: app.jobId,
                jobName: app.jobName,
                jobIcon: app.jobIcon,
                maxRent: Math.max(app.maxRent, room.rent),
                budget: Math.max(app.maxRent, room.rent),
                traits: app.traits,
                avatarColor: app.avatarColor,
                rgbWindow: app.rgbWindow,
                monthsStayed: 0,
                bond: 60,
                hearts: 3,
                affinity: 3,
                arrears: 0,
                isVvip: false,
                vvipDaysLeft: 0,
                warnings: 0,
                warnCooldownDays: 0,
                behavedDays: 0,
                moveCooldownDays: 0,
                arrearsCollectCooldownDays: 0,
                moodOffset: 8,
                moodBuffs: [],
                happiness: 88,
              };
              filled += 1;
            }
          }
        }
        updateStat('tenantsAccepted', filled);
        updateStat('peakOccupied', countTotalOccupiedRooms(state), 'max');
        addToast(`${filled} kamar kosong langsung terisi penghuni pilihan!`, 'good');
      } else if (boostId === 'call_applicants') {
        const count = boost.applicantsCount || 4;
        for (let i = 0; i < count; i += 1) {
          state.applicants = [...state.applicants, generateApplicant(rng, state.applicantSeq, 0.35)];
          state.applicantSeq += 1;
        }
        addToast(`${count} pelamar baru berkualitas langsung hadir di antrean!`, 'good');
      } else if (boostId === 'vvip_guest') {
        let placedRoom = null;
        for (const prop of Object.values(state.properties)) {
          if (!prop.owned) continue;
          const room = prop.rooms.find((r) => r.unlocked && !r.tenant);
          if (room) {
            const app = generateApplicant(rng, state.applicantSeq, 0.8);
            state.applicantSeq += 1;
            const marketRent = computeRoomReferenceRent(room, prop, state);
            room.rent = marketRent;
            room.accrued = 0;
            room.tenant = {
              id: nextUid('vvip'),
              name: `Sultan ${app.name.split(' ')[0]} (VVIP)`,
              jobId: app.jobId,
              jobName: 'Tamu VVIP',
              jobIcon: '👑',
              maxRent: marketRent * 3,
              budget: marketRent * 3,
              traits: ['onTime', 'neat', 'friendly'],
              avatarColor: '#eab308',
              rgbWindow: false,
              monthsStayed: 0,
              bond: 80,
              hearts: 4,
              affinity: 4,
              arrears: 0,
              isVvip: true,
              vvipDaysLeft: boost.durationDays || 30,
              warnings: 0,
              warnCooldownDays: 0,
              behavedDays: 0,
              moveCooldownDays: 0,
              arrearsCollectCooldownDays: 0,
              moodOffset: 15,
              moodBuffs: [],
              happiness: 95,
            };
            placedRoom = room;
            break;
          }
        }
        if (placedRoom) {
          updateStat('tenantsAccepted', 1);
          updateStat('peakOccupied', countTotalOccupiedRooms(state), 'max');
          addToast(`Tamu VVIP masuk Kamar ${placedRoom.code} (sewa 3x selama 30 hari)!`, 'good');
        }
      } else if (boostId === 'full_mood') {
        state.cleanliness = 100;
        for (const prop of Object.values(state.properties)) {
          if (!prop.owned) continue;
          for (const room of prop.rooms) {
            if (room.unlocked) {
              room.dirty = 0;
              if (room.tenant) {
                room.tenant.moodOffset = 20;
                room.tenant.happiness = 100;
              }
            }
          }
        }
        addToast('Mood semua penghuni penuh 100% dan kos kinclong!', 'good');
      } else if (boostId === 'fix_all_issues') {
        state.cleanliness = 100;
        for (const prop of Object.values(state.properties)) {
          if (!prop.owned) continue;
          for (const room of prop.rooms) {
            if (room.unlocked) {
              room.condition = 100;
              room.dirty = 0;
              room.breakdown = null;
            }
          }
        }
        addToast('Seluruh kerusakan, kotoran, dan masalah kamar langsung beres 100%!', 'good');
      } else if (boostId === 'rival_shield') {
        state.rivalShieldDays = (state.rivalShieldDays || 0) + (boost.durationDays || 30);
        addToast(`Tameng saingan aktif selama ${state.rivalShieldDays} hari game!`, 'good');
      } else if (boostId === 'rename_card') {
        state.renameCards = (state.renameCards || 0) + 1;
        addToast('Kartu ganti nama ditambahkan ke inventaris! Kamu bisa ganti nama kos kapan saja.', 'good');
      }

      sfx.play('achievement');
      emit();
      return { ok: true };
    },

    // --- 49 Hias Kos Cosmetics (Gedung, Halaman, Profil) ---
    buyOrEquipBuildingCosmetic(category, itemId, propertyId = 'kos_utama', currency = 'diamond') {
      const catConfig = {
        wall: { list: WALL_PAINTS_ARR, ownedKey: 'ownedPaints', propKey: 'wallPaint' },
        stairs: { list: STAIR_STYLES, ownedKey: 'ownedStairs', propKey: 'stairStyle' },
        roofColor: { list: ROOF_COLORS, ownedKey: 'ownedRoofColors', propKey: 'roofColor' },
        roofShape: { list: ROOF_SHAPES, ownedKey: 'ownedRoofShapes', propKey: 'roofShape' },
        signboard: { list: SIGNBOARDS, ownedKey: 'ownedSignboards', propKey: 'signboard' },
      }[category];
      if (!catConfig) return { ok: false, reason: 'Kategori kosmetik tidak dikenali.' };

      const item = catConfig.list.find((x) => x.id === itemId);
      const prop = state.properties[propertyId];
      if (!item || !prop) return { ok: false, reason: 'Item atau properti tidak ditemukan.' };

      const ownedList = state.cosmetics[catConfig.ownedKey] || [];
      const owned = ownedList.includes(itemId) || Boolean(item.isDefault);
      if (!owned) {
        if (currency === 'cash') {
          if (state.cash < item.cashCost) return { ok: false, reason: 'Uang kos belum cukup.' };
          state.cash -= item.cashCost;
        } else {
          if (state.diamonds < item.diamondCost) return { ok: false, reason: 'Diamond belum cukup.' };
          state.diamonds -= item.diamondCost;
        }
        state.cosmetics = {
          ...state.cosmetics,
          [catConfig.ownedKey]: [...ownedList, itemId],
        };
        updateStat('cosmeticsBought', 1);
      }

      state.properties = {
        ...state.properties,
        [propertyId]: { ...prop, [catConfig.propKey]: itemId },
      };
      sfx.play('good');
      addToast(`"${item.name}" dipasang di ${prop.name}!`, 'good');
      emit();
      return { ok: true };
    },

    buyOrEquipCosmetic(paintId, propertyId = 'kos_utama', currency = 'diamond') {
      return store.buyOrEquipBuildingCosmetic('wall', paintId, propertyId, currency);
    },

    buyOrToggleYardProp(propId, currency = 'diamond') {
      const item = YARD_PROPS.find((y) => y.id === propId);
      if (!item) return { ok: false };
      const owned = state.cosmetics.ownedYardProps.includes(propId);
      if (!owned) {
        if (currency === 'cash') {
          if (state.cash < item.cashCost) return { ok: false, reason: 'Uang kos belum cukup.' };
          state.cash -= item.cashCost;
        } else {
          if (state.diamonds < item.diamondCost) return { ok: false, reason: 'Diamond belum cukup.' };
          state.diamonds -= item.diamondCost;
        }
        state.cosmetics = {
          ...state.cosmetics,
          ownedYardProps: [...state.cosmetics.ownedYardProps, propId],
          activeYardProps: [...state.cosmetics.activeYardProps, propId],
        };
        updateStat('cosmeticsBought', 1);
        sfx.play('good');
        addToast(`${item.name} terpasang di halaman kos!`, 'good');
      } else {
        const isActive = state.cosmetics.activeYardProps.includes(propId);
        state.cosmetics = {
          ...state.cosmetics,
          activeYardProps: isActive
            ? state.cosmetics.activeYardProps.filter((id) => id !== propId)
            : [...state.cosmetics.activeYardProps, propId],
        };
        sfx.play('click');
      }
      emit();
      return { ok: true };
    },

    buyOrTogglePet(petId, currency = 'diamond') {
      const pet = PETS.find((p) => p.id === petId);
      if (!pet) return { ok: false };
      const owned = state.cosmetics.ownedPets.includes(petId);
      if (!owned) {
        if (currency === 'cash') {
          if (state.cash < pet.cashCost) return { ok: false, reason: 'Uang kos belum cukup.' };
          state.cash -= pet.cashCost;
        } else {
          if (state.diamonds < pet.diamondCost) return { ok: false, reason: 'Diamond belum cukup.' };
          state.diamonds -= pet.diamondCost;
        }
        state.cosmetics = {
          ...state.cosmetics,
          ownedPets: [...state.cosmetics.ownedPets, petId],
          activePets: [...state.cosmetics.activePets, petId],
        };
        updateStat('cosmeticsBought', 1);
        sfx.play('good');
        addToast(`${pet.name} kini bermain di halaman kos!`, 'good');
      } else {
        const isActive = state.cosmetics.activePets.includes(petId);
        state.cosmetics = {
          ...state.cosmetics,
          activePets: isActive
            ? state.cosmetics.activePets.filter((id) => id !== petId)
            : [...state.cosmetics.activePets, petId],
        };
        sfx.play('click');
      }
      emit();
      return { ok: true };
    },

    buyOrEquipFrame(frameId, currency = 'diamond') {
      const frame = PROFILE_FRAMES.find((f) => f.id === frameId);
      if (!frame) return { ok: false };
      const owned = state.cosmetics.ownedFrames.includes(frameId) || Boolean(frame.isDefault);
      if (!owned) {
        if (currency === 'cash') {
          if (state.cash < frame.cashCost) return { ok: false, reason: 'Uang kos belum cukup.' };
          state.cash -= frame.cashCost;
        } else {
          if (state.diamonds < frame.diamondCost) return { ok: false, reason: 'Diamond belum cukup.' };
          state.diamonds -= frame.diamondCost;
        }
        state.cosmetics = {
          ...state.cosmetics,
          ownedFrames: [...state.cosmetics.ownedFrames, frameId],
          activeFrame: frameId,
        };
        updateStat('cosmeticsBought', 1);
        sfx.play('good');
      } else {
        state.cosmetics = { ...state.cosmetics, activeFrame: frameId };
        sfx.play('click');
      }
      emit();
      return { ok: true };
    },

    buyOrEquipTitle(titleId, currency = 'diamond') {
      const title = PROFILE_TITLES.find((t) => t.id === titleId);
      if (!title) return { ok: false };
      const ownedTitles = state.cosmetics.ownedTitles || [];
      const owned = ownedTitles.includes(titleId);
      if (!owned) {
        if (currency === 'cash') {
          if (state.cash < title.cashCost) return { ok: false, reason: 'Uang kos belum cukup.' };
          state.cash -= title.cashCost;
        } else {
          if (state.diamonds < title.diamondCost) return { ok: false, reason: 'Diamond belum cukup.' };
          state.diamonds -= title.diamondCost;
        }
        state.cosmetics = {
          ...state.cosmetics,
          ownedTitles: [...ownedTitles, titleId],
          activeTitle: titleId,
        };
        updateStat('cosmeticsBought', 1);
        sfx.play('good');
      } else {
        state.cosmetics = {
          ...state.cosmetics,
          activeTitle: state.cosmetics.activeTitle === titleId ? null : titleId,
        };
        sfx.play('click');
      }
      emit();
      return { ok: true };
    },

    // --- Tukang Management (Exact Slot Rules & Qa Speedup Formula) ---
    addExtraTukang(currency = 'diamond') {
      const bought = state.tukangExtraBought || 0;
      if (bought >= INITIAL_CONFIG.tukangMaxExtraPurchases || state.tukangSlots >= INITIAL_CONFIG.tukangMaxSlots) {
        return { ok: false, reason: 'Batas pembelian slot tukang sudah maksimal (2x beli, maks 5 slot).' };
      }

      if (bought === 0) {
        if (currency === 'cash') {
          if (state.level < INITIAL_CONFIG.tukangFreeSlotLevel) {
            return {
              ok: false,
              reason: 'Beli slot tukang pakai uang kas (Rp 100jt) terbuka di Level 10 (atau pakai 150 Diamond).',
            };
          }
          const cashCost = INITIAL_CONFIG.extraTukangCashCostLv10;
          if (state.cash < cashCost) return { ok: false, reason: 'Uang kos belum cukup (butuh Rp 100jt).' };
          state.cash -= cashCost;
        } else {
          const dCost = INITIAL_CONFIG.extraTukangDiamondCosts[0]; // 150
          if (state.diamonds < dCost) return { ok: false, reason: `Butuh ${dCost} Diamond.` };
          state.diamonds -= dCost;
        }
      } else {
        // Purchase #2: 300 Diamond only!
        if (currency === 'cash') {
          return { ok: false, reason: 'Slot tambahan ke-2 membutuhkan 300 Diamond.' };
        }
        const dCost = INITIAL_CONFIG.extraTukangDiamondCosts[1]; // 300
        if (state.diamonds < dCost) return { ok: false, reason: `Butuh ${dCost} Diamond.` };
        state.diamonds -= dCost;
      }

      state.tukangExtraBought = bought + 1;
      state.tukangSlots = Math.min(INITIAL_CONFIG.tukangMaxSlots, state.tukangSlots + 1);
      sfx.play('achievement');
      addToast(`Slot tukang bertambah menjadi ${state.tukangSlots}!`, 'good');
      emit();
      return { ok: true, tukangSlots: state.tukangSlots };
    },

    speedUpTukang(taskId) {
      const task = (state.tukangQueue || []).find((t) => t.id === taskId);
      if (!task) return { ok: false, reason: 'Proyek tukang tidak ditemukan.' };
      const remSec = task.remainingSec ?? (task.remainingHours || 1) * REAL_SEC_PER_GAME_HOUR;
      const diamondCost = getTukangSpeedupCost(remSec);
      if (state.diamonds < diamondCost) return { ok: false, reason: `Butuh ${diamondCost} Diamond.` };

      state.diamonds -= diamondCost;
      state.tukangQueue = state.tukangQueue.filter((t) => t.id !== taskId);
      completeTukangTask(task);
      emit();
      return { ok: true, diamondCost };
    },

    // --- Toasts ---
    dismissToast(id) {
      const next = (state.toasts || []).filter((t) => t.id !== id);
      if (next.length === (state.toasts || []).length) return;
      state.toasts = next;
      emit();
    },

    pruneToasts(maxAgeMs = 4500) {
      const now = Date.now();
      const current = state.toasts || [];
      const next = current.filter((t) => now - (t.createdAt || 0) < maxAgeMs);
      if (next.length === current.length) return;
      state.toasts = next;
      emit();
    },

    // --- Controls, Visual HD, Camera, Radio ---
    setSpeed(speed) {
      const allowed = [0, 1, 2, 3, 5, 10];
      state.speed = allowed.includes(Number(speed)) ? Number(speed) : 1;
      lastTickWallMs = Date.now();
      if (state.phase === 'playing') {
        state.lastSavedAt = lastTickWallMs;
      }
      sfx.play('click');
      emit(true);
    },

    toggleVisualHD() {
      state.visualHD = !state.visualHD;
      sfx.play('click');
      emit();
    },

    setCameraTarget(targetId) {
      state.cameraTarget = targetId;
      state.cameraNonce = (state.cameraNonce || 0) + 1;
      emit();
    },

    setActiveProperty(propertyId) {
      if (state.properties[propertyId]?.owned) {
        state.activePropertyId = propertyId;
        emit();
      }
    },

    setRadioChannel(channelId) {
      if (bgm.setChannel(channelId)) {
        state.radioChannel = channelId;
        emit();
      }
    },

    // --- Dev Sandbox ---
    devAddCash(amount = 50_000_000) {
      state.cash += Math.round(Number(amount) || 0);
      sfx.play('cash');
      emitParticle('coin', `+${formatShortRp(amount)}`);
      emit();
    },

    devAddDiamonds(amount = 200) {
      state.diamonds += Math.max(1, Math.round(Number(amount) || 0));
      sfx.play('cash');
      emitParticle('xp', `+${amount} 💎`);
      emit();
    },

    devToggleVip() {
      if (!state.isJuragan) {
        return store.buyPaketJuragan('dev');
      }
      state.isJuragan = false;
      state.isVip = false;
      emit();
      return { ok: true };
    },

    devAddLevels(delta = 5) {
      const targetLevel = clamp(state.level + Math.max(1, Math.floor(delta)), 1, LEVEL_TITLES.length);
      const targetCfg = LEVEL_TITLES[targetLevel - 1];
      if (targetCfg && state.xp < targetCfg.xpRequired) {
        addXp(targetCfg.xpRequired - state.xp + 5);
      }
      emit();
    },

    devSkipTime(hours = 24) {
      const safeHours = clamp(Number(hours) || 24, 1, 720);
      const step = 2;
      let rem = safeHours;
      while (rem > 0) {
        const chunk = Math.min(step, rem);
        processHourlySimulation(chunk);
        rem -= chunk;
      }
      emit();
    },

    devSkipSeconds(seconds = 60) {
      const safeSec = Math.max(1, Number(seconds) || 60);
      advanceTukangTimers(safeSec);
      emit();
    },

    devFinishAllTukang() {
      const queued = [...(state.tukangQueue || [])];
      state.tukangQueue = [];
      for (const task of queued) completeTukangTask(task);
      emit();
    },

    devRepairCleanAll() {
      state.cleanliness = 100;
      for (const prop of Object.values(state.properties)) {
        if (!prop.owned) continue;
        for (const room of prop.rooms) {
          if (room.unlocked) {
            room.condition = 100;
            room.dirty = 0;
            room.breakdown = null;
            if (room.tenant) room.tenant.happiness = 100;
          }
        }
      }
      sfx.play('good');
      emit();
    },

    devSpawnEvent() {
      const picked = EVENT_CARDS[Math.floor(rng() * EVENT_CARDS.length)];
      state.eventQueue = [...(state.eventQueue || []), { ...picked, instanceId: nextUid('ev') }];
      sfx.play('notif');
      emit();
    },

    devBailout(minCash = 25_000_000) {
      const bonus = Math.max(1_000_000, Math.round(Number(minCash) || 25_000_000));
      state.cash = Math.max(state.cash + bonus, bonus);
      state.isBankrupt = false;
      state.consecutiveBankruptMonths = 0;
      state.speed = 1;
      sfx.play('cash');
      emitParticle('coin', `+${formatShortRp(bonus)}`);
      addToast('Bailout Dev aktif! Status bangkrut dicabut dan operasional kos kembali berjalan.', 'good');
      emit();
      return { ok: true, cash: state.cash };
    },

    // --- Save / Load / Export / Import / Reset ---
    exportSaveJson() {
      state.lastSavedAt = Date.now();
      return JSON.stringify(state);
    },

    importSaveJson(rawJson) {
      try {
        const parsed = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson;
        if (
          !parsed ||
          typeof parsed !== 'object' ||
          !parsed.properties ||
          !parsed.properties.kos_utama ||
          !Array.isArray(parsed.properties.kos_utama.rooms) ||
          parsed.properties.kos_utama.rooms.length === 0
        ) {
          return { ok: false, reason: 'Format data save tidak valid atau struktur kamar rusak.' };
        }
        const base = createInitialState(42);
        const mergeProp = (key) => {
          const baseProp = base.properties[key];
          const savedProp = parsed.properties?.[key];
          if (!savedProp || typeof savedProp !== 'object') return baseProp;
          const rooms =
            Array.isArray(savedProp.rooms) && savedProp.rooms.length > 0
              ? savedProp.rooms.map((r) => ({ accrued: 0, ...r }))
              : baseProp.rooms;
          return {
            ...baseProp,
            ...savedProp,
            rooms,
          };
        };
        const mergedProperties = {
          kos_utama: mergeProp('kos_utama'),
          kos_cabang: mergeProp('kos_cabang'),
          kos_ketiga: mergeProp('kos_ketiga'),
        };

        const parsedLots = Array.isArray(parsed.landLots) ? parsed.landLots : [];
        const mergedLandLots = base.landLots.map((bLot) => {
          const savedLot = parsedLots.find((l) => l && l.id === bLot.id);
          return {
            ...bLot,
            ...(savedLot || {}),
            id: bLot.id,
            name: bLot.name,
            zone: bLot.zone,
            minLevel: bLot.minLevel,
            price: bLot.price,
            mult: bLot.mult,
            gx0: bLot.gx0,
            gx1: bLot.gx1,
            gy0: bLot.gy0,
            gy1: bLot.gy1,
            gx: bLot.gx,
            gy: bLot.gy,
            accrued: Number(savedLot?.accrued ?? savedLot?.pendingIncome ?? 0),
          };
        });

        // Map legacy sharedFacility keys cleanly
        const rawShared = parsed.sharedFacilities || {};
        const mergedShared = { ...base.sharedFacilities };
        for (const key of Object.keys(mergedShared)) {
          if (typeof rawShared[key] === 'number') mergedShared[key] = rawShared[key];
        }
        if (rawShared.parking && !mergedShared.coveredParking) mergedShared.coveredParking = rawShared.parking;
        if (rawShared.laundry && !mergedShared.washer) mergedShared.washer = rawShared.laundry;
        if (rawShared.garden && !mergedShared.mushola) mergedShared.mushola = rawShared.garden;

        // Map legacy staff booleans -> staffTeams & keeper
        const rawStaff = parsed.staff || {};
        const mergedStaffTeams = {
          cleaner: {
            count: parsed.staffTeams?.cleaner?.count ?? (rawStaff.cleaner ? 1 : 0),
            level: parsed.staffTeams?.cleaner?.level ?? 1,
          },
          guard: {
            count: parsed.staffTeams?.guard?.count ?? (rawStaff.guard ? 1 : 0),
            level: parsed.staffTeams?.guard?.level ?? 1,
          },
        };
        const keeperActive = Boolean(rawStaff.keeper || rawStaff.mandor);
        const shopkeeperActive = Boolean(rawStaff.shopkeeper || parsed.warung?.keeperHired);

        const normalizedQueue = (Array.isArray(parsed.tukangQueue) ? parsed.tukangQueue : []).map((t) => {
          const remSec = t.remainingSec ?? (t.remainingHours || 1) * REAL_SEC_PER_GAME_HOUR;
          const totSec = t.totalSec ?? (t.totalHours || 1) * REAL_SEC_PER_GAME_HOUR;
          return {
            ...t,
            totalSec: totSec,
            remainingSec: remSec,
            totalHours: Number((totSec / REAL_SEC_PER_GAME_HOUR).toFixed(2)),
            remainingHours: Number((remSec / REAL_SEC_PER_GAME_HOUR).toFixed(2)),
          };
        });

        state = {
          ...base,
          ...parsed,
          properties: mergedProperties,
          landLots: mergedLandLots,
          sharedFacilities: mergedShared,
          megaFacilities: { ...base.megaFacilities, ...(parsed.megaFacilities || {}) },
          staffTeams: mergedStaffTeams,
          staff: {
            ...base.staff,
            ...rawStaff,
            cleaner: mergedStaffTeams.cleaner.count > 0,
            guard: mergedStaffTeams.guard.count > 0,
            keeper: keeperActive,
            mandor: keeperActive,
            shopkeeper: shopkeeperActive,
          },
          rival: { ...base.rival, ...(parsed.rival || {}) },
          casino: { ...base.casino, ...(parsed.casino || {}) },
          dailyLogin: { ...base.dailyLogin, ...(parsed.dailyLogin || {}) },
          monthLedger: { ...base.monthLedger, ...(parsed.monthLedger || {}) },
          cosmetics: { ...base.cosmetics, ...(parsed.cosmetics || {}) },
          missions: {
            ...base.missions,
            ...(parsed.missions || {}),
            chestsClaimed: Array.isArray(parsed.missions?.chestsClaimed) ? parsed.missions.chestsClaimed : [],
            stats: { ...base.missions.stats, ...(parsed.missions?.stats || {}) },
          },
          warung: {
            ...base.warung,
            ...(parsed.warung || {}),
            keeperHired: shopkeeperActive,
            stock: { ...base.warung.stock, ...(parsed.warung?.stock || {}) },
          },
          investments: {
            ...base.investments,
            ...(parsed.investments || {}),
            prices: { ...base.investments.prices, ...(parsed.investments?.prices || {}) },
            holdings: { ...base.investments.holdings, ...(parsed.investments?.holdings || {}) },
            history: { ...base.investments.history, ...(parsed.investments?.history || {}) },
          },
          applicants: Array.isArray(parsed.applicants) ? parsed.applicants : base.applicants,
          tukangQueue: normalizedQueue,
          loans: Array.isArray(parsed.loans) ? parsed.loans : [],
          chats: Array.isArray(parsed.chats) ? parsed.chats : [],
          eventQueue: Array.isArray(parsed.eventQueue) ? parsed.eventQueue : [],
          moneyDrops: Array.isArray(parsed.moneyDrops) ? parsed.moneyDrops : [],
          achievementsUnlocked: Array.isArray(parsed.achievementsUnlocked) ? parsed.achievementsUnlocked : [],
          achievementsClaimed: Array.isArray(parsed.achievementsClaimed) ? parsed.achievementsClaimed : [],
          isVip: Boolean(parsed.isJuragan || parsed.isVip),
          isJuragan: Boolean(parsed.isJuragan || parsed.isVip),
        };
        const now = Date.now();
        const report = applyOfflineProgress({ ...state, lastSavedAt: parsed.lastSavedAt }, { now });
        state.lastOfflineReport = report;
        state.lastSavedAt = now;
        lastTickWallMs = now;
        emit(true);
        return { ok: true, offlineReport: report };
      } catch (err) {
        console.error('Gagal memuat save JSON:', err);
        return { ok: false, reason: 'File JSON rusak atau tidak dapat dibaca.' };
      }
    },

    flushAutosave() {
      if (state.phase !== 'playing') return { ok: false };
      lastTickWallMs = Date.now();
      const saved = writeAutosaveNow();
      return { ok: saved };
    },

    syncOfflineCatchup(nowMs = Date.now()) {
      if (state.phase !== 'playing' || state.isBankrupt || state.speed <= 0) {
        lastTickWallMs = nowMs;
        return null;
      }
      const referenceTs = Math.max(Number(state.lastSavedAt) || 0, lastTickWallMs || 0);
      if (referenceTs <= 0 || nowMs - referenceTs < 5_000) {
        lastTickWallMs = nowMs;
        return null;
      }
      const report = applyOfflineProgress({ ...state, lastSavedAt: referenceTs }, { now: nowMs });
      state.lastSavedAt = nowMs;
      lastTickWallMs = nowMs;
      if (report) {
        if (state.lastOfflineReport) {
          const prev = state.lastOfflineReport;
          state.lastOfflineReport = {
            elapsedMinutes: (prev.elapsedMinutes || 0) + (report.elapsedMinutes || 0),
            gameHoursSimulated: Number(((prev.gameHoursSimulated || 0) + (report.gameHoursSimulated || 0)).toFixed(1)),
            rentDelta: (prev.rentDelta || 0) + (report.rentDelta || 0),
            businessDelta: (prev.businessDelta || 0) + (report.businessDelta || 0),
            cashDelta: (prev.cashDelta || 0) + (report.cashDelta || 0),
            tukangFinished: (prev.tukangFinished || 0) + (report.tukangFinished || 0),
            notes: [...(prev.notes || []), ...(report.notes || [])],
          };
        } else {
          state.lastOfflineReport = report;
        }
      }
      emit(true);
      return report;
    },

    saveToSlot(slotId = 'slot-1', { silent = false } = {}) {
      const storage = getSafeStorage();
      if (!storage) {
        return { ok: false, reason: 'localStorage tidak tersedia.' };
      }
      try {
        const json = store.exportSaveJson();
        storage.setItem(`${SAVE_STORAGE_PREFIX}${slotId}`, json);
        if (slotId === 'autosave') {
          lastAutosaveWriteMs = state.lastSavedAt;
        }
        if (!silent) {
          sfx.play('good');
          addToast(`Permainan disimpan ke ${slotId}!`, 'good');
          emit();
        }
        return { ok: true };
      } catch (err) {
        console.error('Gagal menyimpan slot:', err);
        return { ok: false, reason: 'Penyimpanan lokal penuh atau diblokir.' };
      }
    },

    loadFromSlot(slotId = 'slot-1') {
      const storage = getSafeStorage();
      if (!storage) {
        return { ok: false, reason: 'localStorage tidak tersedia.' };
      }
      const raw = storage.getItem(`${SAVE_STORAGE_PREFIX}${slotId}`);
      if (!raw) return { ok: false, reason: `Slot ${slotId} masih kosong.` };
      const res = store.importSaveJson(raw);
      if (res.ok) {
        addToast(`Save dari ${slotId} berhasil dimuat!`, 'good');
        emit(true);
      }
      return res;
    },

    listSaveSlots() {
      const storage = getSafeStorage();
      return SAVE_SLOTS.map((slotId) => {
        if (!storage) {
          return { slotId, empty: true };
        }
        const raw = storage.getItem(`${SAVE_STORAGE_PREFIX}${slotId}`);
        if (!raw) return { slotId, empty: true };
        try {
          const parsed = JSON.parse(raw);
          return {
            slotId,
            empty: false,
            kosName: parsed.kosName,
            ownerName: parsed.ownerName,
            level: parsed.level,
            month: parsed.month,
            day: parsed.day,
            cash: parsed.cash,
            lastSavedAt: parsed.lastSavedAt,
          };
        } catch {
          return { slotId, empty: true };
        }
      });
    },

    dismissMonthlyReport() {
      state.lastMonthlyReport = null;
      emit(true);
    },

    dismissOfflineReport() {
      state.lastOfflineReport = null;
      emit(true);
    },

    resetGame() {
      if (autosaveTimer !== null) {
        clearTimeout(autosaveTimer);
        autosaveTimer = null;
      }
      const storage = getSafeStorage();
      if (storage) {
        try {
          storage.removeItem(`${SAVE_STORAGE_PREFIX}autosave`);
        } catch {
          // ignore storage errors on reset
        }
      }
      lastTickWallMs = 0;
      lastAutosaveWriteMs = 0;
      state = createInitialState(42);
      emit();
    },
  };

  if (autoHydrate) {
    const storage = getSafeStorage();
    if (storage) {
      try {
        const rawAuto = storage.getItem(`${SAVE_STORAGE_PREFIX}autosave`);
        if (rawAuto) {
          const parsedPreview = JSON.parse(rawAuto);
          if (parsedPreview && parsedPreview.phase === 'playing') {
            isHydrating = true;
            const res = store.importSaveJson(rawAuto);
            isHydrating = false;
            if (res.ok && autoPersist) {
              writeAutosaveNow();
            }
          }
        }
      } catch (err) {
        isHydrating = false;
        console.error('Gagal memulihkan autosave:', err);
      }
    }
  }

  return store;
}

const WALL_PAINTS_ARR = Object.values(WALL_PAINT_MAP);

export const gameStore = createGameStore({ seed: 42, autoHydrate: true, autoPersist: true });

export function useGameStore(selector = (s) => s) {
  return useSyncExternalStore(
    gameStore.subscribe,
    () => selector(gameStore.getState()),
    () => selector(gameStore.getState())
  );
}

export default gameStore;
