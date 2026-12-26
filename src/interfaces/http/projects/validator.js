const Joi = require('joi');
const Project = require('../../../entities/Project');
const { plainText, httpsUrl } = require('../shared/validation');

const id = () => Joi.number().integer().positive();

const listProjectsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(50).default(12),
  type: Joi.string().valid('all', 'open-source').default('all'),
});

const fields = {
  title: plainText(60),
  description: plainText(300),
  image_id: id().allow(null),
  image_ids: Joi.array().items(id()).max(10).unique(),
  role: plainText(60).allow(null, ''),
  team: Joi.string()
    .valid(...Project.TEAMS)
    .allow(null),
  tech_stack: Joi.array().items(plainText(40).min(1)).max(20).unique(),
  link_url: httpsUrl().allow(null),
  repo_url: httpsUrl().allow(null),
  show_button: Joi.boolean(),
  is_published: Joi.boolean(),
};

const createProjectPayloadSchema = Joi.object({
  ...fields,
  title: fields.title.required(),
  description: fields.description.required(),
});

const updateProjectPayloadSchema = Joi.object(fields).min(1);

module.exports = {
  listProjectsQuerySchema,
  createProjectPayloadSchema,
  updateProjectPayloadSchema,
};
