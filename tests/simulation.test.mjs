import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  ACHIEVEMENTS,
  AD_CAMPAIGNS,
  APARTMENT_CONVERSION,
  BANK_LOANS,
  CAMERA_TARGETS,
  CASINO_BETS,
  CHANGELOG_ITEMS,
  COSMETICS_CATALOG,
  DAILY_LOGIN_REWARDS,
  EVENT_CARDS,
  FLOOR_BUILD_CONFIG,
  FLOOR_SYNERGIES,
  getScaledMissions,
  INITIAL_CONFIG,
  INSIDER_NEWS,
  INTRO_COMIC_PAGES,
  INVESTMENTS,
  JOBS,
  KEEPER_COLLECT_MODES,
  KOS_JOGJA_TEASER,
  LAKE_COTTAGES,
  LAND_LOTS,
  LEVEL_TITLES,
  levelCashReward,
  LOT_BUSINESSES,
  MEGA_FACILITIES,
  MISSION_SCALING_TIERS,
  MISSIONS,
  PETS,
  PINJOL_LOANS,
  PINJOL_MAX_TOTAL,
  PROFILE_FRAMES,
  PROFILE_TITLES,
  PULAU_WISATA_PROJECTS,
  RIVAL_CONFIG,
  ROOF_COLORS,
  ROOF_SHAPES,
  ROOM_FACILITIES,
  SHARED_FACILITIES,
  shorelineGy,
  SIGNBOARDS,
  STAFF_ROLES,
  STAFF_TEAMS,
  STAIR_STYLES,
  TIME_CONFIG,
  TRAIT_CONFLICTS,
  TRAITS,
  WALL_PAINTS,
  WARUNG_KEEPER_SALARIES,
  WARUNG_PRODUCTS,
  WARUNG_TIERS,
  WORLD_GRID_SPEC,
  WORLD_MAJOR_FOOTPRINTS,
  xpForLevel,
  YARD_PROPS,
} from '../src/game/data.js';
import {
  calculateNetWorth,
  computeCrisisTax,
  computeEffectiveRoomRent,
  computeFloorSynergies,
  computeKeeperSalary,
  computeMonthlyBills,
  computeMonthlyBillsBreakdown,
  computeMonthlyProjection,
  computeReputationFactors,
  computeRoomReferenceRent,
  computeRoomTier,
  computeShopkeeperSalary,
  computeTenantHappiness,
  createGameStore,
  formatClockDot,
  formatShortRp,
  getTukangSpeedupCost,
} from '../src/game/store.js';
import {
  CASH_TO_DIAMOND_PACKS,
  DIAMOND_TO_CASH_PACKS,
  DIAMOND_TO_CASH_PRESETS,
  DIAMOND_TO_CASH_RATE,
  INSTANT_BOOSTS,
  KOS_KETIGA_PURCHASE,
  PAKET_JURAGAN,
} from '../src/game/wallet.js';
import { buildLeaderboard, localApiRequest } from '../src/game/localApi.js';
import { bgm, RADIO_CHANNELS } from '../src/audio/bgm.js';
import { SFX_NAMES } from '../src/audio/sfx.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, '..');

test('1:1 PapiKos static catalog counts, exact values, XP/cash formulas & 49 cosmetics', () => {
  assert.equal(TIME_CONFIG.msPerGameHour, 2000);
  assert.equal(TIME_CONFIG.dayStartHour, 6);
  assert.equal(TIME_CONFIG.rentDropIntervalHours, 6);

  // Exact XP curve & cash reward formulas
  assert.equal(xpForLevel(1), 0);
  assert.equal(xpForLevel(2), 60);
  assert.equal(xpForLevel(3), 240);
  assert.equal(xpForLevel(4), 540);
  assert.equal(xpForLevel(5), 960);
  assert.equal(levelCashReward(2), 200_000);
  assert.equal(levelCashReward(3), 400_000);
  assert.equal(levelCashReward(4), 600_000);
  assert.equal(levelCashReward(5), 850_000);

  // Exact 60 Level Titles
  assert.equal(LEVEL_TITLES.length, 60);
  assert.equal(LEVEL_TITLES[0].title, 'Juragan Pemula');
  assert.equal(LEVEL_TITLES[4].title, 'Juragan Gang');
  assert.equal(LEVEL_TITLES[9].title, 'Juragan Kampung');
  assert.equal(LEVEL_TITLES[59].title, 'Dewa Kos');

  // 7 Room facilities (all instant)
  assert.equal(ROOM_FACILITIES.length, 7);
  assert.equal(ROOM_FACILITIES.find((f) => f.id === 'goodBed').levels.length, 7);
  for (const rf of ROOM_FACILITIES) {
    assert.equal(rf.instant, true, `Room facility ${rf.id} must be instant`);
  }

  // 10 Shared facilities: 9 instant x 5 levels + lift 1 level (60m Tukang)
  assert.equal(SHARED_FACILITIES.length, 10);
  for (const sf of SHARED_FACILITIES) {
    if (sf.id === 'lift') {
      assert.equal(sf.usesTukang, true);
      assert.equal(sf.levels.length, 1);
      assert.equal(sf.levels[0].cost, 30_000_000);
      assert.equal(sf.levels[0].buildMinutes, 60);
      assert.equal(sf.levels[0].upkeep, 500_000);
    } else {
      assert.equal(sf.usesTukang, false, `Shared facility ${sf.id} must be instant`);
      assert.equal(sf.levels.length, 5, `Shared facility ${sf.id} must have 5 levels`);
    }
  }

  // Exact floor build config
  assert.equal(FLOOR_BUILD_CONFIG.costByFloor[2].cost, 25_000_000);
  assert.equal(FLOOR_BUILD_CONFIG.costByFloor[2].buildMinutes, 15);
  assert.equal(FLOOR_BUILD_CONFIG.costByFloor[3].cost, 50_000_000);
  assert.equal(FLOOR_BUILD_CONFIG.costByFloor[4].cost, 75_000_000);
  assert.equal(FLOOR_BUILD_CONFIG.costByFloor[4].minLevel, 12);
  assert.equal(FLOOR_BUILD_CONFIG.costByFloor[8].cost, 300_000_000);
  assert.equal(FLOOR_BUILD_CONFIG.costByFloor[8].buildMinutes, 300);

  // Staff teams & roles
  assert.equal(STAFF_TEAMS.cleaner.maxCount, 15);
  assert.equal(STAFF_TEAMS.guard.maxCount, 15);
  assert.equal(STAFF_ROLES.length, 4);
  assert.deepEqual(WARUNG_KEEPER_SALARIES, [2_000_000, 2_500_000, 3_500_000, 5_000_000, 7_000_000]);

  // Warung 5 tiers (Lv1 unlock) & 15 exact products
  assert.equal(WARUNG_TIERS.length, 5);
  assert.equal(WARUNG_TIERS[0].minLevel, 1);
  assert.equal(WARUNG_PRODUCTS.length, 15);
  const indomie = WARUNG_PRODUCTS.find((p) => p.id === 'indomie');
  assert.equal(indomie.packSize, 40);
  assert.equal(indomie.packCost, 112_000);
  assert.equal(WARUNG_PRODUCTS.filter((p) => p.category === 1).length, 7);
  assert.equal(WARUNG_PRODUCTS.filter((p) => p.category === 2).length, 4);
  assert.equal(WARUNG_PRODUCTS.filter((p) => p.category === 3).length, 4);

  // 15 Land Lots exact prices & level rules (1:1 PapiKos he & M_())
  assert.equal(LAND_LOTS.length, 15);
  assert.deepEqual(
    LAND_LOTS.map((l) => l.price / 1_000_000),
    [40, 55, 75, 60, 50, 45, 55, 28, 32, 90, 110, 45, 48, 52, 58]
  );
  assert.equal(LAND_LOTS[0].minLevel, 1);
  assert.equal(LAND_LOTS[1].minLevel, 1);
  for (let i = 2; i < LAND_LOTS.length; i += 1) {
    assert.equal(LAND_LOTS[i].minLevel, 10);
  }

  // 18 Lot Businesses exact IDs
  assert.equal(LOT_BUSINESSES.length, 18);
  assert.deepEqual(
    LOT_BUSINESSES.map((b) => b.id),
    [
      'paidParking', 'konter', 'bengkel', 'fishing', 'warung', 'madura',
      'laundry', 'kopi', 'mahjong', 'padang', 'pool', 'futsal',
      'minimarket24', 'minimarket', 'perahu', 'kafeDanau', 'coworking', 'padel',
    ]
  );
  assert.equal(LOT_BUSINESSES.find((b) => b.id === 'perahu').lakeOnly, true);
  assert.equal(LOT_BUSINESSES.find((b) => b.id === 'kafeDanau').lakeOnly, true);

  // 4 Exact Ad Channels
  assert.equal(AD_CAMPAIGNS.length, 4);
  assert.deepEqual(AD_CAMPAIGNS.map((a) => a.id), ['brosur', 'spanduk', 'aplikasi', 'medsos']);
  assert.equal(AD_CAMPAIGNS.find((a) => a.id === 'spanduk').permanent, true);

  // 21 Achievements & 4-tier scaling missions (6 daily, 6 weekly, 5 monthly)
  assert.equal(ACHIEVEMENTS.length, 21);
  assert.ok(ACHIEVEMENTS.some((a) => a.title === 'Juragan warung' && a.xp === 80));
  assert.equal(MISSION_SCALING_TIERS.length, 4);
  assert.equal(MISSIONS.daily.length, 6);
  assert.equal(MISSIONS.weekly.length, 6);
  assert.equal(MISSIONS.monthly.length, 5);
  const lv35Missions = getScaledMissions(35);
  assert.equal(lv35Missions.tier.tier, 4);

  // Finance & Toko
  assert.equal(BANK_LOANS.length, 4);
  assert.equal(PINJOL_LOANS.length, 3);
  assert.equal(PINJOL_MAX_TOTAL, 20_000_000);
  assert.deepEqual(CASINO_BETS, [50_000, 200_000, 1_000_000, 5_000_000, 10_000_000]);
  assert.equal(INVESTMENTS.length, 6);
  assert.ok(INSIDER_NEWS.length >= 5);
  assert.equal(INSTANT_BOOSTS.length, 8);
  assert.deepEqual(DIAMOND_TO_CASH_PRESETS, [10, 50, 100, 200, 400, 800]);
  assert.equal(DIAMOND_TO_CASH_PACKS.length, 6);
  assert.equal(KOS_KETIGA_PURCHASE.cashCost, 1_000_000_000);
  assert.equal(KOS_KETIGA_PURCHASE.diamondCost, 1000);

  // Exact 49 Hias Kos Cosmetics (+ defaults)
  assert.equal(COSMETICS_CATALOG.length, 49);
  assert.equal(WALL_PAINTS.length, 11); // mint + 10
  assert.equal(STAIR_STYLES.length, 6); // beton + 5
  assert.equal(ROOF_COLORS.length, 6); // putih + 5
  assert.equal(ROOF_SHAPES.length, 6); // datar + 5
  assert.equal(SIGNBOARDS.length, 5); // kuning + 4
  assert.equal(PETS.length, 6);
  assert.equal(YARD_PROPS.length, 7);
  assert.equal(PROFILE_FRAMES.length, 5); // classic + 4
  assert.equal(PROFILE_TITLES.length, 3);

  // Endgame catalogs
  assert.equal(MEGA_FACILITIES.length, 2);
  assert.equal(LAKE_COTTAGES.length, 4);
  assert.equal(PULAU_WISATA_PROJECTS.length, 7);
  assert.equal(RIVAL_CONFIG.minLevel, 40);
  assert.equal(JOBS.length, 16);
  assert.equal(TRAITS.length, 15);
  assert.equal(TRAIT_CONFLICTS.length, 3);
  assert.equal(FLOOR_SYNERGIES.length, 5);
  assert.equal(INTRO_COMIC_PAGES.length, 3);
  assert.equal(DAILY_LOGIN_REWARDS.length, 7);
  assert.ok(EVENT_CARDS.some((e) => e.id === 'ev_sinetron_azab'));
});

test('Exact 1:1 initial state metrics (Kas 15jt, Aset 135jt, Tagihan 705rb = 300rb + 45rb + 360rb)', () => {
  const store = createGameStore({ seed: 101 });
  const s = store.getState();

  assert.equal(s.month, 1);
  assert.equal(s.day, 1);
  assert.equal(formatClockDot(s.gameHour), '06.00');
  assert.equal(s.cash, 15_000_000);
  assert.equal(calculateNetWorth(s), 135_000_000);

  const billBd = computeMonthlyBillsBreakdown(s);
  assert.equal(billBd.baseUtility, 300_000);
  assert.equal(billBd.pbb, 45_000);
  assert.equal(billBd.buildingMaintenance, 360_000);
  assert.equal(billBd.total, 705_000);
  assert.equal(computeMonthlyBills(s), 705_000);
  assert.equal(computeMonthlyProjection(s).netProfit, -705_000);

  assert.equal(s.reputation, 40);
  assert.equal(s.cleanliness, 94);
  assert.equal(s.security, 20);
  assert.equal(s.tukangSlots, 2);
  assert.equal(s.tukangQueue.length, 0);
  assert.equal(s.bonus2xHoursRemaining, 0);
  assert.equal(s.applicants.length, INITIAL_CONFIG.initialApplicants);

  const rooms = s.properties.kos_utama.rooms;
  assert.equal(rooms.length, 6);
  assert.equal(rooms.filter((r) => r.unlocked).length, 3);
  assert.equal(rooms.filter((r) => !r.unlocked).length, 3);
  assert.equal(rooms[0].code, '101');
  assert.equal(rooms[0].condition, 75);
  assert.equal(rooms[0].rent, 1_200_000);
  assert.equal(rooms[3].code, '104');
  assert.equal(rooms[3].unlockCost, 2_800_000);
  assert.equal(rooms[3].unlockMinutes, 1);

  assert.equal(formatShortRp(15_000_000), 'Rp 15jt');
  assert.equal(formatShortRp(135_000_000), 'Rp 135jt');
  assert.equal(formatShortRp(-705_000), '-Rp 705rb');
});

test('CRUCIAL 1:1 Rule - Room upgrades, batch upgrade, 9 shared facilities & Warung Lv1 are 100% INSTANT (0 Tukang!)', () => {
  const store = createGameStore({ seed: 202 });
  store.createNewKos('Kos Instan', 'Papi Budi');
  store.devAddCash(200_000_000);

  // 1. Open Warung at Level 1 -> INSTANT, 0 Tukang, 1 starter pack free, triggers 'Juragan warung' (+80 XP) -> Level 2 (+Rp 200rb)!
  assert.equal(store.getState().level, 1);
  const wRes = store.openWarung();
  assert.equal(wRes.ok, true);
  assert.equal(store.getState().tukangQueue.length, 0, 'openWarung must NEVER use Tukang');
  assert.equal(store.getState().warung.opened, true);
  assert.equal(store.getState().warung.tier, 1);
  assert.equal(store.getState().warung.stock.indomie, 40, 'Starter pack 1 dus (40) indomie gratis');
  assert.equal(store.getState().warung.stock.kopi, 50, 'Starter pack 1 renteng (50) kopi gratis');
  assert.ok(store.getState().achievementsUnlocked.includes('ach_warung'));
  assert.equal(store.getState().level, 2, 'Juragan warung +80 XP must level up immediately from Lv1 to Lv2');
  assert.equal(store.getState().pendingLevelUps[0].cashReward, 200_000);
  const cashBeforeLvClaim = store.getState().cash;
  assert.equal(store.claimLevelUp().ok, true);
  assert.equal(store.getState().cash, cashBeforeLvClaim + 200_000);

  // 2. Accept applicant into r_101 (NO DP!) and upgrade room facility -> INSTANT (0 Tukang), +6 mood 14d, auto-raise rent & XP!
  const app = store.getState().applicants[0];
  const cashBeforeAccept = store.getState().cash;
  const accRes = store.acceptApplicant(app.id, 'kos_utama', 'r_101');
  assert.equal(accRes.ok, true);
  assert.equal(store.getState().cash, cashBeforeAccept, 'acceptApplicant must NOT charge upfront DP');

  const xpBefore = store.getState().xp;
  const rentBefore = store.getState().properties.kos_utama.rooms[0].rent;
  const upgRes = store.upgradeRoomFacility('kos_utama', 'r_101', 'ac');
  assert.equal(upgRes.ok, true);
  assert.equal(store.getState().tukangQueue.length, 0, 'upgradeRoomFacility must be 100% INSTANT (0 Tukang)');
  assert.equal(store.getState().properties.kos_utama.rooms[0].facilities.ac, 1);
  // XP = 25 + min(100, floor(1_250_000 / 1e6) * 10) = 35
  assert.equal(upgRes.xpGain, 35);
  assert.ok(store.getState().xp >= xpBefore + 35);
  const r101 = store.getState().properties.kos_utama.rooms[0];
  assert.ok(r101.tenant.moodBuffs.some((b) => b.id === 'room_upgrade' && b.delta === 6 && b.daysRemaining === 14));
  assert.ok(r101.rent >= rentBefore, 'Room rent should auto-adjust upward after facility upgrade');

  // 3. Batch upgrade floor -> INSTANT (0 Tukang), upgrades all unlocked rooms & raises tier
  const b1 = store.batchUpgradeFloor('kos_utama', 1, 'goodBed');
  assert.equal(b1.ok, true);
  assert.equal(b1.upgraded, 3);
  assert.equal(store.getState().tukangQueue.length, 0, 'batchUpgradeFloor must be 100% INSTANT');
  assert.equal(computeRoomTier(store.getState().properties.kos_utama.rooms[0]).name, 'Nyaman');
  store.batchUpgradeFloor('kos_utama', 1, 'ensuite');
  store.batchUpgradeFloor('kos_utama', 1, 'desk');
  assert.equal(computeRoomTier(store.getState().properties.kos_utama.rooms[0]).name, 'Premium');

  // 4. ALL 9 non-lift shared facilities -> 100% INSTANT (0 Tukang)!
  const nonLiftIds = ['wifi', 'kitchen', 'washer', 'lounge', 'coveredParking', 'cctv', 'gym', 'mushola', 'rooftop'];
  for (const id of nonLiftIds) {
    const res = store.upgradeSharedFacility(id);
    assert.equal(res.ok, true, `Shared facility ${id} should upgrade`);
    assert.equal(res.queued, false, `Shared facility ${id} must NOT queue on Tukang`);
    assert.equal(store.getState().sharedFacilities[id], 1);
  }
  assert.equal(store.getState().tukangQueue.length, 0, 'All 9 non-lift shared facilities must leave tukangQueue empty');

  // 5. Restock Warung & Upgrade Warung -> 100% INSTANT (0 Tukang) + bonus starter packs for new tier
  store.devAddLevels(5);
  const upgW = store.upgradeWarung();
  assert.equal(upgW.ok, true);
  assert.equal(store.getState().warung.tier, 2);
  assert.equal(store.getState().warung.stock.gas, 10, 'Tier 2 unlocks Gas LPG with 1 free starter pack (10)');
  assert.equal(store.getState().tukangQueue.length, 0, 'upgradeWarung must be 100% INSTANT');

  // 6. Floor Synergy still works
  const rooms = store.getState().properties.kos_utama.rooms;
  rooms[0].tenant = { id: 't1', name: 'A', jobId: 'remoteWorker', traits: ['neat'] };
  rooms[1].tenant = { id: 't2', name: 'B', jobId: 'onlineSeller', traits: ['friendly'] };
  rooms[2].tenant = { id: 't3', name: 'C', jobId: 'freelancer', traits: ['onTime'] };
  const synergies = computeFloorSynergies(store.getState().properties.kos_utama);
  assert.ok((synergies[1] || []).some((sy) => sy.id === 'startup'));
});

test('Exact Tukang projects, real-sec timers, Qa speedup formula & Lv10 free 3rd slot', () => {
  // Exact Qa speedup formula verification
  assert.equal(getTukangSpeedupCost(60), 1);
  assert.equal(getTukangSpeedupCost(900), 15);
  assert.equal(getTukangSpeedupCost(1800), 30);
  assert.equal(getTukangSpeedupCost(3600), 30);
  assert.equal(getTukangSpeedupCost(14400), 120);
  assert.equal(getTukangSpeedupCost(21600), 180);

  const store = createGameStore({ seed: 303 });
  store.createNewKos('Kos Tukang', 'Papi');
  store.devAddCash(500_000_000);

  // Lift rejected on 1-floor building
  assert.equal(store.upgradeSharedFacility('lift').ok, false);

  // Unlock room 104 (1m = 60s) & Build Floor 2 (Rp 25jt, 15m = 900s) -> uses 2/2 Tukang slots
  const cashBefore = store.getState().cash;
  assert.equal(store.unlockRoom('kos_utama', 'r_104').ok, true);
  assert.equal(store.buildFloor('kos_utama').ok, true);
  assert.equal(store.getState().cash, cashBefore - 2_800_000 - 25_000_000);
  assert.equal(store.getState().tukangQueue.length, 2);
  assert.equal(store.getState().tukangQueue[0].totalSec, 60);
  assert.equal(store.getState().tukangQueue[1].totalSec, 900);

  // 3rd Tukang task blocked while 2/2 busy
  assert.equal(store.unlockRoom('kos_utama', 'r_105').ok, false);

  // Pre-Lv10: cannot buy extra Tukang with cash (must use 150 Diamond)
  assert.equal(store.addExtraTukang('cash').ok, false);
  store.devAddDiamonds(500);
  assert.equal(store.addExtraTukang('diamond').ok, true); // -150D -> 3 slots
  assert.equal(store.getState().tukangSlots, 3);
  assert.equal(store.getState().diamonds, 350);

  // Tick 60 seconds at 1x speed (30 calls of tick(2.0)) -> finishes 1m unlockRoom r_104!
  for (let i = 0; i < 30; i += 1) store.tick(2.0);
  assert.equal(store.getState().properties.kos_utama.rooms.find((r) => r.code === '104').unlocked, true);
  assert.equal(store.getState().tukangQueue.length, 1);

  // Speed up Floor 2 using exact Qa formula
  const f2Task = store.getState().tukangQueue[0];
  const expectedCost = getTukangSpeedupCost(f2Task.remainingSec);
  const dBefore = store.getState().diamonds;
  const spRes = store.speedUpTukang(f2Task.id);
  assert.equal(spRes.ok, true);
  assert.equal(spRes.diamondCost, expectedCost);
  assert.equal(store.getState().diamonds, dBefore - expectedCost);
  assert.equal(store.getState().properties.kos_utama.floors, 2);

  // Now with 2 floors, Lift (Rp 30jt, 60m Tukang) works!
  const liftRes = store.upgradeSharedFacility('lift');
  assert.equal(liftRes.ok, true);
  assert.equal(liftRes.queued, true);
  assert.equal(store.getState().tukangQueue[0].totalSec, 3600);
  store.devFinishAllTukang();
  assert.equal(store.getState().sharedFacilities.lift, 1);

  // Exact computeRoomReferenceRent with lift (+5%)
  const refWithLift = computeRoomReferenceRent(
    store.getState().properties.kos_utama.rooms[0],
    store.getState().properties.kos_utama,
    store.getState()
  );
  assert.equal(refWithLift, Math.round(1_200_000 * 1.05));

  // Level 10 automatically grants free Tukang slot!
  const slotsBeforeLv10 = store.getState().tukangSlots;
  store.devAddLevels(9); // reaches Lv 10+
  assert.ok(store.getState().level >= 10);
  assert.equal(store.getState().tukangLv10Granted, true);
  assert.equal(store.getState().tukangSlots, slotsBeforeLv10 + 1);

  // Purchase #2 (300D) hits max 5 slots, further purchases blocked
  assert.equal(store.addExtraTukang('cash').ok, false, 'Purchase #2 requires 300D, not cash');
  store.devAddDiamonds(300);
  assert.equal(store.addExtraTukang('diamond').ok, true);
  assert.equal(store.getState().tukangSlots, 5);
  assert.equal(store.addExtraTukang('diamond').ok, false, 'Max 5 slots reached');
});

test('Exact 6-hour rent drops (1,2jt/120 = 10rb), collectRoomAccrued, collectAllDrops & tenant actions', () => {
  const store = createGameStore({ seed: 404 });
  store.createNewKos('Kos Sewa', 'Papi');
  store.devAddCash(50_000_000);

  // Place tenant in r_101 with exact 1,2jt rent
  const app = store.getState().applicants[0];
  store.acceptApplicant(app.id, 'kos_utama', 'r_101');
  store.setRoomRent('kos_utama', 'r_101', 1_200_000);

  // Skip 6 game hours -> exactly 1 drop = 1_200_000 / 120 = Rp 10.000!
  store.devSkipTime(6);
  assert.equal(store.getState().properties.kos_utama.rooms[0].accrued, 10_000);

  // Skip another 6 game hours -> Rp 20.000!
  store.devSkipTime(6);
  assert.equal(store.getState().properties.kos_utama.rooms[0].accrued, 20_000);

  // Collect room accrued
  const c0 = store.getState().cash;
  const colRes = store.collectRoomAccrued('kos_utama', 'r_101');
  assert.equal(colRes.ok, true);
  assert.equal(colRes.amount, 20_000);
  assert.equal(store.getState().cash, c0 + 20_000);
  assert.equal(store.getState().properties.kos_utama.rooms[0].accrued, 0);

  // Move tenant r_101 -> r_102 (empty = Rp 150rb, +3 mood 7d, 7d cooldown)
  const cashBeforeMove = store.getState().cash;
  const mvRes = store.moveOrSwapTenant('kos_utama', 'r_101', 'kos_utama', 'r_102');
  assert.equal(mvRes.ok, true);
  assert.equal(mvRes.isSwap, false);
  assert.equal(mvRes.cost, 150_000);
  assert.equal(store.getState().cash, cashBeforeMove - 150_000);
  assert.equal(store.getState().properties.kos_utama.rooms[0].tenant, null);
  assert.ok(store.getState().properties.kos_utama.rooms[1].tenant);
  assert.ok(store.getState().properties.kos_utama.rooms[1].tenant.moodBuffs.some((b) => b.id === 'move_room' && b.delta === 3));
  // Cooldown blocks immediate second move
  assert.equal(store.moveOrSwapTenant('kos_utama', 'r_102', 'kos_utama', 'r_101').ok, false);

  // Swap after 7 days cooldown (Rp 300rb)
  const app2 = store.getState().applicants[0];
  store.acceptApplicant(app2.id, 'kos_utama', 'r_103');
  store.devSkipTime(24 * 7);
  const swapRes = store.moveOrSwapTenant('kos_utama', 'r_102', 'kos_utama', 'r_103');
  assert.equal(swapRes.ok, true);
  assert.equal(swapRes.isSwap, true);
  assert.equal(swapRes.cost, 300_000);

  // Warn tenant SP1 (-4 mood 14d, -4 bond, 30d behaved, 7d cooldown)
  const bondBeforeWarn = store.getState().properties.kos_utama.rooms[1].tenant.bond;
  const sp1 = store.warnTenant('kos_utama', 'r_102');
  assert.equal(sp1.ok, true);
  assert.equal(sp1.warningLevel, 1);
  assert.equal(sp1.moodPenalty, -4);
  assert.equal(store.getState().properties.kos_utama.rooms[1].tenant.behavedDays, 30);
  assert.equal(store.getState().properties.kos_utama.rooms[1].tenant.bond, bondBeforeWarn - 4);
  assert.equal(store.warnTenant('kos_utama', 'r_102').ok, false, 'Warn cooldown 7d active');

  // Arrears: collectAllDrops skips delinquent tenant; collectTenantArrears 'soft' vs 'hard'
  const r102 = store.getState().properties.kos_utama.rooms[1];
  r102.tenant.arrears = 600_000;
  r102.accrued = 10_000;
  store.collectAllDrops();
  assert.equal(r102.accrued, 10_000, 'collectAllDrops must skip delinquent tenant');
  assert.equal(store.collectRoomAccrued('kos_utama', 'r_102').ok, false);

  // Soft collect has NO mood/bond penalty
  const bondBeforeSoft = r102.tenant.bond;
  const softRes = store.collectTenantArrears('kos_utama', 'r_102', 'soft');
  assert.equal(softRes.ok, true);
  assert.equal(r102.tenant.bond, bondBeforeSoft, 'Soft collection must not penalize bond');
  assert.equal(store.collectTenantArrears('kos_utama', 'r_102', 'hard').ok, false, '7d arrears collect cooldown');

  // Hard collect after 7d cooldown ALWAYS gives -15 mood 14d & -4 bond
  store.devSkipTime(24 * 7);
  r102.tenant.arrears = 600_000;
  const bondBeforeHard = r102.tenant.bond;
  const hardRes = store.collectTenantArrears('kos_utama', 'r_102', 'hard');
  assert.equal(hardRes.ok, true);
  assert.equal(r102.tenant.bond, bondBeforeHard - 4);
  assert.ok(r102.tenant.moodBuffs.some((b) => b.id === 'hard_collect' && b.delta === -15 && b.daysRemaining === 14));
});

test('Staff Teams (Cleaner/Guard 0-15 + Train), Penjaga Kos (buffer 2jt), Penjaga Toko & Kavling rules', () => {
  const store = createGameStore({ seed: 505 });
  store.createNewKos('Kos Staf', 'Papi');
  store.devAddCash(600_000_000);
  store.devAddLevels(15);

  // Cleaner & Guard Teams
  assert.equal(store.setStaffTeamCount('cleaner', 3).ok, true);
  assert.equal(store.getState().staffTeams.cleaner.count, 3);
  const trC = store.trainStaffTeam('cleaner');
  assert.equal(trC.ok, true);
  assert.equal(trC.cost, 1_500_000 * 3);
  assert.equal(store.getState().staffTeams.cleaner.level, 2);

  assert.equal(store.setStaffTeamCount('guard', 2).ok, true);
  const trG = store.trainStaffTeam('guard');
  assert.equal(trG.ok, true);
  assert.equal(trG.cost, 2_000_000 * 2);
  assert.equal(store.getState().staffTeams.guard.level, 2);

  // Penjaga Kos (Keeper) & threshold
  assert.equal(store.hireStaff('keeper').ok, true);
  assert.equal(computeKeeperSalary(store.getState()), 2_500_000);
  assert.equal(store.setKeeperThreshold(90).ok, true);
  assert.equal(store.setKeeperThreshold(65).ok, false);
  assert.equal(store.getState().keeperRepairThreshold, 90);

  // Warung + Penjaga Toko salary scales by tier
  assert.equal(store.openWarung().ok, true);
  assert.equal(store.hireWarungKeeper().ok, true);
  assert.equal(computeShopkeeperSalary(store.getState()), 2_000_000);
  assert.equal(store.upgradeWarung().ok, true);
  assert.equal(computeShopkeeperSalary(store.getState()), 2_500_000);

  // Kavling: buy INSTAN, build/upgrade TUKANG, max 2 per type, lakeOnly enforced, demolish 10%, mortgage 50%
  assert.equal(store.buyLandLot('lot_1').ok, true);
  assert.equal(store.buyLandLot('lot_2').ok, true);
  assert.equal(store.buyLandLot('lot_3').ok, true);
  assert.equal(store.buyLandLot('lot_10').ok, true); // tepiDanau
  assert.equal(store.getState().tukangQueue.length, 0, 'Buying lots is instant');

  // Lake-only business rejected on non-lake lot
  assert.equal(store.buildLotBusiness('lot_1', 'perahu').ok, false);
  assert.equal(store.buildLotBusiness('lot_10', 'perahu').ok, true);
  assert.equal(store.getState().tukangQueue.length, 1);
  assert.equal(store.getState().tukangQueue[0].durationMinutes, 60);

  // Max 2 of same business type across map
  assert.equal(store.buildLotBusiness('lot_1', 'kopi').ok, true);
  assert.equal(store.buildLotBusiness('lot_2', 'kopi').ok, true);
  store.devFinishAllTukang();
  assert.equal(store.buildLotBusiness('lot_3', 'kopi').ok, false, 'Max 2 per business type enforced');

  // Upgrade lot business: 0.5x duration (30m for menengah), cost = round(55jt * 0.6 * 1) = 33jt
  const uLot = store.upgradeLotBusiness('lot_1');
  assert.equal(uLot.ok, true);
  assert.equal(uLot.cost, 33_000_000);
  assert.equal(uLot.durationMinutes, 30);
  store.devFinishAllTukang();
  assert.equal(store.getState().landLots.find((l) => l.id === 'lot_1').level, 2);

  // Demolish refund 10% (INSTANT) & Mortgage 50% (INSTANT)
  const dmRes = store.demolishLotBusiness('lot_2');
  assert.equal(dmRes.ok, true);
  assert.equal(dmRes.refund, Math.round(55_000_000 * 0.1));
  const mgRes = store.mortgageLandLot('lot_1');
  assert.equal(mgRes.ok, true);
  assert.equal(mgRes.principal, 20_000_000); // 50% of lot_1 (40jt)
  assert.equal(store.mortgageLandLot('lot_1').ok, false, 'Cannot double-mortgage same lot');
});

test('Bank early payoff (-50% remaining interest), Pinjol max 20jt, Monthly Investments & Casino', () => {
  const store = createGameStore({ seed: 606 });
  store.createNewKos('Kos Finansial', 'Papi');

  // Bank loan KUR (20jt, 12m, 1.5% flat) & early payoff discount 50% remaining interest
  const repBefore = store.getState().reputation;
  assert.equal(store.takeBankLoan('kur').ok, true);
  assert.equal(store.getState().reputation, repBefore);
  const kurLoan = store.getState().loans[0];
  // Remaining interest = (20jt * 0.015) * 12 = 3.6jt -> 50% = 1.8jt -> payoff = 21.8jt
  store.devAddCash(50_000_000);
  const repRes = store.repayLoan(kurLoan.id);
  assert.equal(repRes.ok, true);
  assert.equal(repRes.payoff, 21_800_000);

  // Pinjol max total 20jt cap
  assert.equal(store.takePinjol('pinjol_sultan').ok, true); // 5jt
  assert.equal(store.takePinjol('pinjol_sultan').ok, true); // 10jt
  assert.equal(store.takePinjol('pinjol_sultan').ok, true); // 15jt
  assert.equal(store.takePinjol('pinjol_sultan').ok, true); // 20jt
  assert.equal(store.takePinjol('pinjol_kilat').ok, false, 'Pinjol cap 20jt enforced');

  // Investments move on monthly closing (NOT daily!)
  assert.equal(store.buyInvestment('saham', 10).ok, false, 'Saham unlocks at Lv 3');
  assert.equal(store.buyInvestment('emas', 2).ok, true);
  const emasDay1 = store.getState().investments.prices.emas;
  store.devSkipTime(24); // 1 day -> price unchanged!
  assert.equal(store.getState().investments.prices.emas, emasDay1, 'Investment prices only update at monthly closing');
  store.devSkipTime(24 * 30); // full month -> history grows!
  assert.ok(store.getState().investments.history.emas.length >= 2);
  assert.equal(store.sellInvestment('emas', 1).ok, true);

  // Casino: 50x/5x/2x Slot, 70x Togel, 2x/36x Rolet + fairMode toggle
  assert.equal(store.getState().casino.fairMode, false);
  assert.equal(store.playSlot(50_000).ok, true);
  assert.equal(store.playTogel(50_000, 42).ok, true);
  assert.equal(store.playRolet(50_000, 'merah').ok, true);
  assert.equal(store.playRolet(50_000, 'hijau').ok, true);
  store.toggleFairCasino();
  assert.equal(store.getState().casino.fairMode, true);

  // Crisis Tax Lv 35+ (20% / 40% / 50% above 500jt)
  assert.equal(computeCrisisTax(34, 1_000_000_000), 0);
  assert.equal(computeCrisisTax(35, 500_000_000), 0);
  assert.equal(computeCrisisTax(35, 700_000_000), 40_000_000); // 200jt * 20%
  assert.equal(computeCrisisTax(35, 2_000_000_000), 400_000_000); // 1M*20% + 500jt*40%
  assert.equal(computeCrisisTax(35, 6_000_000_000), 2_100_000_000); // 1M*20% + 3.5M*40% + 1M*50%
});

test('Toko boosts (VVIP 3x, Rename Card, Paket Juragan), Kos 2 Renovate, Kos 3, Apt, Mega, Cottages & Pulau Lv50', () => {
  const store = createGameStore({ seed: 707 });
  store.createNewKos('Kos Sultan', 'Papi');

  // Paket Juragan via Level 10 free unlock (zero QRIS!)
  store.devAddLevels(9); // Lv 10 -> auto free slot #3 (tukangSlots=3)
  assert.equal(store.getState().tukangSlots, 3);
  const cashBefore = store.getState().cash;
  assert.equal(store.buyPaketJuragan('level').ok, true);
  assert.equal(store.getState().isJuragan, true);
  assert.equal(store.getState().cash, cashBefore + PAKET_JURAGAN.starterCashBonus);
  assert.equal(store.getState().diamonds, PAKET_JURAGAN.starterDiamondBonus);
  assert.equal(store.getState().tukangSlots, 4);

  // Exchange Cash -> Diamond & Diamond -> Cash (1D = 100rb)
  const d0 = store.getState().diamonds;
  assert.equal(store.exchangeCashToDiamonds(CASH_TO_DIAMOND_PACKS[0].id).ok, true);
  assert.equal(store.getState().diamonds, d0 + 10);
  const c0 = store.getState().cash;
  assert.equal(store.exchangeDiamondsToCash('d2c_10').ok, true);
  assert.equal(store.getState().cash, c0 + 10 * DIAMOND_TO_CASH_RATE);

  // VVIP Guest (80D -> 3x rent for 30 days)
  assert.equal(store.useInstantBoost('vvip_guest').ok, true);
  const vvipRoom = store.getState().properties.kos_utama.rooms.find((r) => r.tenant?.isVvip);
  assert.ok(vvipRoom, 'VVIP guest must occupy an unlocked room');
  assert.equal(vvipRoom.tenant.vvipDaysLeft, 30);
  const effVvip = computeEffectiveRoomRent(vvipRoom, store.getState().properties.kos_utama, store.getState());
  assert.ok(effVvip >= vvipRoom.rent * 3, 'VVIP tenant must pay at least 3x base rent');

  // Rename card (250D) & renameKos
  assert.equal(store.useInstantBoost('rename_card').ok, true);
  assert.equal(store.getState().renameCards, 1);
  assert.equal(store.renameKos('Kos Maharaja', 'Sultan Budi').ok, true);
  assert.equal(store.getState().kosName, 'Kos Maharaja');
  assert.equal(store.getState().ownerName, 'Sultan Budi');
  assert.equal(store.getState().renameCards, 0);

  // Hias Kos 49 cosmetics across building, yard, pet, frame & title
  store.devAddDiamonds(2500);
  assert.equal(store.buyOrEquipBuildingCosmetic('roofShape', 'joglo', 'kos_utama', 'diamond').ok, true);
  assert.equal(store.buyOrEquipBuildingCosmetic('signboard', 'led', 'kos_utama', 'diamond').ok, true);
  assert.equal(store.buyOrTogglePet('kucing_oyen', 'diamond').ok, true);
  assert.equal(store.buyOrToggleYardProp('pohon_sakura', 'diamond').ok, true);
  assert.equal(store.buyOrEquipTitle('title_sultan', 'diamond').ok, true);
  assert.equal(store.getState().properties.kos_utama.roofShape, 'joglo');
  assert.equal(store.getState().properties.kos_utama.signboard, 'led');

  // Late-game expansions: Kos 2 (180jt) + renovateAnnex (90jt, 30m -> B101-B106), Kos 3 (1000D -> C101-C106)
  store.devAddCash(200_000_000_000);
  store.devAddLevels(42); // Lv 52

  assert.equal(store.buyProperty('kos_cabang').ok, true);
  assert.equal(store.getState().properties.kos_cabang.renovated, false);
  assert.equal(store.renovateAnnex().ok, true);
  store.devFinishAllTukang();
  assert.equal(store.getState().properties.kos_cabang.renovated, true);
  assert.equal(store.getState().properties.kos_cabang.rooms.filter((r) => r.unlocked).length, 6);
  assert.equal(store.getState().properties.kos_cabang.rooms[0].code, 'B101');

  assert.equal(store.buyProperty('kos_ketiga', 'diamond').ok, true);
  assert.equal(store.getState().properties.kos_ketiga.rooms.filter((r) => r.unlocked).length, 6);
  assert.equal(store.getState().properties.kos_ketiga.rooms[0].code, 'C101');

  // Build up to 4 floors on Kos 1 & Kos 2, then convert both to Apartment (120jt, 240m Tukang)
  for (let i = 0; i < 3; i += 1) {
    assert.equal(store.buildFloor('kos_utama').ok, true);
    assert.equal(store.buildFloor('kos_cabang').ok, true);
    store.devFinishAllTukang();
  }
  assert.equal(store.convertToApartment('kos_utama').ok, true);
  assert.equal(store.convertToApartment('kos_cabang').ok, true);
  store.devFinishAllTukang();
  assert.equal(store.getState().properties.kos_utama.isApartment, true);
  assert.equal(store.getState().properties.kos_cabang.isApartment, true);

  // Mega facilities (Sky Pool toggleable +5%, Bioskop) & Sequential Lake Cottages
  assert.equal(store.buildMegaFacility('sky_pool').ok, true);
  assert.equal(store.buildMegaFacility('bioskop_foodcourt').ok, true);
  store.devFinishAllTukang();
  assert.equal(store.toggleSkyPool().active, false);
  assert.equal(store.toggleSkyPool().active, true);

  assert.equal(store.buyLakeCottage('cottage_2').ok, false, 'Cottages must be bought sequentially 1->4');
  assert.equal(store.buyLakeCottage('cottage_1').ok, true);
  store.devFinishAllTukang();
  assert.equal(store.getState().lakeCottages.cottage_1.unlockedRooms, 2, 'Cottage starts with 2 starter rooms');

  // Unlock cottage rooms up to max 6, including queue-aware cap validation
  const cotProjBefore = computeMonthlyProjection(store.getState()).passivePropertyIncome;
  assert.equal(store.unlockCottageRoom('cottage_1').ok, true);
  assert.equal(store.unlockCottageRoom('cottage_1').ok, true);
  store.devFinishAllTukang();
  assert.equal(store.getState().lakeCottages.cottage_1.unlockedRooms, 4);
  assert.ok(
    computeMonthlyProjection(store.getState()).passivePropertyIncome > cotProjBefore,
    'Unlocking cottage rooms increases monthly passive projection'
  );
  // Queue remaining 2 rooms (4 + 2 = 6), 3rd queued attempt must fail even with a free tukang slot
  assert.equal(store.unlockCottageRoom('cottage_1').ok, true);
  assert.equal(store.unlockCottageRoom('cottage_1').ok, true);
  assert.equal(store.unlockCottageRoom('cottage_1').ok, false, 'Cottage room queue must enforce 6-room cap');
  store.devFinishAllTukang();
  assert.equal(store.getState().lakeCottages.cottage_1.unlockedRooms, 6);
  assert.equal(store.unlockCottageRoom('cottage_1').ok, false, 'Cottage room unlock must reject at 6/6');

  assert.equal(store.buyLakeCottage('cottage_2').ok, true);
  store.devFinishAllTukang();

  // Rival buyout Lv40 & Pulau Wisata Lv50 + Tower Floors + Room cap & revenue
  assert.equal(store.buyoutRival().ok, true);
  assert.equal(store.buildPulauProject('jembatan').ok, true);
  store.devFinishAllTukang();
  assert.equal(store.buildPulauProject('reklamasi').ok, true);
  store.devFinishAllTukang();
  assert.equal(store.buildPulauProject('mall').ok, true);
  assert.equal(store.buildPulauProject('tower_1').ok, true);
  store.devFinishAllTukang();
  assert.equal(store.getState().pulauTowerFloors.tower_1, 1);
  assert.equal(store.getState().pulauTowerUnlockedRooms.tower_1, 2, 'Pulau tower starts with 2 starter rooms');

  const towerProjBefore = computeMonthlyProjection(store.getState()).passivePropertyIncome;
  assert.equal(store.unlockPulauRoom('tower_1').ok, true);
  assert.equal(store.unlockPulauRoom('tower_1').ok, true);
  store.devFinishAllTukang();
  assert.equal(store.getState().pulauTowerUnlockedRooms.tower_1, 4);
  const towerProjAfter = computeMonthlyProjection(store.getState()).passivePropertyIncome;
  assert.ok(towerProjAfter > towerProjBefore, 'Unlocking Pulau tower rooms must increase monthly income projection');

  // Queue last 2 rooms on floor 1 (4 + 2 = 6), 3rd must reject
  assert.equal(store.unlockPulauRoom('tower_1').ok, true);
  assert.equal(store.unlockPulauRoom('tower_1').ok, true);
  assert.equal(store.unlockPulauRoom('tower_1').ok, false, 'Pulau room queue must enforce floors * 6 cap');
  store.devFinishAllTukang();
  assert.equal(store.getState().pulauTowerUnlockedRooms.tower_1, 6);
  assert.equal(store.unlockPulauRoom('tower_1').ok, false, 'Pulau room unlock must reject at 6/6 on floor 1');

  // Building floor 2 raises cap to 12 and grants 2 starter rooms on the new floor
  const towerProjBeforeFl2 = computeMonthlyProjection(store.getState()).passivePropertyIncome;
  assert.equal(store.buildPulauTowerFloor('tower_1').ok, true);
  store.devFinishAllTukang();
  assert.equal(store.getState().pulauTowerFloors.tower_1, 2);
  assert.equal(store.getState().pulauTowerUnlockedRooms.tower_1, 8);
  assert.ok(
    computeMonthlyProjection(store.getState()).passivePropertyIncome > towerProjBeforeFl2,
    'Building floor 2 increases Pulau tower monthly income'
  );
  assert.equal(store.unlockPulauRoom('tower_1').ok, true, 'Floor 2 allows unlocking additional rooms up to 12');
  store.devFinishAllTukang();
  assert.equal(store.getState().pulauTowerUnlockedRooms.tower_1, 9);
});

test('Scope Chest Missions, Multi-slot Save/Load & Offline Tukang real-time completion', () => {
  const mem = new Map();
  globalThis.localStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };

  const store = createGameStore({ seed: 808 });
  store.createNewKos('Kos SaveTest', 'Ibu Sari');
  store.devAddCash(20_000_000);
  store.openWarung();
  store.restockProduct('indomie', 1);
  store.acceptApplicant(store.getState().applicants[0].id, 'kos_utama', 'r_101');
  store.upgradeRoomFacility('kos_utama', 'r_101', 'ac');
  store.cleanRoom('kos_utama', 'r_101');
  store.replyChat(store.getState().chats[0].id, 0);
  store.devSkipTime(12);
  store.collectAllDrops();
  store.devSkipTime(6);
  store.collectAllDrops();

  // Claim all 6 daily missions -> unlock daily scope chest!
  const scaled = getScaledMissions(store.getState().level);
  for (const m of scaled.daily) {
    assert.equal(store.claimMission(m.id).ok, true, `Daily mission ${m.id} should be claimable`);
  }
  const chestRes = store.claimScopeChest('daily');
  assert.equal(chestRes.ok, true);
  assert.equal(store.claimScopeChest('daily').ok, false, 'Scope chest cannot be claimed twice');

  // Queue a 1-minute room unlock, save, simulate 2 real hours offline -> Tukang MUST finish offline!
  assert.equal(store.unlockRoom('kos_utama', 'r_104').ok, true);
  assert.equal(store.saveToSlot('slot-1').ok, true);
  assert.equal(store.listSaveSlots().find((sl) => sl.slotId === 'slot-1').kosName, 'Kos SaveTest');

  const exported = JSON.parse(store.exportSaveJson());
  exported.lastSavedAt = Date.now() - 2 * 60 * 60 * 1000;
  const store2 = createGameStore({ seed: 809 });
  const importRes = store2.importSaveJson(JSON.stringify(exported));
  assert.equal(importRes.ok, true);
  assert.equal(store2.getState().properties.kos_utama.rooms.find((r) => r.code === '104').unlocked, true);
  assert.ok(importRes.offlineReport && importRes.offlineReport.gameHoursSimulated > 0);

  // Legacy save with isVip: true (without isJuragan) must receive 2x Juragan offline rate
  const legacyVip = JSON.parse(store.exportSaveJson());
  delete legacyVip.isJuragan;
  legacyVip.isVip = true;
  legacyVip.lastSavedAt = Date.now() - 4 * 60 * 60 * 1000;
  const storeLegacy = createGameStore({ seed: 810 });
  const legacyRes = storeLegacy.importSaveJson(JSON.stringify(legacyVip));
  assert.equal(legacyRes.ok, true);
  assert.equal(storeLegacy.getState().isJuragan, true);
  assert.ok(
    legacyRes.offlineReport && legacyRes.offlineReport.gameHoursSimulated >= 400,
    'Legacy isVip save must use Juragan offline slowdown (2x faster)'
  );
});

test('Regressions: Bankruptcy bailout, LAND_LOTS non-overlap, multi-prop unlock, toasts & zero em-dash', async () => {
  // 1. Bankruptcy & devBailout
  const store = createGameStore({ seed: 901 });
  store.createNewKos('Kos Defisit', 'Papi');
  assert.equal(store.takePinjol('pinjol_sultan').ok, true);
  store.devAddCash(-(store.getState().cash + 5_000_000));
  store.devSkipTime(720);
  store.devSkipTime(720);
  assert.equal(store.getState().isBankrupt, true);
  assert.equal(store.getState().speed, 0);
  assert.equal(store.devBailout(25_000_000).ok, true);
  assert.equal(store.getState().isBankrupt, false);
  assert.equal(store.getState().speed, 1);

  // 2. Full 1:1 PapiKos World Geometry: LAND_LOTS + LAKE_COTTAGES (2x2) + WORLD_MAJOR_FOOTPRINTS non-overlap & exact coords
  const allBoxes = [];
  for (const lot of LAND_LOTS) {
    assert.ok(lot.gx0 < lot.gx1 && lot.gy0 < lot.gy1, `Invalid footprint on ${lot.id}`);
    assert.ok(lot.gx >= lot.gx0 && lot.gx <= lot.gx1 && lot.gy >= lot.gy0 && lot.gy <= lot.gy1, `Center out of bounds on ${lot.id}`);
    allBoxes.push({ id: lot.id, gx0: lot.gx0, gx1: lot.gx1, gy0: lot.gy0, gy1: lot.gy1 });
  }

  // Exact 2x2 LAKE_COTTAGES grid (10x13, gap 4 starting gx0=43.9, gy0=32.3)
  assert.deepEqual(
    LAKE_COTTAGES.map((c) => [c.gx0, c.gx1, c.gy0, c.gy1]),
    [
      [43.9, 53.9, 32.3, 45.3],
      [57.9, 67.9, 32.3, 45.3],
      [43.9, 53.9, 49.3, 62.3],
      [57.9, 67.9, 49.3, 62.3],
    ]
  );
  for (const cot of LAKE_COTTAGES) {
    allBoxes.push({ id: cot.id, gx0: cot.gx0, gx1: cot.gx1, gy0: cot.gy0, gy1: cot.gy1 });
  }

  // Exact major landmark placements matching Sn(19.4)
  assert.deepEqual(WORLD_MAJOR_FOOTPRINTS.kos_cabang, { gx0: 33.5, gx1: 51.5, gy0: 0.5, gy1: 5.0 });
  assert.deepEqual(WORLD_MAJOR_FOOTPRINTS.kos_ketiga, { gx0: -69.0, gx1: -51.0, gy0: -9.0, gy1: -4.5 });
  assert.deepEqual(WORLD_MAJOR_FOOTPRINTS.taman_warga, { gx0: 10.4, gx1: 32.2, gy0: -10.4, gy1: -4.5 });
  assert.deepEqual(WORLD_MAJOR_FOOTPRINTS.bangunan_tua, { gx0: 32.9, gx1: 38.4, gy0: -10.0, gy1: -4.5 });
  assert.deepEqual(WORLD_MAJOR_FOOTPRINTS.lapangan_olahraga, { gx0: 9.9, gx1: 21.9, gy0: -20.5, gy1: -15.1 });
  assert.deepEqual(WORLD_MAJOR_FOOTPRINTS.bioskop_foodcourt, { gx0: -24.8, gx1: -8.8, gy0: -0.4, gy1: 6.7 });
  assert.deepEqual(WORLD_MAJOR_FOOTPRINTS.ruang_bersama, { gx0: -7.6, gx1: -0.6, gy0: 0.0, gy1: 6.7 });
  assert.deepEqual(WORLD_MAJOR_FOOTPRINTS.jembatan_pulau, { gx0: 0.0, gx1: 9.0, gy0: 20.7, gy1: 52.0 });
  assert.deepEqual(WORLD_MAJOR_FOOTPRINTS.mall_pulau, { gx0: -44.0, gx1: -35.0, gy0: 45.3, gy1: 63.3 });

  for (const [id, box] of Object.entries(WORLD_MAJOR_FOOTPRINTS)) {
    assert.ok(box.gx0 < box.gx1 && box.gy0 < box.gy1, `Invalid footprint on ${id}`);
    allBoxes.push({ id, ...box });
  }

  // Every pair across all 44 buildings, landmarks, cottages & kavlings must be strictly non-overlapping!
  for (let i = 0; i < allBoxes.length; i += 1) {
    for (let j = i + 1; j < allBoxes.length; j += 1) {
      const a = allBoxes[i];
      const b = allBoxes[j];
      const overlaps = a.gx0 < b.gx1 && a.gx1 > b.gx0 && a.gy0 < b.gy1 && a.gy1 > b.gy0;
      assert.equal(overlaps, false, `World footprints ${a.id} and ${b.id} must not overlap`);
    }
  }

  // Verify Pulau Wisata Mall center & all 4 Towers sit cleanly inside island ellipse (cx=-40.5, cy=62.3, rx=56, ry=18)
  const { cx: icx, cy: icy, rx: irx, ry: iry, towers: iTowers, mall: iMall } = WORLD_GRID_SPEC.island;
  const mallCx = iMall.gx + iMall.w * 0.5;
  const mallCy = iMall.gy + iMall.d * 0.5;
  assert.ok(((mallCx - icx) / irx) ** 2 + ((mallCy - icy) / iry) ** 2 <= 1, 'Island Mall must sit inside island ellipse');
  for (const tw of iTowers) {
    assert.ok(((tw.gx - icx) / irx) ** 2 + ((tw.gy - icy) / iry) ** 2 <= 1, `Island ${tw.id} must sit inside island ellipse`);
  }

  // Verify 1:1 CAMERA_TARGETS alignment
  const camMap = Object.fromEntries(CAMERA_TARGETS.map((c) => [c.id, c]));
  assert.equal(camMap.blokB.gx, 42.5);
  assert.equal(camMap.blokB.gy, 2.75);
  assert.equal(camMap.perempatan.gx, -41.75);
  assert.equal(camMap.blokC.gx, -60.0);
  assert.equal(camMap.blokC.gy, -3.5);
  assert.equal(camMap.tepiDanau.gx, 28.65);
  assert.equal(camMap.pulauWisata.gx, -18.0);

  // Verify Blok C lot ordering (lot_12 furthest west -74.5 -> lot_15 nearest Gapura -56.5)
  const lotMap = Object.fromEntries(LAND_LOTS.map((l) => [l.id, l]));
  assert.equal(lotMap.lot_12.gx0, -74.5);
  assert.equal(lotMap.lot_15.gx0, -56.5);

  // Verify PixiJS v8 safety & 1:1 visual parity invariants in IsometricWorld.jsx & RoomModals.jsx
  const worldSrc = fs.readFileSync(path.join(projectRoot, 'src/world/IsometricWorld.jsx'), 'utf8');
  assert.ok(worldSrc.includes('aksenDanau: 0x1c6fb0'), 'IsometricWorld.jsx must use Ocean Blue aksenDanau: 0x1c6fb0');
  const roomModalsSrc = fs.readFileSync(path.join(projectRoot, 'src/components/RoomModals.jsx'), 'utf8');
  assert.ok(roomModalsSrc.includes('room-fac-split'), 'RoomModals.jsx must render 2-column room-fac-split layout');
  assert.ok(roomModalsSrc.includes('batchUpgradeFloor'), 'RoomModals.jsx must preserve batchUpgradeFloor QoL action');

  const arcMatches = [...worldSrc.matchAll(/\.arc\(/g)];
  assert.ok(arcMatches.length > 0, 'Expected PixiJS arc calls in IsometricWorld.jsx');
  for (const m of arcMatches) {
    const before = worldSrc.slice(Math.max(0, m.index - 40), m.index);
    assert.ok(before.includes('.beginPath()'), `Every .arc( must be preceded by .beginPath() near: ${before}`);
  }
  const moveToMatches = [...worldSrc.matchAll(/\.moveTo\(/g)];
  assert.ok(moveToMatches.length > 0, 'Expected PixiJS moveTo calls in IsometricWorld.jsx');
  for (const m of moveToMatches) {
    const before = worldSrc.slice(Math.max(0, m.index - 45), m.index);
    assert.ok(before.includes('.beginPath()'), `Every .moveTo( must be preceded by .beginPath() near: ${before}`);
  }
  assert.ok(
    worldSrc.includes('app.destroy({ removeView: true }, { children: true, context: true, style: true })'),
    'StrictMode app.destroy cleanup must remain intact'
  );

  // 3. Toast prune/dismiss & cameraNonce
  const sToast = createGameStore({ seed: 902 });
  sToast.setCameraTarget('overview');
  sToast.setCameraTarget('overview');
  assert.equal(sToast.getState().cameraNonce, 2);

  // 4. Audio & Local API
  assert.equal(RADIO_CHANNELS.length, 4);
  assert.equal(bgm.setChannel('koplo'), true);
  assert.equal(bgm.setChannel('classic'), true);
  assert.equal(SFX_NAMES.length, 16);
  const cfgRes = await localApiRequest('/api/config');
  assert.equal(cfgRes.data.qrisEnabled, false);
  const lb = buildLeaderboard({ kosName: 'Kos Sejahtera', ownerName: 'Papi Budi', level: 1, netWorth: 135_000_000, floors: 1, likes: 12 });
  assert.ok(lb.some((e) => e.isPlayer));

  // 5. Speed 10x scales Tukang timer, Penjaga Kos keeps Rp 2jt buffer, monthly condition decay & Month 13 +8% inflation
  const sExtra = createGameStore({ seed: 903 });
  sExtra.createNewKos('Kos Presisi', 'Papi');
  sExtra.devAddCash(20_000_000);
  sExtra.setSpeed(10);
  assert.equal(sExtra.unlockRoom('kos_utama', 'r_104').ok, true);
  // 1-minute (60s) unlock at 10x finishes in 6 real seconds (3 ticks of 2.0s)!
  sExtra.tick(2.0);
  sExtra.tick(2.0);
  sExtra.tick(2.0);
  assert.equal(sExtra.getState().properties.kos_utama.rooms.find((r) => r.code === '104').unlocked, true);

  // Penjaga Kos respects Rp 2jt cash buffer on auto-repair
  sExtra.hireStaff('keeper');
  sExtra.setKeeperThreshold(90);
  const r1 = sExtra.getState().properties.kos_utama.rooms[0];
  r1.condition = 50; // repair cost = 50 * 4500 = 225_000
  sExtra.devAddCash(-(sExtra.getState().cash - 2_100_000)); // cash = 2.1jt -> 2.1jt - 225rb < 2jt buffer!
  sExtra.devSkipTime(24);
  assert.ok(r1.condition < 90, 'Penjaga Kos must not dip below Rp 2jt cash buffer');
  sExtra.devAddCash(1_000_000); // cash > 3jt -> now auto-repairs!
  sExtra.devSkipTime(24);
  assert.equal(r1.condition, 100, 'Penjaga Kos auto-repairs when cash buffer Rp 2jt is safe');

  // Inflation +8% after 12 months (Month 13)
  const billsM1 = computeMonthlyBills({ ...createGameStore({ seed: 904 }).getState(), month: 1 });
  const billsM13 = computeMonthlyBills({ ...createGameStore({ seed: 904 }).getState(), month: 13 });
  assert.equal(billsM1, 705_000);
  assert.equal(billsM13, Math.round(705_000 * 1.08));

  // 6. ZERO em-dash (\u2014) across all source & test files
  const filesToScan = [
    'index.html',
    'public/manifest.webmanifest',
    'src/App.jsx',
    'src/main.jsx',
    'src/game/data.js',
    'src/game/wallet.js',
    'src/game/localApi.js',
    'src/game/store.js',
    'src/audio/bgm.js',
    'src/audio/sfx.js',
    'src/world/IsometricWorld.jsx',
    'src/components/VisualAtmosphere.jsx',
    'src/components/ModalFrame.jsx',
    'src/components/IntroFlow.jsx',
    'src/components/HudOverlay.jsx',
    'src/components/RoomModals.jsx',
    'src/components/BusinessModals.jsx',
    'src/components/FinanceModals.jsx',
    'src/components/LifestyleModals.jsx',
    'src/components/SystemModals.jsx',
    'src/styles/index.css',
    'tests/simulation.test.mjs',
  ];
  for (const rel of filesToScan) {
    const content = fs.readFileSync(path.join(projectRoot, rel), 'utf8');
    assert.equal(content.includes('\u2014'), false, `Found forbidden em-dash in ${rel}`);
  }
});

test('Shoreline plateau keeps lot_10 & lot_11 on dry land and save migration restores lot mult', () => {
  // 1. Verify shorelineGy(gx) - 0.65 >= lot.gy1 across full [lot.gx0, lot.gx1] (step 0.25 + endpoints)
  const lakeLots = LAND_LOTS.filter((l) => l.id === 'lot_10' || l.id === 'lot_11');
  assert.equal(lakeLots.length, 2, 'Expected lot_10 and lot_11 in LAND_LOTS');
  for (const lot of lakeLots) {
    const samples = [];
    for (let gx = lot.gx0; gx < lot.gx1; gx += 0.25) {
      samples.push(gx);
    }
    samples.push(lot.gx1);
    for (const gx of samples) {
      const sandEdgeGy = shorelineGy(gx) - 0.65;
      assert.ok(
        sandEdgeGy >= lot.gy1,
        `Shoreline dry sand (${sandEdgeGy.toFixed(3)}) must stay south of ${lot.id}.gy1 (${lot.gy1}) at gx=${gx.toFixed(2)}`
      );
    }
  }

  // Verify IsometricWorld.jsx imports & re-exports single-source-of-truth shorelineGy from data.js
  const worldSrc = fs.readFileSync(path.join(projectRoot, 'src/world/IsometricWorld.jsx'), 'utf8');
  assert.ok(worldSrc.includes('shorelineGy,'), 'IsometricWorld.jsx must import shorelineGy from data.js');
  assert.ok(worldSrc.includes('export { shorelineGy };'), 'IsometricWorld.jsx must re-export shorelineGy');

  // 2. Verify save migration refreshes lot.mult from LAND_LOTS authoritative catalog
  const storeA = createGameStore({ seed: 950 });
  storeA.createNewKos('Kos Migrasi', 'Papi');
  const rawSave = JSON.parse(storeA.exportSaveJson());
  rawSave.landLots = rawSave.landLots.map((l) => ({ ...l, mult: 0.5 }));
  const storeB = createGameStore({ seed: 951 });
  const res = storeB.importSaveJson(JSON.stringify(rawSave));
  assert.equal(res.ok, true);
  for (const baseLot of LAND_LOTS) {
    const migrated = storeB.getState().landLots.find((l) => l.id === baseLot.id);
    assert.equal(migrated.mult, baseLot.mult, `Migrated ${baseLot.id} must restore catalog mult ${baseLot.mult}`);
  }
});

test('PapiKos parity features: Penjaga Kos collect modes, bulk chat actions, NPC likes & reputation breakdown', () => {
  assert.equal(KEEPER_COLLECT_MODES.length, 3);
  assert.ok(CHANGELOG_ITEMS.length >= 4);
  assert.equal(KOS_JOGJA_TEASER.features.length, 4);

  const store = createGameStore({ seed: 990 });
  store.createNewKos('Kos Paritas', 'Mami Sari');
  store.devAddCash(30_000_000);

  // Place tenant in r_101 & hire Penjaga Kos
  const app = store.getState().applicants[0];
  assert.equal(store.acceptApplicant(app.id, 'kos_utama', 'r_101').ok, true);
  store.setRoomRent('kos_utama', 'r_101', 1_200_000);
  assert.equal(store.hireStaff('keeper').ok, true);

  // Manual mode: 6-hour drop stays in room.accrued (NOT auto-swept)
  assert.equal(store.setKeeperCollectMode('manual').ok, true);
  assert.equal(store.getState().keeperCollectMode, 'manual');
  store.devSkipTime(6);
  assert.equal(store.getState().properties.kos_utama.rooms[0].accrued, 10_000);

  // Daily mode: 6-hour drops accumulate during day and sweep at 06.00 next morning
  assert.equal(store.setKeeperCollectMode('daily').ok, true);
  store.devSkipTime(6); // 18:00 -> still uncollected
  assert.equal(store.getState().properties.kos_utama.rooms[0].accrued, 20_000);
  store.devSkipTime(12); // reaches 06:00 next morning -> daily sweep clears accrued!
  assert.equal(store.getState().properties.kos_utama.rooms[0].accrued, 0);

  // Auto mode: immediately sweeps every 6-hour drop
  assert.equal(store.setKeeperCollectMode('auto').ok, true);
  store.devSkipTime(6);
  assert.equal(store.getState().properties.kos_utama.rooms[0].accrued, 0);

  // Bulk chat actions (replyAllChats + chatAllTenants)
  const rAll = store.replyAllChats();
  assert.equal(rAll.ok, true);
  assert.ok(rAll.count >= 1);
  assert.equal(store.getState().chats.every((c) => c.replied), true);
  const cAll = store.chatAllTenants();
  assert.equal(cAll.ok, true);
  assert.ok(store.getState().chats.some((c) => !c.replied));

  // NPC likes toggle & reputation factors
  assert.equal(store.toggleLikeNpc('npc_1').liked, true);
  assert.ok(store.getState().likedNpcIds.includes('npc_1'));
  assert.equal(store.toggleLikeNpc('npc_1').liked, false);
  assert.equal(store.getState().likedNpcIds.includes('npc_1'), false);

  const repFactors = computeReputationFactors(store.getState());
  assert.ok(Array.isArray(repFactors.factors) && repFactors.factors.length >= 3);
  assert.equal(typeof repFactors.target, 'number');

  // Monthly closing report modal state (TUTUP BUKU · 06.00) & dismiss
  store.devSkipTime(24 * 30);
  const mRep = store.getState().lastMonthlyReport;
  assert.ok(mRep && mRep.month === 1, 'Monthly closing must populate lastMonthlyReport for Month 1');
  assert.equal(typeof mRep.cashStart, 'number');
  assert.equal(typeof mRep.cashEnd, 'number');
  store.dismissMonthlyReport();
  assert.equal(store.getState().lastMonthlyReport, null);
});

test('1:1 UI, Dock-Sheet, Comic, Receipt & Custom Feature Preservation Invariants', () => {
  // 1. Exact 2 + 3 + 2 Intro Comic structure & speech bubbles
  assert.equal(INTRO_COMIC_PAGES.length, 3);
  assert.deepEqual(
    INTRO_COMIC_PAGES.map((p) => p.panels.length),
    [2, 3, 2]
  );
  assert.equal(Boolean(INTRO_COMIC_PAGES[1].panels[0].speechBubble), true);
  assert.equal(Boolean(INTRO_COMIC_PAGES[1].panels[1].speechBubble), true);

  // 2. Dock-Sheet (.dock-sheet without backdrop) + Segmented Tabs + Receipt + ChibiAvatar + Custom Features
  const modalFrameSrc = fs.readFileSync(path.join(projectRoot, 'src/components/ModalFrame.jsx'), 'utf8');
  assert.ok(modalFrameSrc.includes('dock-sheet'), 'ModalFrame must support variant="dock" (.dock-sheet)');

  const hudSrc = fs.readFileSync(path.join(projectRoot, 'src/components/HudOverlay.jsx'), 'utf8');
  assert.ok(hudSrc.includes('sub-pill bonus'), 'HUD must always render Bonus 2x promo badge');
  assert.ok(hudSrc.includes('hud-star-half'), 'HUD must support half-star reputation display');
  assert.ok(hudSrc.includes('Judol'), 'HUD must preserve user custom Judol right-FAB');
  assert.ok(hudSrc.includes('10x'), 'HUD must preserve user custom 10x speed control');
  assert.ok(hudSrc.includes('✨ HD'), 'HUD must preserve user custom Visual HD toggle');
  assert.ok(hudSrc.includes('🛠️ Dev'), 'HUD must preserve user custom Dev Sandbox button');

  const roomModalsSrc = fs.readFileSync(path.join(projectRoot, 'src/components/RoomModals.jsx'), 'utf8');
  assert.ok(roomModalsSrc.includes('export function ChibiAvatar'), 'RoomModals must export ChibiAvatar SVG component');
  assert.ok(roomModalsSrc.includes('viewBox="0 0 24 24"'), 'RoomModals must render 1:1 24x24 facility SVGs');
  assert.ok(roomModalsSrc.includes('variant="dock"'), 'RoomModals must render Kos/Applicants/LockedFloor as dock sheets');
  assert.ok(roomModalsSrc.includes('batchUpgradeFloor'), 'RoomModals must preserve batchUpgradeFloor');
  assert.ok(roomModalsSrc.includes('setRoomRent'), 'RoomModals must preserve manual rent sandbox');

  const bizModalsSrc = fs.readFileSync(path.join(projectRoot, 'src/components/BusinessModals.jsx'), 'utf8');
  assert.ok(bizModalsSrc.includes('variant="dock"'), 'BusinessModals must render dock sheets');

  const finModalsSrc = fs.readFileSync(path.join(projectRoot, 'src/components/FinanceModals.jsx'), 'utf8');
  assert.ok(finModalsSrc.includes('variant="dock"'), 'FinanceModals must render dock sheets');
  assert.ok(finModalsSrc.includes('playSlot') && finModalsSrc.includes('playTogel') && finModalsSrc.includes('playRolet'), 'FinanceModals must preserve Judol games');

  const sysModalsSrc = fs.readFileSync(path.join(projectRoot, 'src/components/SystemModals.jsx'), 'utf8');
  assert.ok(sysModalsSrc.includes('className="receipt"'), 'MonthlyReportModal must render lined thermal receipt');
  assert.ok(sysModalsSrc.includes('Ambil hadiah'), 'LevelUpModal must render Ambil hadiah CTA');

  const worldSrc = fs.readFileSync(path.join(projectRoot, 'src/world/IsometricWorld.jsx'), 'utf8');
  assert.ok(worldSrc.includes('isHiasOpen'), 'IsometricWorld must frame building above HiasKosSheet when isHiasOpen');
  assert.equal(worldSrc.includes('else if (f > 1 || isSelected'), false, 'Floor 1 empty rooms must always display KOSONG badge');
});

test('Auto-resume on browser reopen, offline progress across close/wake-up & reset clears autosave', () => {
  const mem = new Map();
  globalThis.localStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };

  // 1. Starting a new kos with autoPersist immediately saves to autosave
  const storeA = createGameStore({ seed: 1001, autoHydrate: true, autoPersist: true });
  assert.equal(storeA.getState().phase, 'intro');
  storeA.createNewKos('Kos AutoResume', 'Papi Eksa');
  storeA.devAddCash(30_000_000);
  storeA.openWarung();
  storeA.restockProduct('indomie', 5);
  assert.equal(storeA.acceptApplicant(storeA.getState().applicants[0].id, 'kos_utama', 'r_101').ok, true);
  assert.equal(storeA.unlockRoom('kos_utama', 'r_104').ok, true);
  assert.equal(storeA.saveToSlot('slot-1').ok, true);
  assert.equal(storeA.flushAutosave().ok, true);

  const autoKey = 'papikos_sim_save_v4_autosave';
  assert.ok(mem.has(autoKey), 'Autosave key must exist immediately in localStorage');

  // 2. Simulate closing browser for 2 real hours and reopening fresh store with autoHydrate
  const savedBeforeClose = JSON.parse(mem.get(autoKey));
  const cashBeforeClose = savedBeforeClose.cash;
  savedBeforeClose.lastSavedAt = Date.now() - 2 * 60 * 60 * 1000;
  mem.set(autoKey, JSON.stringify(savedBeforeClose));

  const storeReopen = createGameStore({ seed: 1002, autoHydrate: true, autoPersist: true });
  const reopened = storeReopen.getState();
  assert.equal(reopened.phase, 'playing', 'Reopening browser must auto-resume directly into playing phase');
  assert.equal(reopened.kosName, 'Kos AutoResume');
  assert.equal(reopened.ownerName, 'Papi Eksa');
  assert.equal(
    reopened.properties.kos_utama.rooms.find((r) => r.code === '104').unlocked,
    true,
    'Queued Tukang project must complete while browser was closed'
  );
  assert.ok(reopened.lastOfflineReport, 'Offline report modal must be populated after 2h close');
  assert.ok(reopened.lastOfflineReport.gameHoursSimulated >= 100, '2h close should simulate ~120 game hours');
  assert.ok(reopened.lastOfflineReport.rentDelta > 0, 'Offline rent earnings must be tracked accurately');
  assert.ok(reopened.lastOfflineReport.businessDelta > 0, 'Offline warung/business earnings must be tracked accurately');
  assert.ok(
    reopened.lastOfflineReport.notes.some((n) => n.includes('proyek tukang selesai')),
    'Offline report must mention completed Tukang projects'
  );
  assert.ok(reopened.cash > cashBeforeClose, 'Cash must grow from offline rent & warung earnings');

  // Reopening immediately again must NOT double-grant offline earnings
  const cashAfterFirstReopen = reopened.cash;
  const storeImmediateReload = createGameStore({ seed: 1003, autoHydrate: true, autoPersist: true });
  assert.equal(storeImmediateReload.getState().phase, 'playing');
  assert.equal(storeImmediateReload.getState().lastOfflineReport, null);
  assert.equal(storeImmediateReload.getState().cash, cashAfterFirstReopen);

  // 3. Background sleep wake-up via syncOfflineCatchup (short 30s vs 1h vs paused)
  assert.equal(storeImmediateReload.unlockRoom('kos_utama', 'r_105').ok, true);
  assert.equal(storeImmediateReload.flushAutosave().ok, true);
  const baseNow = storeImmediateReload.getState().lastSavedAt;

  // 30s away: advances Tukang by 30s silently without offline modal spam
  const shortRep = storeImmediateReload.syncOfflineCatchup(baseNow + 30_000);
  assert.equal(shortRep, null);
  assert.ok(
    storeImmediateReload.getState().tukangQueue[0].remainingSec <= 31,
    '30s background gap must advance real-time Tukang timer'
  );

  // Paused (speed = 0): syncOfflineCatchup must NOT fast-forward time
  storeImmediateReload.setSpeed(0);
  const hoursBeforePause = storeImmediateReload.getState().totalGameHours;
  const pausedRep = storeImmediateReload.syncOfflineCatchup(Date.now() + 60 * 60 * 1000);
  assert.equal(pausedRep, null);
  assert.equal(storeImmediateReload.getState().totalGameHours, hoursBeforePause);

  // Resume speed = 1 & wake up 1 real hour later -> Tukang completes + offline report appears
  storeImmediateReload.setSpeed(1);
  const wakeBase = storeImmediateReload.getState().lastSavedAt;
  const cashBeforeSleep = storeImmediateReload.getState().cash;
  const wakeRep = storeImmediateReload.syncOfflineCatchup(wakeBase + 60 * 60 * 1000);
  assert.ok(wakeRep && wakeRep.gameHoursSimulated >= 50, '1h background sleep must grant offline progress');
  assert.equal(
    storeImmediateReload.getState().properties.kos_utama.rooms.find((r) => r.code === '105').unlocked,
    true,
    'Tukang task must finish during background sleep'
  );
  assert.ok(storeImmediateReload.getState().cash > cashBeforeSleep);

  // 4. Explicit resetGame clears autosave while keeping manual slot-1 intact
  storeImmediateReload.resetGame();
  assert.equal(mem.has(autoKey), false, 'resetGame must remove autosave so player starts fresh');
  assert.ok(mem.has('papikos_sim_save_v4_slot-1'), 'Manual save slots must survive resetGame');
  const storeFresh = createGameStore({ seed: 1004, autoHydrate: true, autoPersist: true });
  assert.equal(storeFresh.getState().phase, 'intro');
});
