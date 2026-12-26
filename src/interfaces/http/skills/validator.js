const Joi = require('joi');
const { plainText, idParamSchema, reorderPayloadSchema } = require('../shared/validation');

const id = () => Joi.number().integer().positive();

const listSkillsQuerySchema = Joi.object({ category_id: id() });

const fields = {
  category_id: id().allow(null),
  name: plainText(40),
  logo_id: id().allow(null),
  is_published: Joi.boolean(),
};

const createSkillPayloadSchema = Joi.object({
  ...fields,
  name: fields.name.required(),
});

const updateSkillPayloadSchema = Joi.object(fields).min(1);

// Urutan tampil skill bersifat global (lintas label internal).
const reorderSkillsPayloadSchema = reorderPayloadSchema;

module.exports = {
  idParamSchema,
  listSkillsQuerySchema,
  createSkillPayloadSchema,
  updateSkillPayloadSchema,
  reorderSkillsPayloadSchema,
};
