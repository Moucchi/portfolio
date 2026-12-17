import { writeFile } from 'node:fs/promises';
import { fetchStats } from './henrik.ts';

const key = process.env['HENRIK_API_KEY'];
if (!key?.trim()) {
  console.warn('::warning::HENRIK_API_KEY missing. Keeping the dated snapshot.');
  process.exitCode = 1;
} else {
  try {
    const stats = await fetchStats(key);
    await writeFile(
      new URL('../public/valorant.json', import.meta.url),
      JSON.stringify(stats, null, 2) + '\n',
    );
    console.log('Valorant updated for ' + stats.asOf);
  } catch (error) {
    const message =
      error instanceof Error && /^HenrikDev HTTP [0-9]{3}$/.test(error.message)
        ? error.message
        : 'Valorant data unavailable or invalid';
    console.error('::error::' + message + '. No snapshot published.');
    process.exitCode = 1;
  }
}
