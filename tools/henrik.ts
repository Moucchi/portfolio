import { isStats, type ValorantStats } from '../src/app/features/valorant/stats.ts';

type JsonObject = Record<string, unknown>;
type Request = (url: string, init: RequestInit) => Promise<Response>;

function record(value: unknown): JsonObject {
  if (!value || typeof value !== 'object' || Array.isArray(value))
    throw new Error('Invalid API object');
  return value as JsonObject;
}
function records(value: unknown): JsonObject[] {
  if (!Array.isArray(value)) throw new Error('Invalid API list');
  return value.map(record);
}
function count(value: unknown): number {
  if (typeof value !== 'number' || !Number.isSafeInteger(value) || value < 0)
    throw new Error('Invalid counter');
  return value;
}

export async function fetchStats(key: string, request: Request = fetch): Promise<ValorantStats> {
  if (!key.trim()) throw new Error('HENRIK_API_KEY is missing');
  async function get(path: string): Promise<unknown> {
    const response = await request('https://api.henrikdev.xyz/valorant/' + path, {
      headers: { Authorization: key.trim() },
      signal: AbortSignal.timeout(12000),
      redirect: 'error',
    });
    if (!response.ok) throw new Error('HenrikDev HTTP ' + response.status);
    const body = record(await response.json());
    if (body['status'] !== 200) throw new Error('Unexpected HenrikDev response');
    return body['data'];
  }

  const player = 'Jena/Kanto';
  const account = record(await get('v1/account/' + player));
  const region = String(account['region']).toLowerCase();
  const puuid = account['puuid'];
  if (
    !['eu', 'na', 'ap', 'kr', 'latam', 'br'].includes(region) ||
    typeof puuid !== 'string' ||
    !puuid
  ) {
    throw new Error('Unknown shard or account');
  }
  const identity = region + '/pc/' + player;
  const [ranking, history] = await Promise.all([
    get('v3/mmr/' + identity),
    get('v4/matches/' + identity + '?mode=competitive&size=10'),
  ]);
  const mmr = record(ranking);
  if (record(mmr['account'])['puuid'] !== puuid) throw new Error('Account mismatch');
  const rank = record(record(mmr['current'])['tier'])['name'];
  const matches = records(history).filter((match) => {
    const meta = record(match['metadata']);
    return meta['is_completed'] !== false && record(meta['queue'])['id'] === 'competitive';
  });
  const season = record(record(record(matches[0])['metadata'])['season']);
  const seasonId = season['id'];
  if (typeof seasonId !== 'string' || !seasonId) throw new Error('Missing season');
  const act = record(
    records(mmr['seasonal']).find((item) => record(item['season'])['id'] === seasonId),
  );
  const seen = new Set<string>();
  let kills = 0;
  let deaths = 0;
  for (const match of matches) {
    const meta = record(match['metadata']);
    const id = meta['match_id'];
    if (record(meta['season'])['id'] !== seasonId || typeof id !== 'string' || seen.has(id))
      continue;
    const self = records(match['players']).find((p) => p['puuid'] === puuid);
    if (!self) continue;
    const stats = record(self['stats']);
    kills += count(stats['kills']);
    deaths += count(stats['deaths']);
    seen.add(id);
  }
  const result = {
    rank,
    season: season['short'],
    games: count(act['games']),
    wins: count(act['wins']),
    sample: seen.size,
    kd: deaths === 0 ? null : Math.round((kills / deaths) * 100) / 100,
    asOf: new Date().toISOString().slice(0, 10),
  };
  if (!isStats(result)) throw new Error('Incomplete stats');
  return result;
}
