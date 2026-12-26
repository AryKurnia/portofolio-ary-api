class ListProjects {
  constructor(projectRepository) {
    this._projectRepository = projectRepository;
  }

  async execute({ page = 1, limit = 12, type = 'all' } = {}) {
    return this._projectRepository.findAll({
      page,
      limit,
      ...(type === 'open-source' ? { openSourceOnly: true } : {}),
    });
  }
}

module.exports = ListProjects;
