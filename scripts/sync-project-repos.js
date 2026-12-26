// Menyegarkan cache metadata repo GitHub untuk project open source yang lebih tua dari
// PROJECT_REPO_CACHE_HOURS (default 6 jam). Jalankan terjadwal, mis. cron per 6 jam:
// `npm run projects:sync-repos`.
require('../src/assertNodeVersion');

const container = require('../src/infrastructure/container');
const sequelize = require('../src/infrastructure/db/sequelizeClient');
const logger = require('../src/infrastructure/logger');

const maxAgeHours = Number(process.env.PROJECT_REPO_CACHE_HOURS ?? 6);

container.syncProjectRepos
  .execute({ maxAgeHours })
  .then((summary) => logger.info({ ...summary, maxAgeHours }, 'Sinkronisasi repo GitHub selesai'))
  .catch((error) => {
    logger.error({ err: error }, 'Sinkronisasi repo GitHub gagal');
    process.exitCode = 1;
  })
  .finally(() => sequelize.close());
