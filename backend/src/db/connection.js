const fs = require('fs');
const path = require('path');
const { DatabaseSync } = require('node:sqlite');
const env = require('../config/env');

let dbInstance = null;

function getDb(customPath) {
  if (dbInstance && !customPath) {
    return dbInstance;
  }
  const targetPath = customPath || env.sqliteDbPath;
  if (targetPath !== ':memory:') {
    fs.mkdirSync(path.dirname(targetPath), { recursive: true });
  }
  const db = new DatabaseSync(targetPath);
  db.exec('PRAGMA foreign_keys = ON;');
  if (targetPath !== ':memory:') {
    db.exec('PRAGMA journal_mode = WAL;');
  }
  if (!customPath) {
    dbInstance = db;
  }
  return db;
}

function setDbForTest(db) {
  dbInstance = db;
}

function runMigrations(db = getDb()) {
  const schemaPath = path.resolve(__dirname, './schema.sql');
  const sql = fs.readFileSync(schemaPath, 'utf8');
  db.exec(sql);
}

function withTransaction(fn, db = getDb()) {
  db.exec('BEGIN IMMEDIATE;');
  try {
    const result = fn(db);
    db.exec('COMMIT;');
    return result;
  } catch (err) {
    try {
      db.exec('ROLLBACK;');
    } catch (_rollbackErr) {
      // Ignore rollback error if transaction was not active
    }
    throw err;
  }
}

module.exports = {
  getDb,
  setDbForTest,
  runMigrations,
  withTransaction,
};
