/**
 * Local Offline API & Leaderboard PapiKos
 * Menyediakan data peringkat bergaya PapiKos, config lokal tanpa paywall QRIS, dan sinkronisasi save.
 */

export const APP_VERSION = '3.0.0-papikos';

const NPC_LEADERBOARD = [
  { id: 'npc_1', kosName: 'Kost Texas', ownerName: 'Papi Hendro', juragan: true, level: 54, floors: 16, netWorth: 12_800_000_000, likes: 482, rating: 4.96 },
  { id: 'npc_2', kosName: 'Kos ongan', ownerName: 'Bang Ongan', juragan: true, level: 47, floors: 14, netWorth: 7_450_000_000, likes: 391, rating: 4.91 },
  { id: 'npc_3', kosName: 'Codet', ownerName: 'Mas Codet', juragan: true, level: 41, floors: 12, netWorth: 4_120_000_000, likes: 318, rating: 4.86 },
  { id: 'npc_4', kosName: 'Bebels', ownerName: 'Kak Bebel', juragan: true, level: 35, floors: 10, netWorth: 1_950_000_000, likes: 274, rating: 4.82 },
  { id: 'npc_5', kosName: 'Kos Peachy', ownerName: 'Mba Peachy', juragan: true, level: 29, floors: 8, netWorth: 890_000_000, likes: 240, rating: 4.79 },
  { id: 'npc_6', kosName: 'Griya Sejahtera', ownerName: 'Pak Bambang', juragan: false, level: 22, floors: 6, netWorth: 420_000_000, likes: 165, rating: 4.68 },
  { id: 'npc_7', kosName: 'Kos Melati Kampus', ownerName: 'Ibu Ratna', juragan: false, level: 16, floors: 5, netWorth: 245_000_000, likes: 128, rating: 4.62 },
  { id: 'npc_8', kosName: 'Wisma Ceria', ownerName: 'Teh Nining', juragan: false, level: 11, floors: 3, netWorth: 168_000_000, likes: 92, rating: 4.54 },
  { id: 'npc_9', kosName: 'Kos Harmoni', ownerName: 'Mas Pras', juragan: false, level: 7, floors: 2, netWorth: 145_000_000, likes: 64, rating: 4.45 },
  { id: 'npc_10', kosName: 'Pondok Rantau', ownerName: 'Bude Lastri', juragan: false, level: 4, floors: 1, netWorth: 128_000_000, likes: 41, rating: 4.32 },
  { id: 'npc_11', kosName: 'Kos Pemula Jaya', ownerName: 'Mas Toni', juragan: false, level: 2, floors: 1, netWorth: 112_000_000, likes: 19, rating: 4.18 },
];

export function buildLeaderboard(playerSummary = null, sortBy = 'netWorth') {
  const entries = NPC_LEADERBOARD.map((item) => ({ ...item, isPlayer: false }));

  if (playerSummary) {
    entries.push({
      id: 'player_self',
      kosName: playerSummary.kosName || 'Kos Sejahtera',
      ownerName: playerSummary.ownerName || 'Papi Budi',
      juragan: Boolean(playerSummary.isJuragan),
      level: Math.max(1, Number(playerSummary.level) || 1),
      floors: Math.max(1, Number(playerSummary.floors) || 1),
      netWorth: Math.max(0, Math.round(Number(playerSummary.netWorth) || 0)),
      likes: Math.max(0, Number(playerSummary.likes) || 0),
      rating: Number((playerSummary.rating || 4.0).toFixed(2)),
      isPlayer: true,
    });
  }

  entries.sort((a, b) => {
    if (sortBy === 'level' && b.level !== a.level) return b.level - a.level;
    if (sortBy === 'likes' && b.likes !== a.likes) return b.likes - a.likes;
    if (b.netWorth !== a.netWorth) return b.netWorth - a.netWorth;
    if (b.level !== a.level) return b.level - a.level;
    return b.likes - a.likes;
  });

  return entries.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}

export async function localApiRequest(endpoint, options = {}) {
  const path = String(endpoint || '').split('?')[0];
  const body = options.body || null;

  switch (path) {
    case '/api/config':
      return {
        ok: true,
        status: 200,
        data: {
          mode: 'offline-local',
          edition: 'Papi Kos Simulator HD',
          paymentsEnabled: false,
          qrisEnabled: false,
          maxLevel: 60,
          visualHdDefault: true,
        },
      };

    case '/api/version':
      return {
        ok: true,
        status: 200,
        data: {
          version: APP_VERSION,
          buildDate: '2026-11-24',
          notes: 'Papi Kos Simulator 1:1 dengan Visual HD, Mandor Kos, Sinergi Lantai, dan Bebas Paywall QRIS.',
        },
      };

    case '/api/auth/session':
      return {
        ok: true,
        status: 200,
        data: {
          authenticated: true,
          mode: 'local-guest',
          userId: 'juragan-lokal-01',
          displayName: body?.ownerName || 'Papi Budi',
        },
      };

    case '/api/game/sync':
      return {
        ok: true,
        status: 200,
        data: {
          synced: true,
          syncedAt: new Date().toISOString(),
          slotId: body?.slotId || 'slot-1',
          sizeBytes: body?.payload ? String(body.payload).length : 0,
        },
      };

    case '/api/leaderboard':
      return {
        ok: true,
        status: 200,
        data: {
          updatedAt: new Date().toISOString(),
          entries: buildLeaderboard(body?.playerSummary || null, body?.sortBy || 'netWorth'),
        },
      };

    default:
      return {
        ok: false,
        status: 404,
        data: { error: `Endpoint lokal tidak dikenali: ${path}` },
      };
  }
}
