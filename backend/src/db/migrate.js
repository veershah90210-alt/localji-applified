const { getDb, runMigrations } = require('./connection');

const db = getDb();
runMigrations(db);
console.log('Database migrations completed successfully.');
