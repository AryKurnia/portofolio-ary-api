const AnalyticsEvent = require('../../entities/AnalyticsEvent');
const RateLimitError = require('../../exceptions/RateLimitError');
const parseUserAgent = require('../../infrastructure/analytics/parseUserAgent');
const normalizeReferrerHost = require('../../infrastructure/analytics/normalizeReferrerHost');

class RecordAnalyticsEvent {
  constructor({
    analyticsRepository,
    projectRepository,
    visitorHasher,
    geoIpResolver,
    rateLimiter,
    now = () => new Date(),
  }) {
    this._analyticsRepository = analyticsRepository;
    this._projectRepository = projectRepository;
    this._visitorHasher = visitorHasher;
    this._geoIpResolver = geoIpResolver;
    this._rateLimiter = rateLimiter;
    this._now = now;
  }

  async execute({
    type,
    path,
    projectId = null,
    target = null,
    referrer = null,
    headers = {},
    ip = '',
  }) {
    const eventDate = this._now().toISOString().slice(0, 10);
    const userAgent = headers['user-agent'] ?? headers['User-Agent'] ?? '';
    const visitorHash = this._visitorHasher.hash({ ip, userAgent, date: eventDate });

    if (!this._rateLimiter.consume(visitorHash)) {
      throw new RateLimitError();
    }

    const { device, browser } = parseUserAgent(userAgent);
    const countryCode = this._geoIpResolver.resolve({ headers, ip });
    const referrerHost = normalizeReferrerHost(
      referrer || headers.referer || headers.Referer,
      headers.host || headers.Host
    );

    let resolvedProjectId = null;
    if (projectId != null) {
      const project = await this._projectRepository.findById(projectId);
      resolvedProjectId = project ? project.id : null;
    }

    await this._analyticsRepository.record(
      new AnalyticsEvent({
        eventDate,
        visitorHash,
        type,
        path,
        projectId: resolvedProjectId,
        target: target === '' ? null : target,
        referrerHost,
        device,
        browser,
        countryCode,
      })
    );

    return { accepted: true };
  }
}

module.exports = RecordAnalyticsEvent;
