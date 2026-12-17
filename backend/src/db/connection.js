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

  // Idempotent column migrations for existing databases
  const staffCols = db.prepare('PRAGMA table_info(merchant_staff)').all().map(c => c.name);
  if (!staffCols.includes('role_tier')) {
    db.exec("ALTER TABLE merchant_staff ADD COLUMN role_tier TEXT NOT NULL DEFAULT 'staff'");
    db.exec("UPDATE merchant_staff SET role_tier = CASE WHEN can_manage_campaigns = 1 THEN 'manager' ELSE 'staff' END");
  }
  if (!staffCols.includes('status')) {
    db.exec("ALTER TABLE merchant_staff ADD COLUMN status TEXT NOT NULL DEFAULT 'accepted'");
  }
  if (!staffCols.includes('invited_by_user_id')) {
    db.exec('ALTER TABLE merchant_staff ADD COLUMN invited_by_user_id INTEGER REFERENCES users(id) ON DELETE SET NULL');
  }
  if (!staffCols.includes('responded_at')) {
    db.exec('ALTER TABLE merchant_staff ADD COLUMN responded_at TEXT');
  }

  const userCols = db.prepare('PRAGMA table_info(users)').all().map(c => c.name);
  if (!userCols.includes('address')) {
    db.exec("ALTER TABLE users ADD COLUMN address TEXT NOT NULL DEFAULT ''");
  }
  if (!userCols.includes('bio')) {
    db.exec("ALTER TABLE users ADD COLUMN bio TEXT NOT NULL DEFAULT ''");
  }
  if (!userCols.includes('avatar_url')) {
    db.exec("ALTER TABLE users ADD COLUMN avatar_url TEXT NOT NULL DEFAULT ''");
  }

  const merchantCols = db.prepare('PRAGMA table_info(merchants)').all().map(c => c.name);
  if (!merchantCols.includes('opening_hours')) {
    db.exec("ALTER TABLE merchants ADD COLUMN opening_hours TEXT NOT NULL DEFAULT ''");
  }
  if (!merchantCols.includes('website')) {
    db.exec("ALTER TABLE merchants ADD COLUMN website TEXT NOT NULL DEFAULT ''");
  }
  if (!merchantCols.includes('highlights')) {
    db.exec("ALTER TABLE merchants ADD COLUMN highlights TEXT NOT NULL DEFAULT ''");
  }
  if (!merchantCols.includes('price_range')) {
    db.exec("ALTER TABLE merchants ADD COLUMN price_range TEXT NOT NULL DEFAULT ''");
  }
  if (!merchantCols.includes('landmark')) {
    db.exec("ALTER TABLE merchants ADD COLUMN landmark TEXT NOT NULL DEFAULT ''");
  }
  if (!merchantCols.includes('google_place_id')) {
    db.exec("ALTER TABLE merchants ADD COLUMN google_place_id TEXT NOT NULL DEFAULT ''");
  }
  if (!merchantCols.includes('address_source')) {
    db.exec("ALTER TABLE merchants ADD COLUMN address_source TEXT NOT NULL DEFAULT 'manual'");
  }

  // Idempotent migration from legacy category names to the new 8-category taxonomy
  const categoryRenames = [
    ['Fashion & Retail', 'Fashion', 'shirt-outline'],
    ['Groceries', 'Jewellery', 'diamond-outline'],
    ['Entertainment', 'Furniture', 'bed-outline'],
    ['Food & Dining', 'Restaurants', 'restaurant-outline'],
    ['Salon & Spa', 'Beauty', 'sparkles-outline'],
    ['Fitness & Gym', 'Fitness', 'barbell-outline'],
    ['Cafes & Bakery', 'Hotels', 'business-outline'],
    ['Electronics', 'Electronics', 'headset-outline'],
  ];
  const checkCatStmt = db.prepare('SELECT id FROM categories WHERE name = ?');
  const renameCatStmt = db.prepare('UPDATE categories SET name = ?, icon = ? WHERE name = ?');
  const updateCatIconStmt = db.prepare('UPDATE categories SET icon = ? WHERE name = ?');
  for (const [oldName, newName, newIcon] of categoryRenames) {
    if (oldName === newName) {
      updateCatIconStmt.run(newIcon, oldName);
      continue;
    }
    const oldRow = checkCatStmt.get(oldName);
    const newRow = checkCatStmt.get(newName);
    if (oldRow && !newRow) {
      renameCatStmt.run(newName, newIcon, oldName);
    }
  }

  // Remove any legacy mismatched stores or stores without a valid category
  const legacyMismatched = [
    'GreenBasket Organic Market',
    'CineDome Bowling & Arcade',
    'Koramangala Roast & Brew',
    'Crumb & Butter Patisserie',
    'Saffron & Steam Cafe',
  ];
  const delLegacyMerchant = db.prepare('DELETE FROM merchants WHERE business_name = ?');
  for (const name of legacyMismatched) {
    delLegacyMerchant.run(name);
  }
  db.exec('DELETE FROM merchants WHERE category_id IS NULL OR category_id NOT IN (SELECT id FROM categories)');

  const campTable = db
    .prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'coupon_campaigns'")
    .get();
  if (campTable?.sql && campTable.sql.includes('total_limit > 0')) {
    db.exec('PRAGMA foreign_keys = OFF;');
    db.exec(`
      BEGIN IMMEDIATE;
      CREATE TABLE coupon_campaigns_new (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        merchant_id INTEGER NOT NULL REFERENCES merchants(id) ON DELETE CASCADE,
        offer_id INTEGER REFERENCES offers(id) ON DELETE SET NULL,
        title TEXT NOT NULL,
        description TEXT NOT NULL DEFAULT '',
        discount_type TEXT NOT NULL CHECK (discount_type IN ('percentage', 'fixed')),
        discount_value REAL NOT NULL CHECK (discount_value > 0),
        min_purchase REAL NOT NULL DEFAULT 0 CHECK (min_purchase >= 0),
        max_discount REAL CHECK (max_discount IS NULL OR max_discount >= 0),
        total_limit INTEGER NOT NULL DEFAULT 0 CHECK (total_limit >= 0),
        issued_count INTEGER NOT NULL DEFAULT 0 CHECK (issued_count >= 0 AND (total_limit = 0 OR issued_count <= total_limit)),
        per_user_limit INTEGER NOT NULL DEFAULT 1 CHECK (per_user_limit >= 1),
        valid_from TEXT NOT NULL,
        valid_until TEXT NOT NULL,
        status TEXT NOT NULL CHECK (status IN ('draft', 'active', 'paused', 'expired', 'removed')) DEFAULT 'active',
        created_at TEXT NOT NULL DEFAULT (datetime('now'))
      );
      INSERT INTO coupon_campaigns_new (
        id, merchant_id, offer_id, title, description, discount_type, discount_value,
        min_purchase, max_discount, total_limit, issued_count, per_user_limit,
        valid_from, valid_until, status, created_at
      )
      SELECT
        id, merchant_id, offer_id, title, description, discount_type, discount_value,
        min_purchase, max_discount, total_limit, issued_count, per_user_limit,
        valid_from, valid_until, status, created_at
      FROM coupon_campaigns;
      DROP TABLE coupon_campaigns;
      ALTER TABLE coupon_campaigns_new RENAME TO coupon_campaigns;
      CREATE INDEX IF NOT EXISTS idx_campaigns_merchant_status ON coupon_campaigns(merchant_id, status);
      COMMIT;
    `);
    db.exec('PRAGMA foreign_keys = ON;');
  }

  db.exec('UPDATE coupon_campaigns SET total_limit = 0 WHERE total_limit > 0');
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
