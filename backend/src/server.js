const env = require('./config/env');
const { getDb, runMigrations } = require('./db/connection');
const { seedDatabase } = require('./db/seed');
const app = require('./app');

const db = getDb();
runMigrations(db);
seedDatabase(db);

app.listen(env.port, () => {
  console.log(`Localji API listening on http://localhost:${env.port}/api/v1/`);
});
