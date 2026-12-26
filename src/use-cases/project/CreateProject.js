const Project = require('../../entities/Project');
const validateProject = require('./validateProject');
const resolveProjectImages = require('./resolveProjectImages');
const resolveProjectRepo = require('./resolveProjectRepo');

class CreateProject {
  constructor(projectRepository, mediaRepository, githubRepoClient, logger) {
    this._projectRepository = projectRepository;
    this._mediaRepository = mediaRepository;
    this._githubRepoClient = githubRepoClient;
    this._logger = logger;
  }

  // Default show_button mengikuti ada/tidaknya link; default is_published = true.
  async execute({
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
  }) {
    const resolvedImages = resolveProjectImages({ imageMediaId, imageMediaIds });
    const project = new Project({
      title,
      description,
      imageMediaId: resolvedImages.imageMediaId,
      imageMediaIds: resolvedImages.imageMediaIds,
      role: role === '' ? null : role,
      team,
      techStack,
      linkUrl,
      repoUrl,
      showButton,
      isPublished,
    });
    await validateProject(project, this._mediaRepository, {
      imageField: resolvedImages.imageField,
    });
    if (project.repoUrl) {
      project.repo = await resolveProjectRepo(
        project.repoUrl,
        this._githubRepoClient,
        this._logger
      );
    }
    return this._projectRepository.create(project);
  }
}

module.exports = CreateProject;
