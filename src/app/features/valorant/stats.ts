export interface ValorantStats {
  readonly rank: string;
  readonly season: string;
  readonly games: number;
  readonly wins: number;
  readonly kd: number | null;
  readonly sample: number;
  readonly asOf: string;
}

export function isStats(value: unknown): value is ValorantStats {
  if (value === null || typeof value !== 'object') return false;
  const v: Partial<ValorantStats> = value;
  return (
    typeof v.rank === 'string' &&
    /^(?:(?:Iron|Bronze|Silver|Gold|Platinum|Diamond|Ascendant|Immortal) [1-3]|Radiant|Unranked)$/i.test(
      v.rank,
    ) &&
    typeof v.season === 'string' &&
    /^[ev]\d{1,2}a[1-6]$/i.test(v.season) &&
    typeof v.games === 'number' &&
    Number.isSafeInteger(v.games) &&
    v.games > 0 &&
    typeof v.wins === 'number' &&
    Number.isSafeInteger(v.wins) &&
    v.wins >= 0 &&
    v.wins <= v.games &&
    (v.kd === null || (typeof v.kd === 'number' && Number.isFinite(v.kd) && v.kd >= 0)) &&
    typeof v.sample === 'number' &&
    Number.isSafeInteger(v.sample) &&
    v.sample > 0 &&
    v.sample <= v.games &&
    typeof v.asOf === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(v.asOf) &&
    Number.isFinite(Date.parse(v.asOf)) &&
    new Date(v.asOf).toISOString().startsWith(v.asOf)
  );
}
