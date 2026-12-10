/* eslint-disable no-console */
require('dotenv').config({ path: `${__dirname}/../.env.test` });
const { execSync } = require('child_process');

console.log(`Syncing test database schema at ${process.env.DATABASE_URL}...`);
execSync('npx prisma db push --skip-generate --accept-data-loss', {
  stdio: 'inherit',
  env: process.env,
});
