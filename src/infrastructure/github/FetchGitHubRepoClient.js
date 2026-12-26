const GitHubRepoClient = require('../../github/GitHubRepoClient');

const GITHUB_API_BASE = 'https://api.github.com/repos';
const REPO_SEGMENT = /^[A-Za-z0-9._-]+$/;

/**
 * Mengekstrak { owner, repo } dari URL repo GitHub publik.
 * Menolak host selain github.com dan path ekstra (mis. /issues, /tree/main).
 */
const parseGitHubRepoUrl = (repoUrl) => {
  if (typeof repoUrl !== 'string') return null;
  let parsed;
  try {
    parsed = new URL(repoUrl.trim());
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:' || parsed.hostname !== 'github.com') return null;
  if (parsed.search || parsed.hash) return null;

  const segments = parsed.pathname.replace(/^\/+|\/+$/g, '').split('/');
  if (segments.length !== 2) return null;

  const owner = segments[0];
  const repo = segments[1].replace(/\.git$/i, '');
  if (!owner || !repo || !REPO_SEGMENT.test(owner) || !REPO_SEGMENT.test(repo)) return null;

  return { owner, repo };
};

class FetchGitHubRepoClient extends GitHubRepoClient {
  constructor({ fetchImpl = global.fetch, timeoutMs = 5000, now = () => new Date() } = {}) {
    super();
    this._fetch = fetchImpl;
    this._timeoutMs = timeoutMs;
    this._now = now;
  }

  async fetchRepo(repoUrl) {
    const parsed = parseGitHubRepoUrl(repoUrl);
    if (!parsed) return { status: 'not_found' };

    let response;
    try {
      response = await this._fetch(
        `${GITHUB_API_BASE}/${encodeURIComponent(parsed.owner)}/${encodeURIComponent(parsed.repo)}`,
        {
          headers: {
            Accept: 'application/vnd.github+json',
            'User-Agent': 'portofolio-ary-api',
            'X-GitHub-Api-Version': '2022-11-28',
          },
          signal: AbortSignal.timeout(this._timeoutMs),
        }
      );
    } catch (error) {
      return { status: 'unavailable', reason: error.message };
    }

    if (response.status === 404) return { status: 'not_found' };
    if (response.status === 429) return { status: 'unavailable', reason: 'rate limited' };
    if (response.status === 403) {
      const remaining = response.headers?.get?.('x-ratelimit-remaining');
      return remaining === '0'
        ? { status: 'unavailable', reason: 'rate limit exceeded' }
        : { status: 'not_found' };
    }
    if (response.status >= 500 || !response.ok) {
      return { status: 'unavailable', reason: `GitHub API returned ${response.status}` };
    }

    let body;
    try {
      body = await response.json();
    } catch (error) {
      return { status: 'unavailable', reason: error.message };
    }

    if (body.private) return { status: 'not_found' };

    const spdx = body.license?.spdx_id;
    return {
      status: 'ok',
      repo: {
        language: body.language ?? null,
        stars: Number(body.stargazers_count ?? 0),
        license: spdx && spdx !== 'NOASSERTION' ? spdx : null,
        archived: Boolean(body.archived),
        syncedAt: this._now().toISOString(),
      },
    };
  }
}

module.exports = FetchGitHubRepoClient;
module.exports.parseGitHubRepoUrl = parseGitHubRepoUrl;
