const HmacVisitorHasher = require('./HmacVisitorHasher');
const HybridGeoIpResolver = require('./HybridGeoIpResolver');
const MemoryEventRateLimiter = require('./MemoryEventRateLimiter');
const resolveCountryName = require('../../analytics/resolveCountryName');
const parseUserAgent = require('../../analytics/parseUserAgent');
const normalizeReferrerHost = require('../../analytics/normalizeReferrerHost');

describe('HmacVisitorHasher', () => {
  it('menghasilkan hash 32 hex deterministik per hari dan berubah saat tanggal berganti', () => {
    const hasher = new HmacVisitorHasher('salt-tes');
    const day1a = hasher.hash({ ip: '1.2.3.4', userAgent: 'Chrome', date: '2026-12-26' });
    const day1b = hasher.hash({ ip: '1.2.3.4', userAgent: 'Chrome', date: '2026-12-26' });
    const day2 = hasher.hash({ ip: '1.2.3.4', userAgent: 'Chrome', date: '2026-12-27' });

    expect(day1a).toMatch(/^[a-f0-9]{32}$/);
    expect(day1a).toBe(day1b);
    expect(day1a).not.toBe(day2);
  });
});

describe('HybridGeoIpResolver', () => {
  it('memprioritaskan header Cloudflare / proxy dan mengabaikan XX serta T1', () => {
    const lookupIp = jest.fn(() => 'US');
    const resolver = new HybridGeoIpResolver({ lookupIp });

    expect(resolver.resolve({ headers: { 'cf-ipcountry': 'id' }, ip: '1.1.1.1' })).toBe('ID');
    expect(lookupIp).not.toHaveBeenCalled();

    expect(resolver.resolve({ headers: { 'cf-ipcountry': 'XX', 'x-country-code': 'sg' } })).toBe(
      'SG'
    );

    expect(resolver.resolve({ headers: { 'cf-ipcountry': 'T1' }, ip: '8.8.8.8' })).toBe('US');
    expect(lookupIp).toHaveBeenCalledWith('8.8.8.8');
  });

  it('mengabaikan IP privat/loopback saat fallback lokal', () => {
    const lookupIp = jest.fn(() => 'ID');
    const resolver = new HybridGeoIpResolver({ lookupIp });

    expect(resolver.resolve({ headers: {}, ip: '127.0.0.1' })).toBeNull();
    expect(resolver.resolve({ headers: {}, ip: '192.168.1.5' })).toBeNull();
    expect(lookupIp).not.toHaveBeenCalled();
  });

  it('resolveCountryName menerjemahkan kode ISO ke nama negara Inggris', () => {
    expect(resolveCountryName('ID')).toBe('Indonesia');
    expect(resolveCountryName('SG')).toBe('Singapore');
    expect(resolveCountryName(null)).toBe('Unknown');
  });
});

describe('MemoryEventRateLimiter', () => {
  it('membatasi jumlah request dalam jendela waktu dan mereset setelah kedaluwarsa', () => {
    let current = 1_000;
    const limiter = new MemoryEventRateLimiter({
      maxRequests: 2,
      windowMs: 10_000,
      now: () => new Date(current),
    });

    expect(limiter.consume('visitor-1')).toBe(true);
    expect(limiter.consume('visitor-1')).toBe(true);
    expect(limiter.consume('visitor-1')).toBe(false);
    expect(limiter.consume('visitor-2')).toBe(true);

    current += 10_001;
    expect(limiter.consume('visitor-1')).toBe(true);
  });
});

describe('parseUserAgent', () => {
  it.each([
    [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0.0.0 Safari/537.36',
      { device: 'desktop', browser: 'Chrome' },
    ],
    [
      'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Mobile/15E148 Safari/604.1',
      { device: 'mobile', browser: 'Safari' },
    ],
    [
      'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1',
      { device: 'tablet', browser: 'Safari' },
    ],
    [
      'Mozilla/5.0 (X11; Linux x86_64; rv:132.0) Gecko/20100101 Firefox/132.0',
      { device: 'desktop', browser: 'Firefox' },
    ],
    [
      'Mozilla/5.0 (Windows NT 10.0) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0',
      { device: 'desktop', browser: 'Edge' },
    ],
    ['', { device: 'desktop', browser: 'Other' }],
  ])('memetakan UA ke device dan browser', (ua, expected) => {
    expect(parseUserAgent(ua)).toEqual(expected);
  });
});

describe('normalizeReferrerHost', () => {
  it('hanya mengambil hostname lowercase tanpa www serta membuang self-referrer', () => {
    expect(
      normalizeReferrerHost('https://www.GitHub.com/AryKurnia/repo?tab=1', 'arykurnia.com')
    ).toBe('github.com');
    expect(normalizeReferrerHost('https://arykurnia.com/projects', 'arykurnia.com:443')).toBeNull();
    expect(normalizeReferrerHost('javascript:alert(1)', 'arykurnia.com')).toBeNull();
    expect(normalizeReferrerHost('', 'arykurnia.com')).toBeNull();
  });
});
