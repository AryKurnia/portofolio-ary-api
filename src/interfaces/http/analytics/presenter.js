const toAnalyticsSummaryResponse = (summary) => ({
  range: summary.range,
  kpis: {
    unique_visitors: {
      value: summary.kpis.uniqueVisitors.value,
      delta_pct: summary.kpis.uniqueVisitors.deltaPct,
    },
    page_views: {
      value: summary.kpis.pageViews.value,
      delta_pct: summary.kpis.pageViews.deltaPct,
      per_visitor: summary.kpis.pageViews.perVisitor,
    },
    project_clicks: {
      value: summary.kpis.projectClicks.value,
      delta_pct: summary.kpis.projectClicks.deltaPct,
      split: { ...summary.kpis.projectClicks.split },
    },
    contact_clicks: {
      value: summary.kpis.contactClicks.value,
      delta_pct: summary.kpis.contactClicks.deltaPct,
      split: { ...summary.kpis.contactClicks.split },
    },
  },
  daily_visitors: {
    peak: summary.dailyVisitors.peak ? { ...summary.dailyVisitors.peak } : null,
    avg_per_day: summary.dailyVisitors.avgPerDay,
    series: summary.dailyVisitors.series.map((point) => ({
      date: point.date,
      visitors: point.visitors,
      page_views: point.pageViews,
    })),
  },
  top_referrers: summary.topReferrers.map((item) => ({
    source: item.source,
    visitors: item.visitors,
    share_pct: item.sharePct,
  })),
  top_projects: summary.topProjects.map((item) => ({
    project_id: item.projectId,
    label: item.label,
    clicks: item.clicks,
    share_pct: item.sharePct,
  })),
  devices: summary.devices.map((item) => ({
    device: item.device,
    visitors: item.visitors,
    share_pct: item.sharePct,
  })),
  browsers: summary.browsers.map((item) => ({
    browser: item.browser,
    share_pct: item.sharePct,
  })),
  top_countries: summary.topCountries.map((item) => ({
    country_code: item.countryCode,
    country_name: item.countryName,
    visitors: item.visitors,
    share_pct: item.sharePct,
  })),
});

module.exports = { toAnalyticsSummaryResponse };
