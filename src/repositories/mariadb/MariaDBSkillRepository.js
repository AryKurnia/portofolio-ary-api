const { Op } = require('sequelize');
const SkillRepository = require('../SkillRepository');
const Skill = require('../../entities/Skill');
const Media = require('../../entities/Media');
const SkillModel = require('../../infrastructure/db/models/Skill');
const reorderBySortOrder = require('./reorderBySortOrder');

const toSkill = (row) => {
  const { logo, ...data } = row.toJSON();
  return new Skill({ ...data, logo: logo ? new Media(logo) : null });
};

const toColumns = (skill) => ({
  categoryId: skill.categoryId,
  name: skill.name,
  logoMediaId: skill.logoMediaId,
  isPublished: skill.isPublished,
  sortOrder: skill.sortOrder,
});

class MariaDBSkillRepository extends SkillRepository {
  constructor(skillModel = SkillModel) {
    super();
    this._model = skillModel;
    this._include = [{ association: 'logo' }];
  }

  async findAll({ categoryId, publishedOnly = false } = {}) {
    const rows = await this._model.findAll({
      include: this._include,
      where: {
        ...(categoryId !== undefined ? { categoryId } : {}),
        ...(publishedOnly ? { isPublished: true } : {}),
      },
      order: [
        ['sortOrder', 'ASC'],
        ['id', 'ASC'],
      ],
    });
    return rows.map(toSkill);
  }

  async findById(id) {
    const row = await this._model.findByPk(id, { include: this._include });
    return row ? toSkill(row) : null;
  }

  async findByName(name) {
    const row = await this._model.findOne({ include: this._include, where: { name } });
    return row ? toSkill(row) : null;
  }

  async countByCategory() {
    const rows = await this._model.findAll({
      attributes: [
        'categoryId',
        [this._model.sequelize.fn('COUNT', this._model.sequelize.col('id')), 'count'],
      ],
      where: { categoryId: { [Op.ne]: null } },
      group: ['categoryId'],
      raw: true,
    });
    return Object.fromEntries(rows.map((row) => [row.categoryId, Number(row.count)]));
  }

  async create(skill) {
    const row = await this._model.create(toColumns(skill));
    return this.findById(row.id);
  }

  async update(id, skill) {
    await this._model.update(toColumns(skill), { where: { id } });
    return this.findById(id);
  }

  async delete(id) {
    await this._model.destroy({ where: { id } });
  }

  async reorder(orderedIds) {
    await reorderBySortOrder(this._model, orderedIds);
  }
}

module.exports = MariaDBSkillRepository;
