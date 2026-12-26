const RecordAnalyticsEvent = require('./RecordAnalyticsEvent');
const GetAnalyticsSummary = require('./GetAnalyticsSummary');
const AnalyticsEvent = require('../../entities/AnalyticsEvent');
const RateLimitError = require('../../exceptions/RateLimitError');

describe('RecordAnalyticsEvent use-case', () => {
  const fixedNow = new Date('2026-12-26T05:00:00.000Z');
  const createDeps = ({ allowed = true, project = { id: 3 }, countryCode = 'ID' } = {}) => ({
    analyticsRepository: { record: jest.fn().mockResolvedValue(undefined) },
    projectRepository: { findById: jest.fn().mockResolvedValue(project) },
    visitorHasher: { hash: jest.fn().mockReturnValue('a'.repeat(32)) },
    geoIpResolver: { resolve: jest.fn().mockReturnValue(countryCode) },
    rateLimiter: { consume: jest.fn().mockReturnValue(allowed) },
    now: () => fixedNow,
  });

  it('mencatat event anonim dengan hash harian, referrer hostname, UA agregat, dan negara', async () => {
    const deps = createDeps();
    const result = await new RecordAnalyticsEvent(deps).execute({
      type: 'project_visit',
      path: '/',
      projectId: 3,
      referrer: 'https://www.github.com/AryKurnia?x=1',
      headers: {
        'user-agent': 'Mozilla/5.0 (X11; Linux x86_64) Chrome/131.0.0.0 Safari/537.36',
        host: 'arykurnia.com',
      },
      ip: '103.10.10.1',
    });

    expect(result).toEqual({ accepted: true });
    expect(deps.visitorHasher.hash).toHaveBeenCalledWith({
      ip: '103.10.10.1',
      userAgent: expect.stringContaining('Chrome'),
      date: '2026-12-26',
    });
    expect(deps.analyticsRepository.record).toHaveBeenCalledWith(expect.any(AnalyticsEvent));
    expect(deps.analyticsRepository.record).toHaveBeenCalledWith(
      expect.objectContaining({
        eventDate: '2026-12-26',
        visitorHash: 'a'.repeat(32),
        type: 'project_visit',
        path: '/',
        projectId: 3,
        referrerHost: 'github.com',
        device: 'desktop',
        browser: 'Chrome',
        countryCode: 'ID',
      })
    );
  });

  it('menolak event dengan RateLimitError (429) bila kuota habis', async () => {
    const deps = createDeps({ allowed: false });
    await expect(
      new RecordAnalyticsEvent(deps).execute({ type: 'page_view', path: '/' })
    ).rejects.toThrow(RateLimitError);
    expect(deps.analyticsRepository.record).not.toHaveBeenCalled();
  });

  it('mengubah projectId tidak ditemukan menjadi null tanpa gagal', async () => {
    const deps = createDeps({ project: null });
    await new RecordAnalyticsEvent(deps).execute({
      type: 'project_visit',
      path: '/',
      projectId: 999,
    });
    expect(deps.analyticsRepository.record).toHaveBeenCalledWith(
      expect.objectContaining({ projectId: null })
    );
  });
});

describe('GetAnalyticsSummary use-case', () => {
  const fixedNow = new Date('2026-12-26T05:00:00.000Z');
  const rawSummary = {
    kpis: {
      uniqueVisitors: 10,
      pageViews: 25,
      projectVisit: 4,
      projectSource: 2,
      projectArchive: 1,
      contactEmail: 2,
      contactSocial: 1,
    },
    daily: [
      { date: '2026-12-20', visitors: 2, pageViews: 5 },
      { date: '2026-12-24', visitors: 5, pageViews: 12 },
    ],
    referrers: [
      { source: 'Direct', visitors: 6 },
      { source: 'github.com', visitors: 4 },
    ],
    projects: [
      { projectId: 1, label: 'Portfolio', clicks: 5 },
      { projectId: null, label: 'Projects Archive', clicks: 2 },
    ],
    devices: [
      { device: 'desktop', visitors: 7 },
      { device: 'mobile', visitors: 3 },
    ],
    browsers: [
      { browser: 'Chrome', visitors: 8 },
      { browser: 'Firefox', visitors: 2 },
    ],
    countries: [
      { countryCode: 'ID', visitors: 8 },
      { countryCode: 'SG', visitors: 2 },
    ],
  };

  it('menghitung KPI, delta_pct, series lengkap 7d, peak, avg, dan share_pct', async () => {
    const analyticsRepository = {
      getSummary: jest.fn().mockResolvedValue(rawSummary),
      getKpiCounts: jest.fn().mockResolvedValue({
        uniqueVisitors: 5,
        pageViews: 20,
        projectVisit: 2,
        projectSource: 2,
        projectArchive: 1,
        contactEmail: 0,
        contactSocial: 0,
      }),
    };

    const result = await new GetAnalyticsSummary({
      analyticsRepository,
      now: () => fixedNow,
    }).execute({ range: '7d' });

    expect(analyticsRepository.getSummary).toHaveBeenCalledWith({
      startDate: '2026-12-20',
      endDate: '2026-12-26',
    });
    expect(analyticsRepository.getKpiCounts).toHaveBeenCalledWith({
      startDate: '2026-12-13',
      endDate: '2026-12-19',
    });
    expect(result.kpis).toEqual({
      uniqueVisitors: { value: 10, deltaPct: 100 },
      pageViews: { value: 25, deltaPct: 25, perVisitor: 2.5 },
      projectClicks: { value: 7, deltaPct: 40, split: { visit: 4, source: 2, archive: 1 } },
      contactClicks: { value: 3, deltaPct: 100, split: { email: 2, social: 1 } },
    });
    expect(result.dailyVisitors.series).toHaveLength(7);
    expect(result.dailyVisitors.peak).toEqual({ date: '2026-12-24', visitors: 5 });
    expect(result.dailyVisitors.avgPerDay).toBe(1);
    expect(result.topCountries[0]).toEqual({
      countryCode: 'ID',
      countryName: 'Indonesia',
      visitors: 8,
      sharePct: 80,
    });
  });

  it('menghitung sharePct topProjects dari total projectClicks, bukan hanya jumlah top projects', async () => {
    const analyticsRepository = {
      getSummary: jest.fn().mockResolvedValue({
        ...rawSummary,
        kpis: { ...rawSummary.kpis, projectVisit: 6, projectSource: 4, projectArchive: 0 },
        projects: [{ projectId: 1, label: 'Portfolio', clicks: 5 }],
      }),
      getKpiCounts: jest.fn().mockResolvedValue(rawSummary.kpis),
    };

    const result = await new GetAnalyticsSummary({
      analyticsRepository,
      now: () => fixedNow,
    }).execute({ range: '7d' });

    expect(result.kpis.projectClicks.value).toBe(10);
    expect(result.topProjects[0].sharePct).toBe(50);
  });

  it('menangani range=all dengan data kosong tanpa memanggil periode pembanding', async () => {
    const analyticsRepository = {
      getSummary: jest.fn().mockResolvedValue({
        kpis: {
          uniqueVisitors: 0,
          pageViews: 0,
          projectVisit: 0,
          projectSource: 0,
          projectArchive: 0,
          contactEmail: 0,
          contactSocial: 0,
        },
        daily: [],
        referrers: [],
        projects: [],
        devices: [],
        browsers: [],
        countries: [],
      }),
      getKpiCounts: jest.fn(),
    };

    const result = await new GetAnalyticsSummary({
      analyticsRepository,
      now: () => fixedNow,
    }).execute({ range: 'all' });

    expect(analyticsRepository.getKpiCounts).not.toHaveBeenCalled();
    expect(result.dailyVisitors).toEqual({ peak: null, avgPerDay: 0, series: [] });
    expect(result.kpis.pageViews.perVisitor).toBe(0);
    expect(result.kpis.uniqueVisitors.deltaPct).toBe(0);
  });
});
