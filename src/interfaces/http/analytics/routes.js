const handler = require('./handler');
const { recordEventPayloadSchema, analyticsQuerySchema } = require('./validator');

module.exports = [
  {
    method: 'POST',
    path: '/analytics/events',
    options: { auth: false, validate: { payload: recordEventPayloadSchema } },
    handler: handler.recordEvent,
  },
  {
    method: 'GET',
    path: '/admin/analytics',
    options: { auth: 'jwt', validate: { query: analyticsQuerySchema } },
    handler: handler.adminSummary,
  },
];
