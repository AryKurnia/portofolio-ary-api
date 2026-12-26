const Entity = require('./Entity');

const TEAMS = ['solo', 'team'];

class Project extends Entity {
  constructor({
    title,
    description,
    imageMediaId,
    imageMediaIds,
    image = null,
    images = [],
    role = null,
    team = null,
    techStack = [],
    linkUrl = null,
    repoUrl = null,
    repo = null,
    showButton = Boolean(linkUrl),
    isPublished = true,
    sortOrder = 0,
    ...attrs
  } = {}) {
    super(attrs);
    this.title = title;
    this.description = description;
    if (imageMediaIds !== undefined) {
      this.imageMediaIds = imageMediaIds;
      this.imageMediaId = imageMediaId !== undefined ? imageMediaId : (imageMediaIds[0] ?? null);
    } else {
      this.imageMediaId = imageMediaId ?? null;
      this.imageMediaIds = this.imageMediaId ? [this.imageMediaId] : [];
    }
    this.image = image;
    this.images = images;
    this.role = role;
    this.team = team;
    this.techStack = techStack;
    this.linkUrl = linkUrl;
    this.repoUrl = repoUrl;
    this.repo = repo;
    this.showButton = showButton;
    this.isPublished = isPublished;
    this.sortOrder = sortOrder;
  }

  /**
   * Aturan bisnis project. Mengembalikan [{ field, message }]; kosong = valid.
   * - Tombol "Visit" hanya bila ada link (API.md §3 no. 3).
   * - Project yang terbit wajib punya gambar (kartu portofolio selalu menampilkan gambar).
   */
  validate() {
    const errors = [];
    if (this.showButton && !this.linkUrl) {
      errors.push({ field: 'show_button', message: 'The visit button requires a link URL.' });
    }
    if (this.isPublished && !this.imageMediaId) {
      errors.push({ field: 'image_id', message: 'A published project requires an image.' });
    }
    return errors;
  }
}

Project.TEAMS = TEAMS;

module.exports = Project;
