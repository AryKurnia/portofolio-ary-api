const FetchGitHubRepoClient = require('./FetchGitHubRepoClient');
const { parseGitHubRepoUrl } = FetchGitHubRepoClient;

describe('parseGitHubRepoUrl', () => {
  it.each([
    [
      'https://github.com/AryKurnia/portofolio-ary-api',
      { owner: 'AryKurnia', repo: 'portofolio-ary-api' },
    ],
    [
      'https://github.com/AryKurnia/portofolio-ary-api/',
      { owner: 'AryKurnia', repo: 'portofolio-ary-api' },
    ],
    [
      'https://github.com/AryKurnia/portofolio-ary-api.git',
      { owner: 'AryKurnia', repo: 'portofolio-ary-api' },
    ],
  ])('menerima URL repo valid: %s', (url, expected) => {
    expect(parseGitHubRepoUrl(url)).toEqual(expected);
  });

  it.each([
    'http://github.com/owner/repo',
    'https://gitlab.com/owner/repo',
    'https://github.com/owner',
    'https://github.com/owner/repo/issues',
    'https://github.com/owner/repo?tab=readme',
    'bukan-url',
    null,
  ])('menolak URL tidak valid: %s', (url) => {
    expect(parseGitHubRepoUrl(url)).toBeNull();
  });
});

describe('FetchGitHubRepoClient', () => {
  const fixedNow = new Date('2026-12-26T00:00:00.000Z');
  const mockResponse = ({ status = 200, ok = status < 400, headers = {}, body = {} } = {}) => ({
    status,
    ok,
    headers: { get: (key) => headers[key.toLowerCase()] ?? null },
    json: jest.fn().mockResolvedValue(body),
  });

  it('mengembalikan metadata repo publik dan mengubah NOASSERTION menjadi null', async () => {
    const fetchImpl = jest.fn().mockResolvedValue(
      mockResponse({
        body: {
          private: false,
          language: 'TypeScript',
          stargazers_count: 12,
          license: { spdx_id: 'MIT' },
          archived: false,
        },
      })
    );
    const client = new FetchGitHubRepoClient({ fetchImpl, now: () => fixedNow });

    const result = await client.fetchRepo('https://github.com/AryKurnia/demo');

    expect(fetchImpl).toHaveBeenCalledWith(
      'https://api.github.com/repos/AryKurnia/demo',
      expect.objectContaining({
        headers: expect.objectContaining({ Accept: 'application/vnd.github+json' }),
      })
    );
    expect(result).toEqual({
      status: 'ok',
      repo: {
        language: 'TypeScript',
        stars: 12,
        license: 'MIT',
        archived: false,
        syncedAt: '2026-12-26T00:00:00.000Z',
      },
    });

    fetchImpl.mockResolvedValueOnce(
      mockResponse({ body: { license: { spdx_id: 'NOASSERTION' }, archived: true } })
    );
    expect((await client.fetchRepo('https://github.com/AryKurnia/demo')).repo).toEqual({
      language: null,
      stars: 0,
      license: null,
      archived: true,
      syncedAt: '2026-12-26T00:00:00.000Z',
    });
  });

  it('mengembalikan not_found untuk URL bukan repo, 404, 403 non-ratelimit, atau repo privat', async () => {
    const fetchImpl = jest.fn();
    const client = new FetchGitHubRepoClient({ fetchImpl });

    expect(await client.fetchRepo('https://gitlab.com/a/b')).toEqual({ status: 'not_found' });
    expect(fetchImpl).not.toHaveBeenCalled();

    fetchImpl.mockResolvedValueOnce(mockResponse({ status: 404 }));
    expect(await client.fetchRepo('https://github.com/a/missing')).toEqual({ status: 'not_found' });

    fetchImpl.mockResolvedValueOnce(
      mockResponse({ status: 403, headers: { 'x-ratelimit-remaining': '50' } })
    );
    expect(await client.fetchRepo('https://github.com/a/forbidden')).toEqual({
      status: 'not_found',
    });

    fetchImpl.mockResolvedValueOnce(mockResponse({ body: { private: true } }));
    expect(await client.fetchRepo('https://github.com/a/secret')).toEqual({ status: 'not_found' });
  });

  it('mengembalikan unavailable saat rate-limit, 5xx, atau error jaringan', async () => {
    const fetchImpl = jest.fn();
    const client = new FetchGitHubRepoClient({ fetchImpl });

    fetchImpl.mockResolvedValueOnce(mockResponse({ status: 429 }));
    expect((await client.fetchRepo('https://github.com/a/b')).status).toBe('unavailable');

    fetchImpl.mockResolvedValueOnce(
      mockResponse({ status: 403, headers: { 'x-ratelimit-remaining': '0' } })
    );
    expect((await client.fetchRepo('https://github.com/a/b')).status).toBe('unavailable');

    fetchImpl.mockResolvedValueOnce(mockResponse({ status: 502 }));
    expect((await client.fetchRepo('https://github.com/a/b')).status).toBe('unavailable');

    fetchImpl.mockRejectedValueOnce(new Error('network down'));
    expect(await client.fetchRepo('https://github.com/a/b')).toEqual({
      status: 'unavailable',
      reason: 'network down',
    });
  });
});
