const { sequelize, assertTestDatabase, query } = require('./db');
const MariaDBSkillCategoryRepository = require('../../src/repositories/mariadb/MariaDBSkillCategoryRepository');
const MariaDBProjectRepository = require('../../src/repositories/mariadb/MariaDBProjectRepository');
const MariaDBMediaRepository = require('../../src/repositories/mariadb/MariaDBMediaRepository');
const SkillCategory = require('../../src/entities/SkillCategory');
const Project = require('../../src/entities/Project');

describe('Repository skill categories & projects (MariaDB tes)', () => {
  const categories = new MariaDBSkillCategoryRepository();
  const projects = new MariaDBProjectRepository();
  const media = new MariaDBMediaRepository();
  const PREFIX = '[it] ';
  let mediaId;

  const cleanup = async () => {
    await query('DELETE FROM projects WHERE title LIKE ?', [`${PREFIX}%`]);
    await query('DELETE FROM skill_categories WHERE name LIKE ?', [`${PREFIX}%`]);
    await query('DELETE FROM media WHERE object_key LIKE ?', ['it/%']);
  };

  beforeAll(async () => {
    await assertTestDatabase();
    await cleanup();
    await query(
      "INSERT INTO media (kind, object_key, mime, size_bytes) VALUES ('project_image', 'it/gambar.webp', 'image/webp', 1234)"
    );
    [{ id: mediaId }] = await query("SELECT id FROM media WHERE object_key = 'it/gambar.webp'");
  });

  afterAll(async () => {
    await cleanup();
    await sequelize.close();
  });

  it('kategori: create, findByName, update nama, reorder, delete', async () => {
    const a = await categories.create(new SkillCategory({ name: `${PREFIX}A`, sortOrder: 90 }));
    const b = await categories.create(new SkillCategory({ name: `${PREFIX}B`, sortOrder: 91 }));
    expect((await categories.findByName(`${PREFIX}A`)).id).toBe(a.id);

    const renamed = await categories.update(a.id, new SkillCategory({ ...a, name: `${PREFIX}A2` }));
    expect(renamed.name).toBe(`${PREFIX}A2`);

    await categories.reorder([b.id, a.id]);
    expect((await categories.findById(b.id)).sortOrder).toBe(1);
    expect((await categories.findById(a.id)).sortOrder).toBe(2);

    await categories.delete(a.id);
    expect(await categories.findById(a.id)).toBeNull();
  });

  it('kategori: nama duplikat ditolak database', async () => {
    await categories.create(new SkillCategory({ name: `${PREFIX}Dup` }));
    await expect(categories.create(new SkillCategory({ name: `${PREFIX}Dup` }))).rejects.toThrow();
  });

  it('project: menyimpan boolean dan referensi media, lalu membacanya kembali', async () => {
    const created = await projects.create(
      new Project({
        title: `${PREFIX}Terbit`,
        description: 'x',
        imageMediaId: mediaId,
        role: 'Backend',
        team: 'solo',
        techStack: ['Node.js', 'MariaDB'],
        linkUrl: 'https://x.dev',
        repoUrl: 'https://github.com/AryKurnia/terbit',
        repo: {
          language: 'JavaScript',
          stars: 5,
          license: 'MIT',
          archived: false,
          syncedAt: '2026-12-26T00:00:00.000Z',
        },
      })
    );
    expect(created).toEqual(
      expect.objectContaining({
        imageMediaId: mediaId,
        imageMediaIds: [mediaId],
        role: 'Backend',
        team: 'solo',
        techStack: ['Node.js', 'MariaDB'],
        repoUrl: 'https://github.com/AryKurnia/terbit',
        repo: expect.objectContaining({ language: 'JavaScript', stars: 5, license: 'MIT' }),
        showButton: true,
        isPublished: true,
        sortOrder: 0,
      })
    );
    expect(created.images.map((m) => m.id)).toEqual([mediaId]);
    expect((await media.findById(mediaId)).objectKey).toBe('it/gambar.webp');
  });

  it('project: galeri multi-gambar berurutan, filter open-source, dan lindungi media galeri', async () => {
    await query(
      "INSERT INTO media (kind, object_key, mime, size_bytes) VALUES ('project_image', 'it/gal-1.webp', 'image/webp', 1), ('project_image', 'it/gal-2.webp', 'image/webp', 1)"
    );
    const [{ id: g1 }] = await query("SELECT id FROM media WHERE object_key = 'it/gal-1.webp'");
    const [{ id: g2 }] = await query("SELECT id FROM media WHERE object_key = 'it/gal-2.webp'");

    const created = await projects.create(
      new Project({
        title: `${PREFIX}Galeri`,
        description: 'x',
        imageMediaIds: [g1, g2],
        repoUrl: 'https://github.com/AryKurnia/galeri',
      })
    );
    expect(created.images.map((m) => m.id)).toEqual([g1, g2]);
    expect(await media.isReferenced(g2)).toBe(true);

    const updated = await projects.update(
      created.id,
      new Project({ ...created, imageMediaId: g2, imageMediaIds: [g2, g1] })
    );
    expect(updated.imageMediaId).toBe(g2);
    expect(updated.images.map((m) => m.id)).toEqual([g2, g1]);

    const oss = await projects.findAll({ openSourceOnly: true, limit: 50 });
    expect(oss.data.map((p) => p.id)).toContain(created.id);
    expect(oss.data.every((p) => p.repoUrl !== null)).toBe(true);

    const withRepo = await projects.findAllWithRepo();
    expect(withRepo.map((p) => p.id)).toContain(created.id);

    const newRepo = {
      language: 'TypeScript',
      stars: 42,
      license: 'ISC',
      archived: false,
      syncedAt: '2026-12-26T05:00:00.000Z',
    };
    await projects.updateRepoInfo(created.id, newRepo);
    expect((await projects.findById(created.id)).repo).toEqual(newRepo);
  });

  it('project: findAll mengurutkan sort_order ASC lalu terbaru dulu, dengan paginasi', async () => {
    const draft = (title, sortOrder) =>
      projects.create(
        new Project({ title: `${PREFIX}${title}`, description: 'x', isPublished: false, sortOrder })
      );
    await draft('Urut-2', -2);
    await draft('Urut-1-lama', -3);
    await draft('Urut-1-baru', -3);

    const { data, meta } = await projects.findAll({ page: 1, limit: 3 });

    expect(data.map((p) => p.title)).toEqual([
      `${PREFIX}Urut-1-baru`,
      `${PREFIX}Urut-1-lama`,
      `${PREFIX}Urut-2`,
    ]);
    expect(meta).toEqual(expect.objectContaining({ page: 1, limit: 3 }));
    expect(meta.total).toBeGreaterThanOrEqual(3);
  });

  it('project: reorder dan findAllIds', async () => {
    const one = await projects.create(
      new Project({ title: `${PREFIX}R1`, description: 'x', isPublished: false })
    );
    const two = await projects.create(
      new Project({ title: `${PREFIX}R2`, description: 'x', isPublished: false })
    );

    await projects.reorder([two.id, one.id]);

    expect((await projects.findById(two.id)).sortOrder).toBe(1);
    expect((await projects.findById(one.id)).sortOrder).toBe(2);
    expect(await projects.findAllIds()).toEqual(expect.arrayContaining([one.id, two.id]));
  });

  it('media: isReferenced membedakan media yang dipakai project dan yang tidak', async () => {
    await query(
      "INSERT INTO media (kind, object_key, mime, size_bytes) VALUES ('project_image', 'it/ref-a.webp', 'image/webp', 1), ('project_image', 'it/ref-b.webp', 'image/webp', 1)"
    );
    const [{ id: used }] = await query("SELECT id FROM media WHERE object_key = 'it/ref-a.webp'");
    const [{ id: unused }] = await query("SELECT id FROM media WHERE object_key = 'it/ref-b.webp'");
    await projects.create(
      new Project({ title: `${PREFIX}Ref`, description: 'x', imageMediaId: used })
    );

    expect(await media.isReferenced(used)).toBe(true);
    expect(await media.isReferenced(unused)).toBe(false);
    const orphanIds = (await media.findOrphans(new Date(Date.now() + 60_000))).map((m) => m.id);
    expect(orphanIds).toContain(unused);
    expect(orphanIds).not.toContain(used);
  });

  it('project: menghapus media mengosongkan image_media_id (ON DELETE SET NULL)', async () => {
    await query(
      "INSERT INTO media (kind, object_key, mime, size_bytes) VALUES ('project_image', 'it/hapus.webp', 'image/webp', 1)"
    );
    const [{ id }] = await query("SELECT id FROM media WHERE object_key = 'it/hapus.webp'");
    const created = await projects.create(
      new Project({ title: `${PREFIX}SetNull`, description: 'x', imageMediaId: id })
    );

    await query('DELETE FROM media WHERE id = ?', [id]);

    expect((await projects.findById(created.id)).imageMediaId).toBeNull();
  });
});
