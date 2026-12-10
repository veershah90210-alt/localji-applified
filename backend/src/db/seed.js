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
    .prepare("SELECT id, bio FROM users WHERE email = 'customer@localji.in'")
    .get();
  if (!customerExists) {
    const hash = bcrypt.hashSync('Customer@123', 10);
    db.prepare(
      "INSERT INTO users (name, email, phone, password_hash, role, city, address, bio) VALUES (?, ?, ?, ?, 'customer', 'Bengaluru', ?, ?)",
    ).run(
      'Aarav Sharma',
      'customer@localji.in',
      '9000000002',
      hash,
      'Indiranagar, Bengaluru',
      'Foodie & weekend explorer hunting the best neighborhood cafes and deals.',
    );
  } else if (!customerExists.bio) {
    db.prepare(
      'UPDATE users SET address = ?, bio = ? WHERE id = ?',
    ).run(
      'Indiranagar, Bengaluru',
      'Foodie & weekend explorer hunting the best neighborhood cafes and deals.',
      customerExists.id,
    );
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

  const romaImages = [
    'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?auto=format&fit=crop&w=900&q=80',
  ];
  const romaRichDesc =
    'Authentic wood-fired Neapolitan pizzeria in the heart of Indiranagar. Our dough is cold-fermented for 48 hours using Italian Tipo 00 flour, topped with San Marzano tomatoes, fresh buffalo mozzarella, and seasonal local produce. Pair your pie with handmade pastas, tiramisu, and house-crafted sodas.';
  const romaHighlights = 'Wood-fired brick oven • Outdoor patio • Vegan & gluten-free crust options • Live acoustic nights';
  const romaHours = 'Mon–Sun: 12:00 PM – 11:30 PM';
  const romaWebsite = 'https://romapizzeria.localji.in';
  const romaPriceRange = '₹₹ • ₹900 for two';

  const merchantExists = db
    .prepare('SELECT id, images_json FROM merchants WHERE owner_user_id = ?')
    .get(merchantUserId);
  if (!merchantExists) {
    const foodCat = db.prepare("SELECT id FROM categories WHERE name = 'Food & Dining'").get();
    const mInfo = db
      .prepare(
        `INSERT INTO merchants (
          owner_user_id, business_name, category_id, description, address, city,
          latitude, longitude, contact_number, email, verification_info,
          images_json, opening_hours, website, highlights, price_range, status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved')`,
      )
      .run(
        merchantUserId,
        'Roma Artisan Pizzeria',
        foodCat?.id || 1,
        romaRichDesc,
        '100 Feet Road, Indiranagar, Bengaluru',
        'Bengaluru',
        12.9784,
        77.6408,
        '9876543210',
        'merchant@localji.in',
        'GSTIN: 29ABCDE1234F1Z5',
        JSON.stringify(romaImages),
        romaHours,
        romaWebsite,
        romaHighlights,
        romaPriceRange,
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
  } else if (!merchantExists.images_json || merchantExists.images_json === '[]') {
    db.prepare(
      `UPDATE merchants
       SET description = ?, images_json = ?, opening_hours = ?, website = ?, highlights = ?, price_range = ?
       WHERE id = ?`,
    ).run(
      romaRichDesc,
      JSON.stringify(romaImages),
      romaHours,
      romaWebsite,
      romaHighlights,
      romaPriceRange,
      merchantExists.id,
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
      description:
        'Independent specialty coffee roastery and all-day neighborhood bakery in Koramangala 4th Block. We source single-estate Chikmagalur beans, roast in small batches every morning, and serve velvety pour-overs, nitro cold brews, sourdough tartines, and flaky French croissants.',
      address: '80 Feet Road, Koramangala 4th Block, Bengaluru',
      lat: 12.9352,
      lng: 77.6245,
      gstin: '29COFFEE1234F1Z2',
      openingHours: 'Mon–Sun: 7:30 AM – 10:30 PM',
      website: 'https://roastandbrew.localji.in',
      highlights: 'Single-origin pour-overs • High-speed Wi-Fi • Pet-friendly courtyard • Fresh sourdough',
      priceRange: '₹₹ • ₹650 for two',
      images: [
        'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=900&q=80',
      ],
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
      description:
        'Boutique luxury salon and holistic wellness sanctuary in Jayanagar 4th Block. Our certified stylists and therapists specialize in precision haircuts, botanical keratin treatments, organic Ayurvedic facials, and deep-tissue aromatherapy massages in a tranquil, sunlit setting.',
      address: '11th Main, Jayanagar 4th Block, Bengaluru',
      lat: 12.9299,
      lng: 77.5838,
      gstin: '29AURASPA234F1Z9',
      openingHours: 'Tue–Sun: 10:00 AM – 8:30 PM',
      website: 'https://aurawellness.localji.in',
      highlights: 'Organic botanical products • Private spa suites • Certified stylists • Complimentary herbal tea',
      priceRange: '₹₹₹ • ₹1,400 average',
      images: [
        'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=900&q=80',
      ],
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
      .prepare('SELECT id, images_json FROM merchants WHERE owner_user_id = ?')
      .get(ownerId);
    if (!existingMerch) {
      const cat = db.prepare('SELECT id FROM categories WHERE name = ?').get(biz.categoryName);
      const mInfo = db
        .prepare(
          `INSERT INTO merchants (
            owner_user_id, business_name, category_id, description, address, city,
            latitude, longitude, contact_number, email, verification_info,
            images_json, opening_hours, website, highlights, price_range, status
          ) VALUES (?, ?, ?, ?, ?, 'Bengaluru', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved')`,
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
          JSON.stringify(biz.images || []),
          biz.openingHours || '',
          biz.website || '',
          biz.highlights || '',
          biz.priceRange || '',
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
    } else if (!existingMerch.images_json || existingMerch.images_json === '[]') {
      db.prepare(
        `UPDATE merchants
         SET description = ?, images_json = ?, opening_hours = ?, website = ?, highlights = ?, price_range = ?
         WHERE id = ?`,
      ).run(
        biz.description,
        JSON.stringify(biz.images || []),
        biz.openingHours || '',
        biz.website || '',
        biz.highlights || '',
        biz.priceRange || '',
        existingMerch.id,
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
