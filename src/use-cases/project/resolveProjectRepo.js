const ValidationError = require('../../exceptions/ValidationError');

// Validasi repo GitHub publik dan ambil metadatanya.
// Saat GitHub rate-limit/gangguan, penyimpanan tetap lanjut dengan repo = null agar tidak memblokir admin.
const resolveProjectRepo = async (repoUrl, githubRepoClient, logger) => {
  const result = await githubRepoClient.fetchRepo(repoUrl);
  if (result.status === 'not_found') {
    throw new ValidationError('Some fields are invalid.', [
      { field: 'repo_url', message: 'Repository not found or private.' },
    ]);
  }
  if (result.status === 'unavailable') {
    logger?.warn({ repoUrl, reason: result.reason }, 'Gagal menyinkronkan metadata repo GitHub');
    return null;
  }
  return result.repo;
};

module.exports = resolveProjectRepo;
