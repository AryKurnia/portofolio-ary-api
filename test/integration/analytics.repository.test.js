const { sequelize, assertTestDatabase, query } = require('./db');
const MariaDBAnalyticsRepository = require('../../src/repositories/mariadb/MariaDBAnalyticsRepository');
const MariaDBProjectRepository = require('../../src/repositories/mariadb/MariaDBProjectRepository');
const AnalyticsEvent = require('../../src/entities/AnalyticsEvent');
const Project = require('../../src/entities/Project');

describe('MariaDBAnalyticsRepository (MariaDB tes)', () => {
  const analytics = new MariaDBAnalyticsRepository();
  const projects = new MariaDBProjectRepository();
  const HASH_PREFIX = 'it-anl-';
  const PROJECT_TITLE = '[it-analytics] Demo Project';
  let projectId;

  const cleanup = async () => {
    await query('DELETE FROM analytics_events WHERE visitor_hash LIKE ?', [`${HASH_PREFIX}%`]);
    await query('DELETE FROM projects WHERE title = ?', [PROJECT_TITLE]);
  };

  beforeAll(async () => {
    await assertTestDatabase();
    await cleanup();
    const created = await projects.create(
      new Project({ title: PROJECT_TITLE, description: 'x', isPublished: false })
    );
    projectId = created.id;
  });

  afterAll(async () => {
    await cleanup();
    await sequelize.close();
  });

  it('mencatat event anonim dan mengagregasi KPI, daily, referrers, projects, devices, browsers, dan countries', async () => {
    await analytics.record(
      new AnalyticsEvent({
        eventDate: '2026-12-20',
        visitorHash: `${HASH_PREFIX}u1`,
        type: 'page_view',
        path: '/',
        referrerHost: 'github.com',
        device: 'desktop',
        browser: 'Chrome',
        countryCode: 'ID',
      })
    );
    await analytics.record(
      new AnalyticsEvent({
        eventDate: '2026-12-20',
        visitorHash: `${HASH_PREFIX}u1`,
        type: 'project_visit',
        path: '/',
        projectId,
        referrerHost: 'github.com',
        device: 'desktop',
        browser: 'Chrome',
        countryCode: 'ID',
      })
    );
    await analytics.record(
      new AnalyticsEvent({
        eventDate: '2026-12-21',
        visitorHash: `${HASH_PREFIX}u2`,
        type: 'project_archive',
        path: '/projects',
        projectId: null,
        referrerHost: null,
        device: 'mobile',
        browser: 'Safari',
        countryCode: 'SG',
      })
    );
    await analytics.record(
      new AnalyticsEvent({
        eventDate: '2026-12-21',
        visitorHash: `${HASH_PREFIX}u2`,
        type: 'contact_email',
        path: '/',
        referrerHost: null,
        device: 'mobile',
        browser: 'Safari',
        countryCode: 'SG',
      })
    );

    const summary = await analytics.getSummary({
      startDate: '2026-12-20',
      endDate: '2026-12-21',
    });

    expect(summary.kpis).toEqual({
      uniqueVisitors: 2,
      pageViews: 1,
      projectVisit: 1,
      projectSource: 0,
      projectArchive: 1,
      contactEmail: 1,
      contactSocial: 0,
    });
    expect(summary.daily).toEqual([
      { date: '2026-12-20', visitors: 1, pageViews: 1 },
      { date: '2026-12-21', visitors: 1, pageViews: 0 },
    ]);
    expect(summary.referrers).toEqual(
      expect.arrayContaining([
        { source: 'Direct', visitors: 1 },
        { source: 'github.com', visitors: 1 },
      ])
    );
    expect(summary.projects).toEqual(
      expect.arrayContaining([
        { projectId, label: PROJECT_TITLE, clicks: 1 },
        { projectId: null, label: 'Projects Archive', clicks: 1 },
      ])
    );
    expect(summary.devices).toEqual(
      expect.arrayContaining([
        { device: 'desktop', visitors: 1 },
        { device: 'mobile', visitors: 1 },
      ])
    );
    expect(summary.countries).toEqual(
      expect.arrayContaining([
        { countryCode: 'ID', visitors: 1 },
        { countryCode: 'SG', visitors: 1 },
      ])
    );
  });
});
