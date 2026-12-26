const Entity = require('./Entity');

class Skill extends Entity {
  constructor({
    categoryId = null,
    name,
    logoMediaId = null,
    isPublished = true,
    sortOrder = 0,
    logo = null,
    ...attrs
  } = {}) {
    super(attrs);
    this.categoryId = categoryId;
    this.name = name;
    this.logoMediaId = logoMediaId;
    this.isPublished = isPublished;
    this.sortOrder = sortOrder;
    this.logo = logo; // Media (hanya untuk dibaca; disimpan lewat logoMediaId)
  }

  // Skill Chip di portofolio mendukung skill tanpa logo dan tanpa label kategori internal.
  validate() {
    return [];
  }
}

module.exports = Skill;
