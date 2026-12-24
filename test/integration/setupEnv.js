// Hanya memaksa mode tes; kredensial database dibaca dotenv dari ENV_FILE
// (`npm run test:integration` → .env.dev), tidak ditimpa nilai palsu.
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
