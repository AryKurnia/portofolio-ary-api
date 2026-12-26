const Joi = require('joi');
const AnalyticsEvent = require('../../../entities/AnalyticsEvent');
const { plainText } = require('../shared/validation');

const recordEventPayloadSchema = Joi.object({
  type: Joi.string()
    .valid(...AnalyticsEvent.TYPES)
    .required(),
  path: plainText(200).min(1).required(),
  project_id: Joi.number().integer().positive().allow(null),
  target: plainText(60).allow(null, ''),
  referrer: Joi.string().trim().max(512).allow(null, ''),
});

const analyticsQuerySchema = Joi.object({
  range: Joi.string()
    .valid(...AnalyticsEvent.RANGES)
    .default('30d'),
});

module.exports = { recordEventPayloadSchema, analyticsQuerySchema };
