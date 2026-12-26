const Project = require('./Project');

describe('Project', () => {
  const base = { title: 'FitAI', description: 'x', imageMediaId: 1 };

  it('default show_button mengikuti ada/tidaknya link', () => {
    expect(new Project({ ...base, linkUrl: 'https://x.dev' }).showButton).toBe(true);
    expect(new Project({ ...base }).showButton).toBe(false);
  });

  it('default is_published true, sort_order 0, dan field detail baru', () => {
    const project = new Project(base);
    expect(project.isPublished).toBe(true);
    expect(project.sortOrder).toBe(0);
    expect(project.imageMediaIds).toEqual([1]);
    expect(project.images).toEqual([]);
    expect(project.role).toBeNull();
    expect(project.team).toBeNull();
    expect(project.techStack).toEqual([]);
    expect(project.repoUrl).toBeNull();
    expect(project.repo).toBeNull();
  });

  it('menyelaraskan imageMediaId dari indeks 0 imageMediaIds', () => {
    const project = new Project({ title: 'A', description: 'B', imageMediaIds: [5, 8] });
    expect(project.imageMediaId).toBe(5);
    expect(project.imageMediaIds).toEqual([5, 8]);

    const empty = new Project({ title: 'A', description: 'B', imageMediaIds: [] });
    expect(empty.imageMediaId).toBeNull();
    expect(empty.imageMediaIds).toEqual([]);
  });

  it('valid bila terbit dengan gambar dan tombol punya link', () => {
    expect(new Project({ ...base, linkUrl: 'https://x.dev' }).validate()).toEqual([]);
  });

  it('show_button=true tanpa link tidak valid', () => {
    const errors = new Project({ ...base, showButton: true }).validate();
    expect(errors.map((e) => e.field)).toEqual(['show_button']);
  });

  it('project terbit tanpa gambar tidak valid, draf tanpa gambar valid', () => {
    expect(new Project({ title: 'a', description: 'b' }).validate().map((e) => e.field)).toEqual([
      'image_id',
    ]);
    expect(new Project({ title: 'a', description: 'b', isPublished: false }).validate()).toEqual(
      []
    );
  });
});
