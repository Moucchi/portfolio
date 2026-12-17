export interface Choices {
  readonly analytics: boolean;
  readonly clarity: boolean;
}

export const consentKey = 'moucchi.consent.v1';
export const duration = 180 * 24 * 60 * 60 * 1000;
export const refused: Choices = { analytics: false, clarity: false };

export function readChoice(storage: Storage, now = Date.now()) {
  try {
    const record: unknown = JSON.parse(storage.getItem(consentKey) ?? 'null');
    if (
      record !== null &&
      typeof record === 'object' &&
      'analytics' in record &&
      typeof record.analytics === 'boolean' &&
      'clarity' in record &&
      typeof record.clarity === 'boolean' &&
      'expires' in record &&
      typeof record.expires === 'number' &&
      Number.isFinite(record.expires) &&
      record.expires > now &&
      record.expires <= now + duration
    ) {
      return { analytics: record.analytics, clarity: record.clarity, expires: record.expires };
    }
  } catch {
    return null;
  }
  return null;
}

export function remember(choice: Choices) {
  try {
    const record = { ...choice, expires: Date.now() + duration };
    localStorage.setItem(consentKey, JSON.stringify(record));
    return record;
  } catch {
    try {
      localStorage.removeItem(consentKey);
    } catch {
      return null;
    }
    return null;
  }
}
