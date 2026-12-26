const MS_PER_HOUR = 60 * 60 * 1000;

// Menyegarkan cache metadata repositori GitHub untuk project open source yang sudah kedaluwarsa.
class SyncProjectRepos {
  constructor({ projectRepository, githubRepoClient, logger, now = () => new Date() }) {
    this._projectRepository = projectRepository;
    this._githubRepoClient = githubRepoClient;
    this._logger = logger;
    this._now = now;
  }

  async execute({ maxAgeHours = 6 } = {}) {
    const projects = await this._projectRepository.findAllWithRepo();
    const staleBefore = this._now().getTime() - maxAgeHours * MS_PER_HOUR;

    let synced = 0;
    let skipped = 0;
    let failed = 0;

    for (const project of projects) {
      const syncedAt = project.repo?.syncedAt ? Date.parse(project.repo.syncedAt) : NaN;
      if (Number.isFinite(syncedAt) && syncedAt >= staleBefore) {
        skipped += 1;
        continue;
      }

      const result = await this._githubRepoClient.fetchRepo(project.repoUrl);
      if (result.status === 'ok') {
        await this._projectRepository.updateRepoInfo(project.id, result.repo);
        synced += 1;
      } else {
        failed += 1;
        this._logger.warn(
          { projectId: project.id, repoUrl: project.repoUrl, status: result.status },
          'Gagal menyinkronkan metadata repo GitHub'
        );
      }
    }

    return { synced, skipped, failed };
  }
}

module.exports = SyncProjectRepos;
