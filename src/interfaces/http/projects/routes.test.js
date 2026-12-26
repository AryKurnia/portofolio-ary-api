jest.mock('../../../infrastructure/container', () =>
  require('../../../../test/helpers/http').createContainerMock()
);

const container = require('../../../infrastructure/container');
const { createServer } = require('../../../server');
const { authHeader } = require('../../../../test/helpers/http');

describe('HTTP routes /api/v1/admin/projects', () => {
  let server;
  const project = {
    id: 1,
    title: 'FitAI',
    description: 'x',
    imageMediaId: 7,
    images: [],
    role: 'Full-stack',
    team: 'solo',
    techStack: ['Node.js'],
    linkUrl: 'https://fit.ai',
    repoUrl: 'https://github.com/AryKurnia/fit-ai',
    repo: {
      language: 'TypeScript',
      stars: 12,
      license: 'MIT',
      archived: false,
      syncedAt: '2026-12-26T00:00:00.000Z',
    },
    showButton: true,
    isPublished: true,
    sortOrder: 1,
    createdAt: new Date('2026-11-11T00:00:00Z'),
    updatedAt: new Date('2026-11-11T00:00:00Z'),
  };
  const inject = (method, url, payload) =>
    server.inject({ method, url: `/api/v1/admin${url}`, headers: authHeader(), payload });

  beforeAll(async () => {
    server = await createServer();
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  it('GET memakai default page=1, limit=12, type=all dan mengembalikan snake_case', async () => {
    container.listProjects.execute.mockResolvedValue({
      data: [project],
      meta: { page: 1, limit: 12, total: 1 },
    });
    const response = await inject('GET', '/projects');
    expect(container.listProjects.execute).toHaveBeenCalledWith({
      page: 1,
      limit: 12,
      type: 'all',
    });
    expect(response.result.data[0]).toEqual(
      expect.objectContaining({
        image_id: 7,
        images: [],
        role: 'Full-stack',
        team: 'solo',
        tech_stack: ['Node.js'],
        link_url: 'https://fit.ai',
        repo_url: 'https://github.com/AryKurnia/fit-ai',
        repo: expect.objectContaining({
          language: 'TypeScript',
          stars: 12,
          license: 'MIT',
          archived: false,
          synced_at: '2026-12-26T00:00:00.000Z',
        }),
        show_button: true,
        is_published: true,
      })
    );
  });

  it('GET meneruskan type=open-source dan menolak nilai type tidak valid', async () => {
    container.listProjects.execute.mockResolvedValue({
      data: [project],
      meta: { page: 1, limit: 12, total: 1 },
    });
    await inject('GET', '/projects?type=open-source');
    expect(container.listProjects.execute).toHaveBeenCalledWith({
      page: 1,
      limit: 12,
      type: 'open-source',
    });
    expect((await inject('GET', '/projects?type=invalid')).statusCode).toBe(400);
  });

  it('GET menolak limit di atas 50', async () => {
    expect((await inject('GET', '/projects?limit=51')).statusCode).toBe(400);
  });

  it('POST menerjemahkan payload lengkap ke camelCase', async () => {
    container.createProject.execute.mockResolvedValue(project);
    const response = await inject('POST', '/projects', {
      title: 'FitAI',
      description: 'x',
      image_ids: [7, 8],
      role: 'Backend',
      team: 'team',
      tech_stack: ['Node.js', 'MariaDB'],
      repo_url: 'https://github.com/AryKurnia/fit-ai',
    });
    expect(response.statusCode).toBe(201);
    expect(container.createProject.execute).toHaveBeenCalledWith({
      title: 'FitAI',
      description: 'x',
      imageMediaId: undefined,
      imageMediaIds: [7, 8],
      role: 'Backend',
      team: 'team',
      techStack: ['Node.js', 'MariaDB'],
      linkUrl: undefined,
      repoUrl: 'https://github.com/AryKurnia/fit-ai',
      showButton: undefined,
      isPublished: undefined,
    });
  });

  it.each([
    ['image_ids > 10', { image_ids: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] }],
    ['image_ids duplikat', { image_ids: [1, 1] }],
    ['team di luar enum', { team: 'duo' }],
    ['tech_stack berisi HTML', { tech_stack: ['<b>JS</b>'] }],
    ['repo_url bukan https', { repo_url: 'http://github.com/a/b' }],
  ])('POST menolak %s', async (_label, extra) => {
    const response = await inject('POST', '/projects', { title: 'a', description: 'b', ...extra });
    expect(response.statusCode).toBe(400);
    expect(container.createProject.execute).not.toHaveBeenCalled();
  });

  it.each([
    ['http:', 'http://fit.ai'],
    ['javascript:', 'javascript:alert(1)'],
  ])('POST menolak link_url dengan skema %s', async (_label, linkUrl) => {
    const response = await inject('POST', '/projects', {
      title: 'a',
      description: 'b',
      link_url: linkUrl,
    });
    expect(response.statusCode).toBe(400);
    expect(response.result.error.details[0].field).toBe('link_url');
  });

  it('PATCH /projects/reorder tidak tertangkap sebagai /projects/{id}', async () => {
    container.reorderProjects.execute.mockResolvedValue(undefined);
    const response = await inject('PATCH', '/projects/reorder', { ids: [2, 1] });
    expect(response.statusCode).toBe(204);
    expect(container.reorderProjects.execute).toHaveBeenCalledWith([2, 1]);
    expect(container.updateProject.execute).not.toHaveBeenCalled();
  });

  it('PATCH /projects/{id} menolak payload kosong', async () => {
    expect((await inject('PATCH', '/projects/1', {})).statusCode).toBe(400);
  });

  it('butuh token admin', async () => {
    const response = await server.inject({ method: 'GET', url: '/api/v1/admin/projects' });
    expect(response.statusCode).toBe(401);
  });
});
