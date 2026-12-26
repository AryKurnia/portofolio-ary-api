const Repository = require('./Repository');

class ProjectRepository extends Repository {
  // Urut sort_order ASC, lalu created_at DESC. → { data, meta: { page, limit, total } }
  // publishedOnly: hanya project dengan is_published = true (halaman publik).
  // openSourceOnly: hanya project dengan repo_url terisi.
  async findAll({ page, limit, publishedOnly, openSourceOnly } = {}) {
    this._notImplemented('findAll');
  }

  async findAllIds() {
    this._notImplemented('findAllIds');
  }

  async findAllWithRepo() {
    this._notImplemented('findAllWithRepo');
  }

  async findById(id) {
    this._notImplemented('findById');
  }

  async create(project) {
    this._notImplemented('create');
  }

  async update(id, project) {
    this._notImplemented('update');
  }

  async updateRepoInfo(id, repo) {
    this._notImplemented('updateRepoInfo');
  }

  async delete(id) {
    this._notImplemented('delete');
  }

  async reorder(orderedIds) {
    this._notImplemented('reorder');
  }
}

module.exports = ProjectRepository;
