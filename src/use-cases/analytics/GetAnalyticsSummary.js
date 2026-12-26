const { resolveCountryName } = require('../../infrastructure/analytics/HybridGeoIpResolver');

const RANGE_DAYS = {
  '7d': 7,
  '30d': 30,
  '90d': 90,
};

const round1 = (value) => Math.round(value * 10) / 10;

const toIsoDate = (date) => date.toISOString().slice(0, 10);

const addDays = (isoDate, delta) => {
  const date = new Date(`${isoDate}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + delta);
  return toIsoDate(date);
};

const calcDeltaPct = (current, previous) => {
  if (previous === 0) return current === 0 ? 0 : 100;
  return round1(((current - previous) / previous) * 100);
};

const calcSharePct = (value, total) => (total === 0 ? 0 : round1((value / total) * 100));

const buildDailySeries = (dailyRows, startDate, endDate) => {
  const byDate = new Map(dailyRows.map((row) => [row.date, row]));
  const firstDate = startDate ?? dailyRows[0]?.date;
  if (!firstDate) return [];

  const series = [];
  for (let cursor = firstDate; cursor <= endDate; cursor = addDays(cursor, 1)) {
    const row = byDate.get(cursor);
    series.push({
      date: cursor,
      visitors: row ? row.visitors : 0,
      pageViews: row ? row.pageViews : 0,
    });
  }
  return series;
};

class GetAnalyticsSummary {
  constructor({ analyticsRepository, now = () => new Date() }) {
    this._analyticsRepository = analyticsRepository;
    this._now = now;
  }

  async execute({ range = '30d' } = {}) {
    const endDate = toIsoDate(this._now());
    const days = RANGE_DAYS[range] ?? null;
    const startDate = days ? addDays(endDate, -(days - 1)) : null;

    const summary = await this._analyticsRepository.getSummary({ startDate, endDate });
    const prev = days
      ? await this._analyticsRepository.getKpiCounts({
          startDate: addDays(startDate, -days),
          endDate: addDays(startDate, -1),
        })
      : null;

    const { kpis } = summary;
    const projectClicks = kpis.projectVisit + kpis.projectSource + kpis.projectArchive;
    const contactClicks = kpis.contactEmail + kpis.contactSocial;
    const prevProjectClicks = prev
      ? prev.projectVisit + prev.projectSource + prev.projectArchive
      : 0;
    const prevContactClicks = prev ? prev.contactEmail + prev.contactSocial : 0;

    const series = buildDailySeries(summary.daily, startDate, endDate);
    let peak = null;
    let totalSeriesVisitors = 0;
    for (const point of series) {
      totalSeriesVisitors += point.visitors;
      if (point.visitors > 0 && (!peak || point.visitors > peak.visitors)) {
        peak = { date: point.date, visitors: point.visitors };
      }
    }
    const avgPerDay = series.length ? round1(totalSeriesVisitors / series.length) : 0;

    const referrerTotal = summary.referrers.reduce((sum, r) => sum + r.visitors, 0);
    const projectTotal = summary.projects.reduce((sum, p) => sum + p.clicks, 0);
    const deviceTotal = summary.devices.reduce((sum, d) => sum + d.visitors, 0);
    const browserTotal = summary.browsers.reduce((sum, b) => sum + b.visitors, 0);
    const countryTotal = summary.countries.reduce((sum, c) => sum + c.visitors, 0);

    return {
      range,
      kpis: {
        uniqueVisitors: {
          value: kpis.uniqueVisitors,
          deltaPct: prev ? calcDeltaPct(kpis.uniqueVisitors, prev.uniqueVisitors) : 0,
        },
        pageViews: {
          value: kpis.pageViews,
          deltaPct: prev ? calcDeltaPct(kpis.pageViews, prev.pageViews) : 0,
          perVisitor: kpis.uniqueVisitors === 0 ? 0 : round1(kpis.pageViews / kpis.uniqueVisitors),
        },
        projectClicks: {
          value: projectClicks,
          deltaPct: prev ? calcDeltaPct(projectClicks, prevProjectClicks) : 0,
          split: {
            visit: kpis.projectVisit,
            source: kpis.projectSource,
            archive: kpis.projectArchive,
          },
        },
        contactClicks: {
          value: contactClicks,
          deltaPct: prev ? calcDeltaPct(contactClicks, prevContactClicks) : 0,
          split: {
            email: kpis.contactEmail,
            social: kpis.contactSocial,
          },
        },
      },
      dailyVisitors: {
        peak,
        avgPerDay,
        series,
      },
      topReferrers: summary.referrers.map((r) => ({
        source: r.source,
        visitors: r.visitors,
        sharePct: calcSharePct(r.visitors, referrerTotal),
      })),
      topProjects: summary.projects.map((p) => ({
        projectId: p.projectId,
        label: p.label,
        clicks: p.clicks,
        sharePct: calcSharePct(p.clicks, projectTotal),
      })),
      devices: summary.devices.map((d) => ({
        device: d.device,
        visitors: d.visitors,
        sharePct: calcSharePct(d.visitors, deviceTotal),
      })),
      browsers: summary.browsers.map((b) => ({
        browser: b.browser,
        sharePct: calcSharePct(b.visitors, browserTotal),
      })),
      topCountries: summary.countries.map((c) => ({
        countryCode: c.countryCode,
        countryName: resolveCountryName(c.countryCode),
        visitors: c.visitors,
        sharePct: calcSharePct(c.visitors, countryTotal),
      })),
    };
  }
}

module.exports = GetAnalyticsSummary;
