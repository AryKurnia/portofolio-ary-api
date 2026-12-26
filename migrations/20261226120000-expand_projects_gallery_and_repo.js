// Memperluas tabel projects untuk galeri gambar terurut, detail viewer (role, team, tech_stack),
// dan metadata repositori open source (repo_url, repo_info).
const TABLE_OPTIONS = { charset: 'utf8mb4', collate: 'utf8mb4_uca1400_ai_ci' };

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('projects', 'role', {
      type: Sequelize.STRING(60),
      allowNull: true,
      after: 'image_media_id',
    });
    await queryInterface.addColumn('projects', 'team', {
      type: Sequelize.ENUM('solo', 'team'),
      allowNull: true,
      after: 'role',
    });
    await queryInterface.addColumn('projects', 'tech_stack', {
      type: Sequelize.JSON,
      allowNull: true,
      after: 'team',
    });
    await queryInterface.addColumn('projects', 'repo_url', {
      type: Sequelize.STRING(2048),
      allowNull: true,
      after: 'link_url',
    });
    await queryInterface.addColumn('projects', 'repo_info', {
      type: Sequelize.JSON,
      allowNull: true,
      after: 'repo_url',
    });

    await queryInterface.createTable(
      'project_images',
      {
        project_id: {
          type: Sequelize.INTEGER,
          allowNull: false,
          primaryKey: true,
          references: { model: 'projects', key: 'id' },
          onDelete: 'CASCADE',
        },
        media_id: {
          type: Sequelize.INTEGER,
          allowNull: false,
          primaryKey: true,
          references: { model: 'media', key: 'id' },
          onDelete: 'CASCADE',
        },
        sort_order: { type: Sequelize.INTEGER, allowNull: false, defaultValue: 0 },
      },
      TABLE_OPTIONS
    );
    await queryInterface.addIndex('project_images', ['project_id', 'sort_order'], {
      name: 'project_images_project_sort_idx',
    });

    // Salin cover lama ke tabel galeri agar data eksisting tetap konsisten.
    await queryInterface.sequelize.query(
      'INSERT INTO project_images (project_id, media_id, sort_order) ' +
        'SELECT id, image_media_id, 1 FROM projects WHERE image_media_id IS NOT NULL'
    );
  },

  async down(queryInterface) {
    await queryInterface.dropTable('project_images');
    await queryInterface.removeColumn('projects', 'repo_info');
    await queryInterface.removeColumn('projects', 'repo_url');
    await queryInterface.removeColumn('projects', 'tech_stack');
    await queryInterface.removeColumn('projects', 'team');
    await queryInterface.removeColumn('projects', 'role');
  },
};
