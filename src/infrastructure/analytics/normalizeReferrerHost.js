const stripWww = (hostname) => hostname.toLowerCase().replace(/^www\./, '');

const normalizeHost = (value) => {
  if (typeof value !== 'string') return '';
  return stripWww(value.trim().split(':')[0]);
};

// Hanya menyimpan hostname referrer (tanpa path/query) dan membuang self-referrer.
const normalizeReferrerHost = (rawReferrer, selfHost) => {
  if (typeof rawReferrer !== 'string' || !rawReferrer.trim()) return null;
  let parsed;
  try {
    parsed = new URL(rawReferrer.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;

  const host = stripWww(parsed.hostname);
  if (!host) return null;

  const currentHost = normalizeHost(selfHost);
  if (currentHost && host === currentHost) return null;

  return host;
};

module.exports = normalizeReferrerHost;
