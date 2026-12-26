// Meratakan tabel skills: category_id menjadi opsional (label internal admin),
// nama skill unik secara global, dan sort_order menjadi urutan tampil global.
module.exports = {
  async up(queryInterface, Sequelize) {
    const [duplicates] = await queryInterface.sequelize.query(
      'SELECT name FROM skills GROUP BY name HAVING COUNT(*) > 1'
    );
    if (duplicates.length > 0) {
      const names = duplicates.map((row) => row.name).join(', ');
      throw new Error(
        `Tidak bisa memasang index unik global pada skills.name karena ada nama duplikat: ${names}`
      );
    }

    // Normalkan sort_order global 1..N sesuai urutan kategori → skill sebelumnya.
    const [rows] = await queryInterface.sequelize.query(
      `SELECT s.id
       FROM skills s
       LEFT JOIN skill_categories sc ON sc.id = s.category_id
       ORDER BY COALESCE(sc.sort_order, 2147483647), s.category_id, s.sort_order, s.id`
    );
    for (const [index, row] of rows.entries()) {
      await queryInterface.sequelize.query('UPDATE skills SET sort_order = ? WHERE id = ?', {
        replacements: [index + 1, row.id],
      });
    }

    // FK category_id dilepas lebih dulu agar index unik lama bisa dihapus di MariaDB.
    const [foreignKeys] = await queryInterface.sequelize.query(
      `SELECT CONSTRAINT_NAME AS name FROM information_schema.KEY_COLUMN_USAGE
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'skills' AND COLUMN_NAME = 'category_id'
         AND REFERENCED_TABLE_NAME IS NOT NULL`
    );
    for (const { name } of foreignKeys) {
      await queryInterface.removeConstraint('skills', name);
    }

    await queryInterface.removeIndex('skills', 'skills_category_sort');
    await queryInterface.removeIndex('skills', 'skills_category_name_unique');

    await queryInterface.changeColumn('skills', 'category_id', {
      type: Sequelize.INTEGER,
      allowNull: true,
    });

    await queryInterface.addIndex('skills', ['category_id'], {
      name: 'skills_category_id_idx',
    });
    await queryInterface.addConstraint('skills', {
      fields: ['category_id'],
      type: 'foreign key',
      name: 'fk_skills_category_id',
      references: { table: 'skill_categories', field: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    });

    await queryInterface.addIndex('skills', ['name'], {
      name: 'skills_name_unique',
      unique: true,
    });
    await queryInterface.addIndex('skills', ['is_published', 'sort_order'], {
      name: 'skills_sort_order_idx',
    });
  },

  async down(queryInterface, Sequelize) {
    const [[{ nullCount }]] = await queryInterface.sequelize.query(
      'SELECT COUNT(*) AS nullCount FROM skills WHERE category_id IS NULL'
    );
    if (Number(nullCount) > 0) {
      const [[firstCategory]] = await queryInterface.sequelize.query(
        'SELECT id FROM skill_categories ORDER BY sort_order, id LIMIT 1'
      );
      if (!firstCategory) {
        throw new Error(
          'Tidak bisa mengembalikan skills.category_id ke NOT NULL karena ada skill tanpa kategori dan tabel skill_categories kosong.'
        );
      }
      await queryInterface.sequelize.query(
        'UPDATE skills SET category_id = ? WHERE category_id IS NULL',
        { replacements: [firstCategory.id] }
      );
    }

    const [foreignKeys] = await queryInterface.sequelize.query(
      `SELECT CONSTRAINT_NAME AS name FROM information_schema.KEY_COLUMN_USAGE
       WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'skills' AND COLUMN_NAME = 'category_id'
         AND REFERENCED_TABLE_NAME IS NOT NULL`
    );
    for (const { name } of foreignKeys) {
      await queryInterface.removeConstraint('skills', name);
    }

    await queryInterface.removeIndex('skills', 'skills_sort_order_idx');
    await queryInterface.removeIndex('skills', 'skills_name_unique');
    await queryInterface.removeIndex('skills', 'skills_category_id_idx');

    await queryInterface.changeColumn('skills', 'category_id', {
      type: Sequelize.INTEGER,
      allowNull: false,
    });

    await queryInterface.addIndex('skills', ['category_id', 'name'], {
      name: 'skills_category_name_unique',
      unique: true,
    });
    await queryInterface.addIndex('skills', ['category_id', 'sort_order'], {
      name: 'skills_category_sort',
    });
    await queryInterface.addConstraint('skills', {
      fields: ['category_id'],
      type: 'foreign key',
      name: 'fk_skills_category_id',
      references: { table: 'skill_categories', field: 'id' },
      onDelete: 'RESTRICT',
      onUpdate: 'CASCADE',
    });
  },
};
