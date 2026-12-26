const ListProjects = require('./ListProjects');
const GetProject = require('./GetProject');
const CreateProject = require('./CreateProject');
const UpdateProject = require('./UpdateProject');
const DeleteProject = require('./DeleteProject');
const ReorderProjects = require('./ReorderProjects');
const SyncProjectRepos = require('./SyncProjectRepos');
const Project = require('../../entities/Project');
const NotFoundError = require('../../exceptions/NotFoundError');
const ValidationError = require('../../exceptions/ValidationError');

const repoInfo = {
  language: 'TypeScript',
  stars: 12,
  license: 'MIT',
  archived: false,
  syncedAt: '2026-12-26T00:00:00.000Z',
};

const existing = new Project({
  id: 1,
  title: 'FitAI',
  description: 'x',
  imageMediaId: 7,
  imageMediaIds: [7, 8],
  role: 'Full-stack',
  team: 'solo',
  techStack: ['Node.js', 'MariaDB'],
  linkUrl: 'https://fit.ai',
  repoUrl: 'https://github.com/AryKurnia/fit-ai',
  repo: repoInfo,
  sortOrder: 1,
});

const createDeps = ({
  project = existing,
  media = { id: 7, kind: 'project_image' },
  repoResult = { status: 'ok', repo: repoInfo },
} = {}) => ({
  projectRepository: {
    findAll: jest
      .fn()
      .mockResolvedValue({ data: [project], meta: { page: 1, limit: 12, total: 1 } }),
    findAllIds: jest.fn().mockResolvedValue([1, 2, 3]),
    findAllWithRepo: jest.fn().mockResolvedValue([project]),
    findById: jest.fn().mockResolvedValue(project),
    create: jest.fn().mockImplementation(async (p) => ({ ...p, id: 9 })),
    update: jest.fn().mockImplementation(async (id, p) => ({ ...p, id })),
    updateRepoInfo: jest.fn().mockResolvedValue(undefined),
    delete: jest.fn().mockResolvedValue(undefined),
    reorder: jest.fn().mockResolvedValue(undefined),
  },
  mediaRepository: { findById: jest.fn().mockResolvedValue(media) },
  githubRepoClient: { fetchRepo: jest.fn().mockResolvedValue(repoResult) },
  logger: { warn: jest.fn() },
});
const createUseCase = (d) =>
  new CreateProject(d.projectRepository, d.mediaRepository, d.githubRepoClient, d.logger);
const updateUseCase = (d) =>
  new UpdateProject(d.projectRepository, d.mediaRepository, d.githubRepoClient, d.logger);
const detailsOf = (promise) => promise.catch((error) => error.details.map((d) => d.field));

describe('ListProjects use-case', () => {
  it('memakai page=1 dan limit=12 secara default', async () => {
    const d = createDeps();
    await new ListProjects(d.projectRepository).execute();
    expect(d.projectRepository.findAll).toHaveBeenCalledWith({ page: 1, limit: 12 });
  });

  it('meneruskan filter type=open-source sebagai openSourceOnly', async () => {
    const d = createDeps();
    await new ListProjects(d.projectRepository).execute({ page: 2, limit: 6, type: 'open-source' });
    expect(d.projectRepository.findAll).toHaveBeenCalledWith({
      page: 2,
      limit: 6,
      openSourceOnly: true,
    });
  });

  it('meneruskan error kalau findAll gagal', async () => {
    const d = createDeps();
    d.projectRepository.findAll.mockRejectedValue(new Error('DB error'));
    await expect(new ListProjects(d.projectRepository).execute()).rejects.toThrow('DB error');
  });
});

describe('GetProject use-case', () => {
  it('mengembalikan project', async () => {
    await expect(new GetProject(createDeps().projectRepository).execute(1)).resolves.toBe(existing);
  });

  it('melempar NotFoundError kalau project tidak ada', async () => {
    const d = createDeps({ project: null });
    await expect(new GetProject(d.projectRepository).execute(9)).rejects.toThrow(NotFoundError);
  });

  it('meneruskan error kalau findById gagal', async () => {
    const d = createDeps();
    d.projectRepository.findById.mockRejectedValue(new Error('DB error'));
    await expect(new GetProject(d.projectRepository).execute(1)).rejects.toThrow('DB error');
  });
});

describe('CreateProject use-case', () => {
  const input = {
    title: 'Baru',
    description: 'Deskripsi',
    imageMediaId: 7,
    linkUrl: 'https://x.dev',
  };

  it('membuat project terbit dengan tombol aktif karena ada link', async () => {
    const d = createDeps();
    await createUseCase(d).execute(input);
    expect(d.mediaRepository.findById).toHaveBeenCalledWith(7);
    expect(d.githubRepoClient.fetchRepo).not.toHaveBeenCalled();
    expect(d.projectRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Baru',
        imageMediaId: 7,
        imageMediaIds: [7],
        showButton: true,
        isPublished: true,
      })
    );
  });

  it('menerima galeri image_ids, detail role/team/tech_stack, dan menyinkronkan repo_url', async () => {
    const d = createDeps();
    await createUseCase(d).execute({
      title: 'OSS',
      description: 'API',
      imageMediaIds: [7, 8],
      role: 'Backend',
      team: 'team',
      techStack: ['Node.js', 'Hapi'],
      repoUrl: 'https://github.com/AryKurnia/oss',
    });
    expect(d.mediaRepository.findById).toHaveBeenCalledWith(7);
    expect(d.mediaRepository.findById).toHaveBeenCalledWith(8);
    expect(d.githubRepoClient.fetchRepo).toHaveBeenCalledWith('https://github.com/AryKurnia/oss');
    expect(d.projectRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        imageMediaId: 7,
        imageMediaIds: [7, 8],
        role: 'Backend',
        team: 'team',
        techStack: ['Node.js', 'Hapi'],
        repoUrl: 'https://github.com/AryKurnia/oss',
        repo: repoInfo,
      })
    );
  });

  it('menolak repo_url yang tidak ditemukan atau privat dengan pesan desain', async () => {
    const d = createDeps({ repoResult: { status: 'not_found' } });
    const error = await createUseCase(d)
      .execute({ ...input, repoUrl: 'https://github.com/a/private' })
      .catch((e) => e);
    expect(error).toBeInstanceOf(ValidationError);
    expect(error.details).toEqual([
      { field: 'repo_url', message: 'Repository not found or private.' },
    ]);
    expect(d.projectRepository.create).not.toHaveBeenCalled();
  });

  it('tetap menyimpan project dengan repo null + log warning bila GitHub unavailable', async () => {
    const d = createDeps({ repoResult: { status: 'unavailable', reason: 'rate limited' } });
    await createUseCase(d).execute({ ...input, repoUrl: 'https://github.com/a/b' });
    expect(d.logger.warn).toHaveBeenCalled();
    expect(d.projectRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ repoUrl: 'https://github.com/a/b', repo: null })
    );
  });

  it('menolak gambar yang tidak ada di tabel media', async () => {
    const d = createDeps({ media: null });
    await expect(detailsOf(createUseCase(d).execute(input))).resolves.toEqual(['image_id']);
    expect(d.projectRepository.create).not.toHaveBeenCalled();
  });

  it('melaporkan error galeri pada field image_ids', async () => {
    const d = createDeps({ media: null });
    await expect(
      detailsOf(createUseCase(d).execute({ ...input, imageMediaId: undefined, imageMediaIds: [7] }))
    ).resolves.toEqual(['image_ids']);
  });

  it('menolak media berjenis lain (mis. foto profil) sebagai gambar project', async () => {
    const d = createDeps({ media: { id: 7, kind: 'profile_photo' } });
    await expect(detailsOf(createUseCase(d).execute(input))).resolves.toEqual(['image_id']);
  });

  it('menolak project terbit tanpa gambar, tanpa mengecek tabel media atau GitHub', async () => {
    const d = createDeps();
    const result = createUseCase(d).execute({
      ...input,
      imageMediaId: undefined,
      repoUrl: 'https://github.com/a/b',
    });
    await expect(result).rejects.toThrow(ValidationError);
    expect(d.mediaRepository.findById).not.toHaveBeenCalled();
    expect(d.githubRepoClient.fetchRepo).not.toHaveBeenCalled();
  });

  it('menerima draf tanpa gambar dan tanpa link', async () => {
    const d = createDeps();
    await createUseCase(d).execute({ title: 'Draf', description: 'x', isPublished: false });
    expect(d.projectRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({ isPublished: false, showButton: false, imageMediaId: null })
    );
  });
});

describe('UpdateProject use-case', () => {
  it('hanya mengubah field yang dikirim tanpa memanggil ulang GitHub bila repoUrl tidak berubah', async () => {
    const d = createDeps();
    await updateUseCase(d).execute(1, { title: 'FitAI Coach' });
    expect(d.githubRepoClient.fetchRepo).not.toHaveBeenCalled();
    expect(d.projectRepository.update).toHaveBeenCalledWith(
      1,
      expect.objectContaining({
        title: 'FitAI Coach',
        linkUrl: 'https://fit.ai',
        imageMediaId: 7,
        imageMediaIds: [7, 8],
        repo: repoInfo,
        sortOrder: 1,
      })
    );
  });

  it('mengganti cover via image_id tetap menjaga sisa galeri', async () => {
    const d = createDeps();
    await updateUseCase(d).execute(1, { imageMediaId: 9 });
    expect(d.projectRepository.update).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ imageMediaId: 9, imageMediaIds: [9, 7, 8] })
    );
  });

  it('menghapus repo_url dengan null juga mengosongkan repo tanpa panggil GitHub', async () => {
    const d = createDeps();
    await updateUseCase(d).execute(1, { repoUrl: null });
    expect(d.githubRepoClient.fetchRepo).not.toHaveBeenCalled();
    expect(d.projectRepository.update).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ repoUrl: null, repo: null })
    );
  });

  it('mengubah repo_url menyinkronkan ulang metadata GitHub', async () => {
    const freshRepo = { ...repoInfo, stars: 99 };
    const d = createDeps({ repoResult: { status: 'ok', repo: freshRepo } });
    await updateUseCase(d).execute(1, { repoUrl: 'https://github.com/AryKurnia/baru' });
    expect(d.githubRepoClient.fetchRepo).toHaveBeenCalledWith('https://github.com/AryKurnia/baru');
    expect(d.projectRepository.update).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ repoUrl: 'https://github.com/AryKurnia/baru', repo: freshRepo })
    );
  });

  it('mencoba sinkronisasi ulang bila repo_url sama tetapi metadata repo masih null', async () => {
    const d = createDeps({
      project: new Project({ ...existing, repo: null }),
      repoResult: { status: 'ok', repo: repoInfo },
    });
    await updateUseCase(d).execute(1, { repoUrl: existing.repoUrl });
    expect(d.githubRepoClient.fetchRepo).toHaveBeenCalledWith(existing.repoUrl);
    expect(d.projectRepository.update).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ repoUrl: existing.repoUrl, repo: repoInfo })
    );
  });

  it('menghapus link tanpa mematikan tombol ditolak (validasi data gabungan)', async () => {
    const d = createDeps();
    await expect(detailsOf(updateUseCase(d).execute(1, { linkUrl: null }))).resolves.toEqual([
      'show_button',
    ]);
    expect(d.projectRepository.update).not.toHaveBeenCalled();
  });

  it('sort_order tidak berubah walau dikirim di payload update', async () => {
    const d = createDeps();
    await updateUseCase(d).execute(1, { title: 'x', sortOrder: 99 });
    expect(d.projectRepository.update).toHaveBeenCalledWith(
      1,
      expect.objectContaining({ sortOrder: 1 })
    );
  });

  it('melempar NotFoundError kalau project tidak ada', async () => {
    const d = createDeps({ project: null });
    await expect(updateUseCase(d).execute(9, { title: 'x' })).rejects.toThrow(NotFoundError);
    expect(d.projectRepository.update).not.toHaveBeenCalled();
  });
});

describe('DeleteProject & ReorderProjects use-case', () => {
  it('menghapus project yang ada', async () => {
    const d = createDeps();
    await new DeleteProject(d.projectRepository).execute(1);
    expect(d.projectRepository.delete).toHaveBeenCalledWith(1);
  });

  it('melempar NotFoundError bila project tidak ada', async () => {
    const d = createDeps({ project: null });
    await expect(new DeleteProject(d.projectRepository).execute(9)).rejects.toThrow(NotFoundError);
    expect(d.projectRepository.delete).not.toHaveBeenCalled();
  });

  it('menyimpan urutan bila ids memuat semua project', async () => {
    const d = createDeps();
    await new ReorderProjects(d.projectRepository).execute([3, 1, 2]);
    expect(d.projectRepository.reorder).toHaveBeenCalledWith([3, 1, 2]);
  });

  it('menolak ids yang tidak lengkap', async () => {
    const d = createDeps();
    await expect(new ReorderProjects(d.projectRepository).execute([3, 1])).rejects.toThrow(
      ValidationError
    );
    expect(d.projectRepository.reorder).not.toHaveBeenCalled();
  });
});

describe('SyncProjectRepos use-case', () => {
  it('melewati repo yang masih fresh dan menyinkronkan yang stale atau null', async () => {
    const now = new Date('2026-12-26T12:00:00.000Z');
    const fresh = new Project({
      id: 1,
      title: 'Fresh',
      description: 'x',
      repoUrl: 'https://github.com/a/fresh',
      repo: { ...repoInfo, syncedAt: '2026-12-26T10:00:00.000Z' },
    });
    const stale = new Project({
      id: 2,
      title: 'Stale',
      description: 'x',
      repoUrl: 'https://github.com/a/stale',
      repo: { ...repoInfo, syncedAt: '2026-12-26T01:00:00.000Z' },
    });
    const missing = new Project({
      id: 3,
      title: 'Missing',
      description: 'x',
      repoUrl: 'https://github.com/a/missing',
      repo: null,
    });
    const d = createDeps();
    d.projectRepository.findAllWithRepo.mockResolvedValue([fresh, stale, missing]);
    d.githubRepoClient.fetchRepo
      .mockResolvedValueOnce({ status: 'ok', repo: repoInfo })
      .mockResolvedValueOnce({ status: 'unavailable', reason: 'timeout' });

    const summary = await new SyncProjectRepos({
      projectRepository: d.projectRepository,
      githubRepoClient: d.githubRepoClient,
      logger: d.logger,
      now: () => now,
    }).execute({ maxAgeHours: 6 });

    expect(summary).toEqual({ synced: 1, skipped: 1, failed: 1 });
    expect(d.projectRepository.updateRepoInfo).toHaveBeenCalledTimes(1);
    expect(d.projectRepository.updateRepoInfo).toHaveBeenCalledWith(2, repoInfo);
    expect(d.logger.warn).toHaveBeenCalledTimes(1);
  });
});
