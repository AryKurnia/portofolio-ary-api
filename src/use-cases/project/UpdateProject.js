const Project = require('../../entities/Project');
const NotFoundError = require('../../exceptions/NotFoundError');
const pickDefined = require('../pickDefined');
const validateProject = require('./validateProject');
const resolveProjectImages = require('./resolveProjectImages');
const resolveProjectRepo = require('./resolveProjectRepo');

class UpdateProject {
  constructor(projectRepository, mediaRepository, githubRepoClient, logger) {
    this._projectRepository = projectRepository;
    this._mediaRepository = mediaRepository;
    this._githubRepoClient = githubRepoClient;
    this._logger = logger;
  }

  // Aturan divalidasi terhadap gabungan data lama + perubahan.
  async execute(
    id,
    {
      title,
      description,
      imageMediaId,
      imageMediaIds,
      role,
      team,
      techStack,
      linkUrl,
      repoUrl,
      showButton,
      isPublished,
    }
  ) {
    const existing = await this._projectRepository.findById(id);
    if (!existing) {
      throw new NotFoundError(`Project with id ${id} was not found.`);
    }

    const resolvedImages = resolveProjectImages({
      imageMediaId,
      imageMediaIds,
      existingIds: existing.imageMediaIds,
    });
    const updated = new Project({
      ...existing,
      ...pickDefined({
        title,
        description,
        role: role === '' ? null : role,
        team,
        techStack,
        linkUrl,
        repoUrl,
        showButton,
        isPublished,
      }),
      imageMediaId: resolvedImages.imageMediaId,
      imageMediaIds: resolvedImages.imageMediaIds,
    });
    await validateProject(updated, this._mediaRepository, {
      imageField: resolvedImages.imageField,
    });

    if (repoUrl === null) {
      updated.repo = null;
    } else if (repoUrl !== undefined && (repoUrl !== existing.repoUrl || !existing.repo)) {
      updated.repo = await resolveProjectRepo(repoUrl, this._githubRepoClient, this._logger);
    }

    return this._projectRepository.update(id, updated);
  }
}

module.exports = UpdateProject;
