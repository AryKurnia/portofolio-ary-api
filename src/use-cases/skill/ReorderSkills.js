const assertCompleteOrder = require('../assertCompleteOrder');

class ReorderSkills {
  constructor({ skillRepository }) {
    this._skillRepository = skillRepository;
  }

  // Urutan tampil skill bersifat global (lintas label internal admin).
  async execute(ids) {
    const skills = await this._skillRepository.findAll();
    assertCompleteOrder(
      skills.map((skill) => skill.id),
      ids,
      'skill'
    );
    await this._skillRepository.reorder(ids);
  }
}

module.exports = ReorderSkills;
