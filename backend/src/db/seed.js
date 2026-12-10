const bcrypt = require('bcryptjs');
const { getDb, runMigrations } = require('./connection');
const indianCities = require('../data/indianCities');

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

  const insertCity = db.prepare(
    'INSERT OR IGNORE INTO cities (name, state, latitude, longitude) VALUES (?, ?, ?, ?)',
  );
  for (const city of indianCities) {
    insertCity.run(...city);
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

  // Additional 5 Bengaluru customers
  const extraCustomers = [
    ['Neha Verma', 'neha@localji.in', '9000000011'],
    ['Rohan Kulkarni', 'rohan@localji.in', '9000000012'],
    ['Ananya Rao', 'ananya@localji.in', '9000000013'],
    ['Vikram Menon', 'vikram@localji.in', '9000000014'],
    ['Kavya Shetty', 'kavya@localji.in', '9000000015'],
  ];
  const custHash = bcrypt.hashSync('Customer@123', 10);
  for (const [cName, cEmail, cPhone] of extraCustomers) {
    const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(cEmail);
    if (!exists) {
      db.prepare(
        "INSERT INTO users (name, email, phone, password_hash, role, city) VALUES (?, ?, ?, ?, 'customer', 'Bengaluru')",
      ).run(cName, cEmail, cPhone, custHash);
    }
  }

  // Additional 2 Bengaluru businesses with active campaigns
  const extraBusinesses = [
    {
      ownerName: 'Koramangala Brew Owner',
      ownerEmail: 'coffee@localji.in',
      phone: '9000000021',
      businessName: 'Koramangala Roast & Brew',
      categoryName: 'Cafes & Bakery',
      description: 'Specialty single-origin pour-overs, cold brews, and fresh croissants.',
      address: '80 Feet Road, Koramangala 4th Block, Bengaluru',
      lat: 12.9352,
      lng: 77.6245,
      gstin: '29COFFEE1234F1Z2',
      offerTitle: '25% Off Artisanal Coffee & Pastries',
      offerDesc: 'Save 25% on all specialty beverages and bakery items.',
      terms: 'Valid all week on dine-in orders above ₹250. Max discount ₹120.',
      discountType: 'percentage',
      discountValue: 25,
      minPurchase: 250,
      maxDiscount: 120,
      totalLimit: 150,
    },
    {
      ownerName: 'Jayanagar Spa Owner',
      ownerEmail: 'aura@localji.in',
      phone: '9000000022',
      businessName: 'Aura Wellness Salon & Spa',
      categoryName: 'Salon & Spa',
      description: 'Premium hair styling, organic facials, and relaxing spa therapies.',
      address: '11th Main, Jayanagar 4th Block, Bengaluru',
      lat: 12.9299,
      lng: 77.5838,
      gstin: '29AURASPA234F1Z9',
      offerTitle: 'Flat ₹200 Off Hair & Spa Treatments',
      offerDesc: 'Enjoy ₹200 instant savings on salon and spa packages.',
      terms: 'Valid on minimum bill of ₹800. Prior appointment recommended.',
      discountType: 'fixed',
      discountValue: 200,
      minPurchase: 800,
      maxDiscount: 200,
      totalLimit: 80,
    },
  ];

  const merchHash = bcrypt.hashSync('Merchant@123', 10);
  const validFrom = new Date(Date.now() - 86400000).toISOString();
  const validUntil = new Date(Date.now() + 30 * 86400000).toISOString();

  for (const biz of extraBusinesses) {
    let ownerRow = db.prepare('SELECT id FROM users WHERE email = ?').get(biz.ownerEmail);
    let ownerId = ownerRow?.id;
    if (!ownerRow) {
      const uInfo = db
        .prepare(
          "INSERT INTO users (name, email, phone, password_hash, role, city) VALUES (?, ?, ?, ?, 'merchant', 'Bengaluru')",
        )
        .run(biz.ownerName, biz.ownerEmail, biz.phone, merchHash);
      ownerId = Number(uInfo.lastInsertRowid);
    }
    const existingMerch = db
      .prepare('SELECT id FROM merchants WHERE owner_user_id = ?')
      .get(ownerId);
    if (!existingMerch) {
      const cat = db.prepare('SELECT id FROM categories WHERE name = ?').get(biz.categoryName);
      const mInfo = db
        .prepare(
          `INSERT INTO merchants (
            owner_user_id, business_name, category_id, description, address, city,
            latitude, longitude, contact_number, email, verification_info, status
          ) VALUES (?, ?, ?, ?, ?, 'Bengaluru', ?, ?, ?, ?, ?, 'approved')`,
        )
        .run(
          ownerId,
          biz.businessName,
          cat?.id || 1,
          biz.description,
          biz.address,
          biz.lat,
          biz.lng,
          biz.phone,
          biz.ownerEmail,
          biz.gstin,
        );
      const merchantId = Number(mInfo.lastInsertRowid);
      const oInfo = db
        .prepare(
          `INSERT INTO offers (merchant_id, category_id, title, description, terms, is_featured, status)
           VALUES (?, ?, ?, ?, ?, 1, 'active')`,
        )
        .run(merchantId, cat?.id || 1, biz.offerTitle, biz.offerDesc, biz.terms);
      const offerId = Number(oInfo.lastInsertRowid);
      db.prepare(
        `INSERT INTO coupon_campaigns (
          merchant_id, offer_id, title, description, discount_type, discount_value,
          min_purchase, max_discount, total_limit, issued_count, per_user_limit,
          valid_from, valid_until, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 1, ?, ?, 'active')`,
      ).run(
        merchantId,
        offerId,
        biz.offerTitle,
        biz.offerDesc,
        biz.discountType,
        biz.discountValue,
        biz.minPurchase,
        biz.maxDiscount,
        biz.totalLimit,
        validFrom,
        validUntil,
      );
    }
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
