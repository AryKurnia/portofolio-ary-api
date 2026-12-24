// Dipakai oleh sequelize-cli (migrasi/seeder) dan src/infrastructure/db/sequelizeClient.js.
// Berkas env bisa dipilih lewat ENV_FILE (mis. `.env.dev` untuk `npm run start-dev`); default `.env`.
require('dotenv').config({ path: process.env.ENV_FILE || '.env', quiet: true });

const base = {
  username: process.env.DATABASE_USER,
  password: process.env.DATABASE_PASSWORD,
  host: process.env.DATABASE_HOST,
  dialect: 'mysql',
  seederStorage: 'sequelize',
};

module.exports = {
  development: {
    ...base,
    database: process.env.DATABASE_NAME,
  },
  test: {
    ...base,
    database: process.env.DATABASE_TEST_NAME,
  },
  production: {
    ...base,
    database: process.env.DATABASE_NAME,
  },
};
