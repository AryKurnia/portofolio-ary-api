jest.mock('../../../infrastructure/container', () =>
  require('../../../../test/helpers/http').createContainerMock()
);

const container = require('../../../infrastructure/container');
const { createServer } = require('../../../server');
const { authHeader } = require('../../../../test/helpers/http');
const RateLimitError = require('../../../exceptions/RateLimitError');

describe('HTTP routes analytics /api/v1', () => {
  let server;
  const summary = {
    range: '30d',
    kpis: {
      uniqueVisitors: { value: 10, deltaPct: 14.2 },
      pageViews: { value: 25, deltaPct: 18.6, perVisitor: 2.5 },
      projectClicks: { value: 7, deltaPct: 9.4, split: { visit: 4, source: 2, archive: 1 } },
      contactClicks: { value: 3, deltaPct: 6, split: { email: 2, social: 1 } },
    },
    dailyVisitors: {
      peak: { date: '2026-12-18', visitors: 5 },
      avgPerDay: 1.2,
      series: [{ date: '2026-12-18', visitors: 5, pageViews: 12 }],
    },
    topReferrers: [{ source: 'Direct', visitors: 10, sharePct: 100 }],
    topProjects: [{ projectId: 1, label: 'Portfolio', clicks: 7, sharePct: 100 }],
    devices: [{ device: 'desktop', visitors: 10, sharePct: 100 }],
    browsers: [{ browser: 'Chrome', sharePct: 100 }],
    topCountries: [{ countryCode: 'ID', countryName: 'Indonesia', visitors: 10, sharePct: 100 }],
  };

  beforeAll(async () => {
    server = await createServer();
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  it('POST /analytics/events publik mengembalikan 202 dan meneruskan IP Cloudflare', async () => {
    container.recordAnalyticsEvent.execute.mockResolvedValue({ accepted: true });
    const response = await server.inject({
      method: 'POST',
      url: '/api/v1/analytics/events',
      headers: { 'cf-connecting-ip': '103.10.10.2', 'cf-ipcountry': 'ID' },
      payload: { type: 'page_view', path: '/' },
    });

    expect(response.statusCode).toBe(202);
    expect(response.result).toEqual({ data: { accepted: true } });
    expect(container.recordAnalyticsEvent.execute).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'page_view', path: '/', ip: '103.10.10.2' })
    );
  });

  it('POST /analytics/events menolak tipe tidak valid (400) dan meneruskan 429', async () => {
    const invalid = await server.inject({
      method: 'POST',
      url: '/api/v1/analytics/events',
      payload: { type: 'unknown', path: '/' },
    });
    expect(invalid.statusCode).toBe(400);

    container.recordAnalyticsEvent.execute.mockRejectedValue(new RateLimitError());
    const limited = await server.inject({
      method: 'POST',
      url: '/api/v1/analytics/events',
      payload: { type: 'page_view', path: '/' },
    });
    expect(limited.statusCode).toBe(429);
    expect(limited.result.error.code).toBe('RATE_LIMITED');
  });

  it('GET /admin/analytics butuh token admin, default range=30d, dan tidak di-cache', async () => {
    expect(
      (await server.inject({ method: 'GET', url: '/api/v1/admin/analytics' })).statusCode
    ).toBe(401);
    expect(
      (
        await server.inject({
          method: 'GET',
          url: '/api/v1/admin/analytics?range=1y',
          headers: authHeader(),
        })
      ).statusCode
    ).toBe(400);

    container.getAnalyticsSummary.execute.mockResolvedValue(summary);
    const response = await server.inject({
      method: 'GET',
      url: '/api/v1/admin/analytics',
      headers: authHeader(),
    });
    expect(response.statusCode).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(container.getAnalyticsSummary.execute).toHaveBeenCalledWith({ range: '30d' });
    expect(response.result.data.kpis.unique_visitors).toEqual({ value: 10, delta_pct: 14.2 });
    expect(response.result.data.top_countries[0].country_code).toBe('ID');
  });
});
