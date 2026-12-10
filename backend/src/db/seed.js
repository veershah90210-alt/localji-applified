const bcrypt = require('bcryptjs');
const { getDb, runMigrations } = require('./connection');

function seedDatabase(db = getDb()) {
  runMigrations(db);

  const existingCategories = db.prepare('SELECT COUNT(*) AS cnt FROM categories').get();
  if (existingCategories.cnt === 0) {
    const insertCat = db.prepare('INSERT INTO categories (name, icon) VALUES (?, ?)');
    const categories = [
      ['Food & Dining', 'restaurant-outline'],
      ['Cafes & Bakery', 'cafe-outline'],
      ['Salon & Spa', 'cut-outline'],
      ['Fitness & Gym', 'fitness-outline'],
      ['Fashion & Retail', 'shirt-outline'],
      ['Electronics', 'phone-portrait-outline'],
      ['Groceries', 'cart-outline'],
      ['Entertainment', 'film-outline'],
    ];
    for (const [name, icon] of categories) {
      insertCat.run(name, icon);
    }
  }

  const existingCities = db.prepare('SELECT COUNT(*) AS cnt FROM cities').get();
  if (existingCities.cnt === 0) {
    const insertCity = db.prepare(
      'INSERT INTO cities (name, state, latitude, longitude) VALUES (?, ?, ?, ?)',
    );
    const cities = [
      ['Bengaluru', 'Karnataka', 12.9716, 77.5946],
      ['Mumbai', 'Maharashtra', 19.076, 72.8777],
      ['Delhi', 'Delhi', 28.6139, 77.209],
      ['Hyderabad', 'Telangana', 17.385, 78.4867],
      ['Pune', 'Maharashtra', 18.5204, 73.8567],
      ['Chennai', 'Tamil Nadu', 13.0827, 80.2707],
    ];
    for (const city of cities) {
      insertCity.run(...city);
    }
  }

  const adminExists = db
    .prepare("SELECT id FROM users WHERE email = 'admin@localji.in'")
    .get();
  if (!adminExists) {
    const hash = bcrypt.hashSync('Admin@123', 10);
    db.prepare(
      "INSERT INTO users (name, email, phone, password_hash, role, city) VALUES (?, ?, ?, ?, 'admin', 'Bengaluru')",
    ).run('Localji Admin', 'admin@localji.in', '9000000001', hash);
  }

  const customerExists = db
    .prepare("SELECT id FROM users WHERE email = 'customer@localji.in'")
    .get();
  if (!customerExists) {
    const hash = bcrypt.hashSync('Customer@123', 10);
    db.prepare(
      "INSERT INTO users (name, email, phone, password_hash, role, city) VALUES (?, ?, ?, ?, 'customer', 'Bengaluru')",
    ).run('Aarav Sharma', 'customer@localji.in', '9000000002', hash);
  }

  const merchantUserExists = db
    .prepare("SELECT id FROM users WHERE email = 'merchant@localji.in'")
    .get();
  let merchantUserId = merchantUserExists?.id;
  if (!merchantUserExists) {
    const hash = bcrypt.hashSync('Merchant@123', 10);
    const info = db
      .prepare(
        "INSERT INTO users (name, email, phone, password_hash, role, city) VALUES (?, ?, ?, ?, 'merchant', 'Bengaluru')",
      )
      .run('Roma Pizza Owner', 'merchant@localji.in', '9000000003', hash);
    merchantUserId = Number(info.lastInsertRowid);
  }

  const merchantExists = db
    .prepare('SELECT id FROM merchants WHERE owner_user_id = ?')
    .get(merchantUserId);
  if (!merchantExists) {
    const foodCat = db.prepare("SELECT id FROM categories WHERE name = 'Food & Dining'").get();
    const mInfo = db
      .prepare(
        `INSERT INTO merchants (
          owner_user_id, business_name, category_id, description, address, city,
          latitude, longitude, contact_number, email, verification_info, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved')`,
      )
      .run(
        merchantUserId,
        'Roma Artisan Pizzeria',
        foodCat?.id || 1,
        'Wood-fired Neapolitan pizzas, fresh pasta, and artisanal desserts in Indiranagar.',
        '100 Feet Road, Indiranagar, Bengaluru',
        'Bengaluru',
        12.9784,
        77.6408,
        '9876543210',
        'merchant@localji.in',
        'GSTIN: 29ABCDE1234F1Z5',
      );
    const merchantId = Number(mInfo.lastInsertRowid);

    const oInfo = db
      .prepare(
        `INSERT INTO offers (merchant_id, category_id, title, description, terms, is_featured, status)
         VALUES (?, ?, ?, ?, ?, 1, 'active')`,
      )
      .run(
        merchantId,
        foodCat?.id || 1,
        '20% Off Wood-Fired Pizzas',
        'Enjoy 20% off on all gourmet wood-fired pizzas and sides.',
        'Valid on dine-in and takeaway. Minimum order ₹300. Max discount ₹100.',
      );
    const offerId = Number(oInfo.lastInsertRowid);

    const validFrom = new Date(Date.now() - 86400000).toISOString();
    const validUntil = new Date(Date.now() + 30 * 86400000).toISOString();

    db.prepare(
      `INSERT INTO coupon_campaigns (
        merchant_id, offer_id, title, description, discount_type, discount_value,
        min_purchase, max_discount, total_limit, issued_count, per_user_limit,
        valid_from, valid_until, status
      ) VALUES (?, ?, ?, ?, 'percentage', 20, 300, 100, 100, 0, 1, ?, ?, 'active')`,
    ).run(
      merchantId,
      offerId,
      '20% Off Wood-Fired Pizzas',
      'Get 20% off up to ₹100 on orders above ₹300.',
      validFrom,
      validUntil,
    );
  }

  const brandCount = db.prepare('SELECT COUNT(*) AS cnt FROM brand_offers').get();
  if (brandCount.cnt === 0) {
    const validFrom = new Date(Date.now() - 86400000).toISOString();
    const validUntil = new Date(Date.now() + 45 * 86400000).toISOString();
    const insertBrand = db.prepare(
      `INSERT INTO brand_offers (
        brand_name, title, description, coupon_code, redemption_url, terms, valid_from, valid_until, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
    );
    insertBrand.run(
      'Amazon',
      'Flat 10% Instant Discount on Electronics',
      'Publicly available bank & promo offer on Amazon India.',
      'AMZLOCAL10',
      'https://www.amazon.in/deals',
      'Redirect to Amazon India official deals page. Subject to Amazon T&Cs.',
      validFrom,
      validUntil,
    );
    insertBrand.run(
      'Swiggy',
      'Up to ₹120 Off on Food Delivery',
      'Official promotional code for select restaurants on Swiggy.',
      'SWIGGYIT',
      'https://www.swiggy.com',
      'Valid on minimum order ₹249 on Swiggy app/web.',
      validFrom,
      validUntil,
    );
    insertBrand.run(
      'Myntra',
      'Extra ₹300 Off on Fashion Orders',
      'Official seasonal fashion offer on Myntra.',
      'MYNTRA300',
      'https://www.myntra.com',
      'Minimum spend ₹1499. Redeemable on Myntra.',
      validFrom,
      validUntil,
    );
  }
}

if (require.main === module) {
  seedDatabase();
  console.log('Database seeded successfully.');
}

module.exports = { seedDatabase };
