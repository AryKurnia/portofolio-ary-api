// Event analitik pengunjung anonim (100% cookieless & non-PII).
// Tidak menyimpan IP mentah, User-Agent mentah, cookie, atau data pribadi apa pun.
const TABLE_OPTIONS = { charset: 'utf8mb4', collate: 'utf8mb4_uca1400_ai_ci' };

module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable(
      'analytics_events',
      {
        id: { type: Sequelize.BIGINT.UNSIGNED, primaryKey: true, autoIncrement: true },
        event_date: { type: Sequelize.DATEONLY, allowNull: false },
        visitor_hash: { type: Sequelize.CHAR(32), allowNull: false },
        type: {
          type: Sequelize.ENUM(
            'page_view',
            'project_visit',
            'project_source',
            'project_archive',
            'contact_email',
            'contact_social'
          ),
          allowNull: false,
        },
        path: { type: Sequelize.STRING(200), allowNull: false },
        project_id: {
          type: Sequelize.INTEGER,
          allowNull: true,
          references: { model: 'projects', key: 'id' },
          onDelete: 'SET NULL',
        },
        target: { type: Sequelize.STRING(60), allowNull: true },
        referrer_host: { type: Sequelize.STRING(255), allowNull: true },
        device: { type: Sequelize.ENUM('desktop', 'mobile', 'tablet'), allowNull: false },
        browser: { type: Sequelize.STRING(40), allowNull: false },
        country_code: { type: Sequelize.CHAR(2), allowNull: true },
        created_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
        },
      },
      TABLE_OPTIONS
    );

    await queryInterface.addIndex('analytics_events', ['event_date', 'type'], {
      name: 'analytics_events_date_type_idx',
    });
    await queryInterface.addIndex('analytics_events', ['event_date', 'visitor_hash'], {
      name: 'analytics_events_date_visitor_idx',
    });
    await queryInterface.addIndex('analytics_events', ['project_id'], {
      name: 'analytics_events_project_idx',
    });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('analytics_events');
  },
};
