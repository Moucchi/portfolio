import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fetchStats } from './henrik.ts';

const act = { id: 'new', short: 'v26a6' };
const other = { id: 'old', short: 'v26a5' };
function match(id: string, kills: number, deaths: number, season = act) {
  return {
    metadata: { match_id: id, season, queue: { id: 'competitive' }, is_completed: true },
    players: [
      { puuid: 'other', stats: { kills: 55, deaths: 1 } },
      { puuid: 'self', stats: { kills, deaths } },
    ],
  };
}
function service(matches: unknown[], wins = 5) {
  return async (url: string, init: RequestInit) => {
    assert.deepEqual(init.headers, { Authorization: 'test' });
    assert.equal(init.redirect, 'error');
    const path = new URL(url).pathname;
    const paths: Record<string, unknown> = {
      '/valorant/v1/account/Jena/Kanto': { puuid: 'self', region: 'AP' },
      '/valorant/v3/mmr/ap/pc/Jena/Kanto': {
        account: { puuid: 'self' },
        current: { tier: { name: 'Gold 3' } },
        seasonal: [
          { season: other, games: 200, wins: 150 },
          { season: act, games: 8, wins },
        ],
      },
      '/valorant/v4/matches/ap/pc/Jena/Kanto': matches,
    };
    assert.ok(Object.hasOwn(paths, path));
    return Response.json({ status: 200, data: paths[path] });
  };
}
test('detects the region and isolates the player, queue, act and unique matches', async () => {
  const first = match('first', 15, 6);
  const stats = await fetchStats(
    'test',
    service([first, first, match('second', 3, 3), match('old', 2, 50, other)]),
  );
  assert.deepEqual(stats, {
    rank: 'Gold 3',
    season: 'v26a6',
    games: 8,
    wins: 5,
    kd: 2,
    sample: 2,
    asOf: new Date().toISOString().slice(0, 10),
  });
});
test('does not invent a K/D when there are no deaths', async () => {
  assert.equal((await fetchStats('test', service([match('a', 8, 0)]))).kd, null);
});
test('rejects impossible totals, missing matches and malformed counters', async () => {
  await assert.rejects(fetchStats('test', service([match('a', 2, 1)], 9)));
  await assert.rejects(fetchStats('test', service([])));
  await assert.rejects(fetchStats('test', service([match('a', -1, 1)])));
});
test('does not publish API errors or transmit a key on a redirect', async () => {
  await assert.rejects(
    fetchStats(' ', async () => {
      throw new Error('unexpected request');
    }),
    /missing/,
  );
  await assert.rejects(
    fetchStats('test', async () => new Response('sensitive response', { status: 429 })),
    /^Error: HenrikDev HTTP 429$/,
  );
});
