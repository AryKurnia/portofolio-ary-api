const GeoIpResolver = require('../../analytics/GeoIpResolver');

const COUNTRY_CODE_RE = /^[A-Z]{2}$/;
const IGNORED_CODES = new Set(['XX', 'T1']);
const HEADER_KEYS = ['cf-ipcountry', 'x-country-code', 'x-vercel-ip-country'];
const PRIVATE_IP_RE =
  /^(::1|::ffff:127\.|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|fe80:|fc|fd)/i;

const regionNames = new Intl.DisplayNames(['en'], { type: 'region' });

const resolveCountryName = (code) => {
  if (!code) return 'Unknown';
  try {
    return regionNames.of(code) || code;
  } catch {
    return code;
  }
};

const normalizeCode = (value) => {
  if (typeof value !== 'string') return null;
  const upper = value.trim().toUpperCase();
  if (!COUNTRY_CODE_RE.test(upper) || IGNORED_CODES.has(upper)) return null;
  return upper;
};

const readHeader = (headers, key) => {
  if (!headers) return null;
  if (headers[key] !== undefined) return headers[key];
  const found = Object.keys(headers).find((name) => name.toLowerCase() === key);
  return found ? headers[found] : null;
};

const createOptionalLookup = () => {
  try {
    const geoip = require('geoip-country');
    return (ip) => geoip.lookup(ip)?.country ?? null;
  } catch {
    return null;
  }
};

class HybridGeoIpResolver extends GeoIpResolver {
  constructor({ lookupIp } = {}) {
    super();
    this._lookupIp = lookupIp !== undefined ? lookupIp : createOptionalLookup();
  }

  resolve({ headers = {}, ip = '' } = {}) {
    for (const key of HEADER_KEYS) {
      const code = normalizeCode(readHeader(headers, key));
      if (code) return code;
    }

    if (!this._lookupIp || typeof ip !== 'string') return null;
    const trimmed = ip.trim();
    if (!trimmed || PRIVATE_IP_RE.test(trimmed)) return null;
    return normalizeCode(this._lookupIp(trimmed));
  }
}

module.exports = HybridGeoIpResolver;
module.exports.resolveCountryName = resolveCountryName;
