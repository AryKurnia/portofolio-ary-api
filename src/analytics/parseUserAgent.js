const TABLET_RE = /(ipad|tablet|playbook|silk|(android(?!.*mobile)))/i;
const MOBILE_RE = /(mobi|iphone|ipod|android.*mobile|windows phone|blackberry|opera mini)/i;

const detectDevice = (ua) => {
  if (TABLET_RE.test(ua)) return 'tablet';
  if (MOBILE_RE.test(ua)) return 'mobile';
  return 'desktop';
};

const detectBrowser = (ua) => {
  if (/edg(e|a|ios)?\//i.test(ua)) return 'Edge';
  if (/(opr|opera)\//i.test(ua)) return 'Opera';
  if (/firefox|fxios/i.test(ua)) return 'Firefox';
  if (/(chrome|crios)\//i.test(ua)) return 'Chrome';
  if (/safari\//i.test(ua)) return 'Safari';
  return 'Other';
};

const parseUserAgent = (userAgent) => {
  const ua = typeof userAgent === 'string' ? userAgent : '';
  return { device: detectDevice(ua), browser: detectBrowser(ua) };
};

module.exports = parseUserAgent;
