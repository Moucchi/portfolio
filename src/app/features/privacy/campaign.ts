const fields = {
  utm_source: 'campaign_source',
  utm_medium: 'campaign_medium',
  utm_campaign: 'campaign_name',
  utm_id: 'campaign_id',
  utm_content: 'campaign_content',
  utm_term: 'campaign_term',
} as const;

export function landingCampaign(win: Window) {
  const entry = win.performance?.getEntriesByType?.('navigation')[0];
  const query = entry ? new URL(entry.name).searchParams : new URLSearchParams(win.location.search);
  const campaign: Record<string, string> = {};
  for (const [key, field] of Object.entries(fields)) {
    const values = query.getAll(key);
    if (values.length !== 1) continue;
    const value = values[0]?.trim();
    if (!value) continue;
    if (!/^[\p{L}\p{N}][\p{L}\p{N}_. -]{0,99}$/u.test(value)) continue;
    campaign[field] = key === 'utm_source' || key === 'utm_medium' ? value.toLowerCase() : value;
  }
  return campaign;
}
