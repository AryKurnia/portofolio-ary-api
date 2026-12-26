class GitHubRepoClient {
  /**
   * Mengambil metadata repositori publik GitHub dari URL `https://github.com/<owner>/<repo>`.
   * → { status: 'ok', repo: { language, stars, license, archived, syncedAt } }
   * | { status: 'not_found' }
   * | { status: 'unavailable', reason }
   */
  async fetchRepo(_repoUrl) {
    throw new Error(`${this.constructor.name}.fetchRepo belum diimplementasikan`);
  }
}

module.exports = GitHubRepoClient;
