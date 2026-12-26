const AnalyticsRepository = require('../AnalyticsRepository');
const AnalyticsEvent = require('../../entities/AnalyticsEvent');
const AnalyticsEventModel = require('../../infrastructure/db/models/AnalyticsEvent');

const buildDateFilter = ({ startDate, endDate }, alias = '') => {
  const col = `${alias}event_date`;
  const clauses = [];
  const replacements = {};
  if (startDate) {
    clauses.push(`${col} >= :startDate`);
    replacements.startDate = startDate;
  }
  if (endDate) {
    clauses.push(`${col} <= :endDate`);
    replacements.endDate = endDate;
  }
  return {
    whereSql: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '',
    replacements,
  };
};

const toKpiCounts = (row = {}) => ({
  uniqueVisitors: Number(row.uniqueVisitors ?? 0),
  pageViews: Number(row.pageViews ?? 0),
  projectVisit: Number(row.projectVisit ?? 0),
  projectSource: Number(row.projectSource ?? 0),
  projectArchive: Number(row.projectArchive ?? 0),
  contactEmail: Number(row.contactEmail ?? 0),
  contactSocial: Number(row.contactSocial ?? 0),
});

class MariaDBAnalyticsRepository extends AnalyticsRepository {
  constructor(analyticsEventModel = AnalyticsEventModel) {
    super();
    this._model = analyticsEventModel;
  }

  _query(sql, replacements) {
    return this._model.sequelize.query(sql, {
      replacements,
      type: this._model.sequelize.QueryTypes.SELECT,
    });
  }

  async record(event) {
    const row = await this._model.create({
      eventDate: event.eventDate,
      visitorHash: event.visitorHash,
      type: event.type,
      path: event.path,
      projectId: event.projectId,
      target: event.target,
      referrerHost: event.referrerHost,
      device: event.device,
      browser: event.browser,
      countryCode: event.countryCode,
    });
    return new AnalyticsEvent(row.toJSON());
  }

  async getKpiCounts(range = {}) {
    const { whereSql, replacements } = buildDateFilter(range);
    const [row] = await this._query(
      `SELECT
         COUNT(DISTINCT visitor_hash) AS uniqueVisitors,
         COALESCE(SUM(CASE WHEN type = 'page_view' THEN 1 ELSE 0 END), 0) AS pageViews,
         COALESCE(SUM(CASE WHEN type = 'project_visit' THEN 1 ELSE 0 END), 0) AS projectVisit,
         COALESCE(SUM(CASE WHEN type = 'project_source' THEN 1 ELSE 0 END), 0) AS projectSource,
         COALESCE(SUM(CASE WHEN type = 'project_archive' THEN 1 ELSE 0 END), 0) AS projectArchive,
         COALESCE(SUM(CASE WHEN type = 'contact_email' THEN 1 ELSE 0 END), 0) AS contactEmail,
         COALESCE(SUM(CASE WHEN type = 'contact_social' THEN 1 ELSE 0 END), 0) AS contactSocial
       FROM analytics_events
       ${whereSql}`,
      replacements
    );
    return toKpiCounts(row);
  }

  async getSummary(range = {}) {
    const { whereSql, replacements } = buildDateFilter(range);
    const eventFilter = buildDateFilter(range, 'e.');
    const projectFilterClause = eventFilter.whereSql
      ? `${eventFilter.whereSql} AND e.type IN ('project_visit', 'project_source', 'project_archive')`
      : `WHERE e.type IN ('project_visit', 'project_source', 'project_archive')`;
    const countryFilterClause = whereSql
      ? `${whereSql} AND country_code IS NOT NULL`
      : 'WHERE country_code IS NOT NULL';

    const [kpis, daily, referrers, projects, devices, browsers, countries] = await Promise.all([
      this.getKpiCounts(range),
      this._query(
        `SELECT
           DATE_FORMAT(event_date, '%Y-%m-%d') AS date,
           COUNT(DISTINCT visitor_hash) AS visitors,
           COALESCE(SUM(CASE WHEN type = 'page_view' THEN 1 ELSE 0 END), 0) AS pageViews
         FROM analytics_events
         ${whereSql}
         GROUP BY event_date
         ORDER BY event_date ASC`,
        replacements
      ),
      this._query(
        `SELECT
           COALESCE(referrer_host, 'Direct') AS source,
           COUNT(DISTINCT event_date, visitor_hash) AS visitors
         FROM analytics_events
         ${whereSql}
         GROUP BY COALESCE(referrer_host, 'Direct')
         ORDER BY visitors DESC, source ASC
         LIMIT 5`,
        replacements
      ),
      this._query(
        `SELECT
           e.project_id AS projectId,
           COALESCE(p.title, 'Projects Archive') AS label,
           COUNT(*) AS clicks
         FROM analytics_events e
         LEFT JOIN projects p ON p.id = e.project_id
         ${projectFilterClause}
         GROUP BY e.project_id, COALESCE(p.title, 'Projects Archive')
         ORDER BY clicks DESC, label ASC
         LIMIT 5`,
        eventFilter.replacements
      ),
      this._query(
        `SELECT
           device,
           COUNT(DISTINCT event_date, visitor_hash) AS visitors
         FROM analytics_events
         ${whereSql}
         GROUP BY device
         ORDER BY visitors DESC, device ASC`,
        replacements
      ),
      this._query(
        `SELECT
           browser,
           COUNT(DISTINCT event_date, visitor_hash) AS visitors
         FROM analytics_events
         ${whereSql}
         GROUP BY browser
         ORDER BY visitors DESC, browser ASC
         LIMIT 5`,
        replacements
      ),
      this._query(
        `SELECT
           country_code AS countryCode,
           COUNT(DISTINCT event_date, visitor_hash) AS visitors
         FROM analytics_events
         ${countryFilterClause}
         GROUP BY country_code
         ORDER BY visitors DESC, country_code ASC
         LIMIT 5`,
        replacements
      ),
    ]);

    return {
      kpis,
      daily: daily.map((row) => ({
        date: row.date,
        visitors: Number(row.visitors),
        pageViews: Number(row.pageViews),
      })),
      referrers: referrers.map((row) => ({
        source: row.source,
        visitors: Number(row.visitors),
      })),
      projects: projects.map((row) => ({
        projectId: row.projectId == null ? null : Number(row.projectId),
        label: row.label,
        clicks: Number(row.clicks),
      })),
      devices: devices.map((row) => ({
        device: row.device,
        visitors: Number(row.visitors),
      })),
      browsers: browsers.map((row) => ({
        browser: row.browser,
        visitors: Number(row.visitors),
      })),
      countries: countries.map((row) => ({
        countryCode: row.countryCode,
        visitors: Number(row.visitors),
      })),
    };
  }
}

module.exports = MariaDBAnalyticsRepository;
