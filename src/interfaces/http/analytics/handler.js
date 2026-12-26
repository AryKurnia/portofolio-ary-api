const container = require('../../../infrastructure/container');
const { toAnalyticsSummaryResponse } = require('./presenter');

const extractClientIp = (request) => {
  const cfIp = request.headers['cf-connecting-ip'];
  if (cfIp) return String(cfIp).trim();

  const forwardedFor = request.headers['x-forwarded-for'];
  if (forwardedFor) return String(forwardedFor).split(',')[0].trim();

  const realIp = request.headers['x-real-ip'];
  if (realIp) return String(realIp).trim();

  return request.info?.remoteAddress ?? '';
};

module.exports = {
  async recordEvent(request, h) {
    const result = await container.recordAnalyticsEvent.execute({
      type: request.payload.type,
      path: request.payload.path,
      projectId: request.payload.project_id,
      target: request.payload.target,
      referrer: request.payload.referrer,
      headers: request.headers,
      ip: extractClientIp(request),
    });
    return h.response({ data: result }).code(202);
  },

  async adminSummary(request, h) {
    const summary = await container.getAnalyticsSummary.execute({
      range: request.query.range,
    });
    return h.response({ data: toAnalyticsSummaryResponse(summary) }).code(200);
  },
};
