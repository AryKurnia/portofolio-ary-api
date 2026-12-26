// Daftar datar skill terbit (urut sort_order). Label kategori hanya internal admin.
class ListPublishedSkills {
  constructor({ skillRepository }) {
    this._skillRepository = skillRepository;
  }

  async execute() {
    return this._skillRepository.findAll({ publishedOnly: true });
  }
}

module.exports = ListPublishedSkills;
