const { Op } = require('sequelize');
const ProjectRepository = require('../ProjectRepository');
const Project = require('../../entities/Project');
const Media = require('../../entities/Media');
const ProjectModel = require('../../infrastructure/db/models/Project');
const ProjectImageModel = require('../../infrastructure/db/models/ProjectImage');
const reorderBySortOrder = require('./reorderBySortOrder');

const parseJson = (value, fallback) => {
  if (value == null) return fallback;
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const toProject = (row) => {
  const { image, gallery, techStack, repoInfo, ...data } = row.toJSON();
  const coverMedia = image ? new Media(image) : null;
  const galleryMedia = (gallery ?? [])
    .filter((item) => item.media)
    .map((item) => new Media(item.media));
  const images = galleryMedia.length ? galleryMedia : coverMedia ? [coverMedia] : [];
  const imageMediaIds = images.map((item) => item.id);
  const resolvedCover = coverMedia ?? images[0] ?? null;

  return new Project({
    ...data,
    imageMediaId: data.imageMediaId ?? imageMediaIds[0] ?? null,
    imageMediaIds,
    image: resolvedCover,
    images,
    techStack: parseJson(techStack, []),
    repo: parseJson(repoInfo, null),
  });
};

const toColumns = (project) => ({
  title: project.title,
  description: project.description,
  imageMediaId: project.imageMediaId,
  role: project.role,
  team: project.team,
  techStack: project.techStack,
  linkUrl: project.linkUrl,
  repoUrl: project.repoUrl,
  repoInfo: project.repo,
  showButton: project.showButton,
  isPublished: project.isPublished,
  sortOrder: project.sortOrder,
});

class MariaDBProjectRepository extends ProjectRepository {
  constructor(projectModel = ProjectModel, projectImageModel = ProjectImageModel) {
    super();
    this._model = projectModel;
    this._imageModel = projectImageModel;
    // separate: true mencegah findAndCountAll menghitung baris join ganda per gambar galeri.
    this._withImages = {
      include: [
        { association: 'image' },
        {
          association: 'gallery',
          separate: true,
          order: [
            ['sortOrder', 'ASC'],
            ['mediaId', 'ASC'],
          ],
          include: [{ association: 'media' }],
        },
      ],
    };
    this._order = [
      ['sortOrder', 'ASC'],
      ['createdAt', 'DESC'],
      ['id', 'DESC'],
    ];
  }

  async _syncGallery(projectId, mediaIds, transaction) {
    await this._imageModel.destroy({ where: { projectId }, transaction });
    if (mediaIds.length > 0) {
      await this._imageModel.bulkCreate(
        mediaIds.map((mediaId, index) => ({ projectId, mediaId, sortOrder: index + 1 })),
        { transaction }
      );
    }
  }

  async findAll({ page = 1, limit = 12, publishedOnly = false, openSourceOnly = false } = {}) {
    const where = {
      ...(publishedOnly ? { isPublished: true } : {}),
      ...(openSourceOnly ? { repoUrl: { [Op.ne]: null } } : {}),
    };
    const { rows, count } = await this._model.findAndCountAll({
      ...this._withImages,
      where,
      order: this._order,
      offset: (page - 1) * limit,
      limit,
    });
    return { data: rows.map(toProject), meta: { page, limit, total: count } };
  }

  async findAllIds() {
    const rows = await this._model.findAll({ attributes: ['id'] });
    return rows.map((row) => row.id);
  }

  async findAllWithRepo() {
    const rows = await this._model.findAll({
      ...this._withImages,
      where: { repoUrl: { [Op.ne]: null } },
      order: this._order,
    });
    return rows.map(toProject);
  }

  async findById(id) {
    const row = await this._model.findByPk(id, this._withImages);
    return row ? toProject(row) : null;
  }

  async create(project) {
    const createdId = await this._model.sequelize.transaction(async (transaction) => {
      const row = await this._model.create(toColumns(project), { transaction });
      await this._syncGallery(row.id, project.imageMediaIds, transaction);
      return row.id;
    });
    return this.findById(createdId);
  }

  async update(id, project) {
    await this._model.sequelize.transaction(async (transaction) => {
      await this._model.update(toColumns(project), { where: { id }, transaction });
      await this._syncGallery(id, project.imageMediaIds, transaction);
    });
    return this.findById(id);
  }

  async updateRepoInfo(id, repo) {
    await this._model.update({ repoInfo: repo }, { where: { id } });
  }

  async delete(id) {
    await this._model.destroy({ where: { id } });
  }

  async reorder(orderedIds) {
    await reorderBySortOrder(this._model, orderedIds);
  }
}

module.exports = MariaDBProjectRepository;
