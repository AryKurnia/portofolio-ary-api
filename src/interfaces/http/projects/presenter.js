const { toImageResponse } = require('../shared/media');

const toRepoResponse = (repo) =>
  repo
    ? {
        language: repo.language ?? null,
        stars: repo.stars ?? 0,
        license: repo.license ?? null,
        archived: Boolean(repo.archived),
        synced_at: repo.syncedAt,
      }
    : null;

const toProjectResponse = (project) => ({
  id: project.id,
  title: project.title,
  description: project.description,
  image_id: project.imageMediaId,
  image: toImageResponse(project.image),
  images: (project.images ?? []).map(toImageResponse),
  role: project.role ?? null,
  team: project.team ?? null,
  tech_stack: project.techStack ?? [],
  link_url: project.linkUrl,
  repo_url: project.repoUrl ?? null,
  repo: toRepoResponse(project.repo),
  show_button: project.showButton,
  is_published: project.isPublished,
  sort_order: project.sortOrder,
  created_at: project.createdAt,
  updated_at: project.updatedAt,
});

module.exports = { toProjectResponse, toRepoResponse };
