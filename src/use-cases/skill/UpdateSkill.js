const Skill = require('../../entities/Skill');
const NotFoundError = require('../../exceptions/NotFoundError');
const pickDefined = require('../pickDefined');
const validateSkill = require('./validateSkill');

class UpdateSkill {
  constructor(deps) {
    this._deps = deps;
  }

  // Aturan divalidasi terhadap gabungan data lama + perubahan. Label internal tidak mengubah urutan global.
  async execute(id, { categoryId, name, logoMediaId, isPublished }) {
    const { skillRepository } = this._deps;
    const existing = await skillRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Skill with id ${id} was not found.`);
    }

    const updated = new Skill({
      ...existing,
      ...pickDefined({ categoryId, name, logoMediaId, isPublished }),
    });
    await validateSkill(updated, this._deps, id);
    return skillRepository.update(id, updated);
  }
}

module.exports = UpdateSkill;
