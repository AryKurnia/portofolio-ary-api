// Menambah kolom status bar hero (#home): role_badge dan location (opsional).
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.addColumn('profile', 'role_badge', {
      type: Sequelize.STRING(40),
      allowNull: true,
      after: 'tagline',
    });
    await queryInterface.addColumn('profile', 'location', {
      type: Sequelize.STRING(60),
      allowNull: true,
      after: 'role_badge',
    });
  },

  async down(queryInterface) {
    await queryInterface.removeColumn('profile', 'location');
    await queryInterface.removeColumn('profile', 'role_badge');
  },
};
