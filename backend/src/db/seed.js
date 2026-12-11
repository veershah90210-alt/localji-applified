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
      "INSERT INTO users (name, email, phone, password_hash, role, city) VALUES (?, ?, ?, ?, 'admin', 'Rajkot')",
    ).run('Localji Admin', 'admin@localji.in', '9000000001', hash);
  }

  const customerExists = db
    .prepare("SELECT id, bio FROM users WHERE email = 'customer@localji.in'")
    .get();
  if (!customerExists) {
    const hash = bcrypt.hashSync('Customer@123', 10);
    db.prepare(
      "INSERT INTO users (name, email, phone, password_hash, role, city, address, bio) VALUES (?, ?, ?, ?, 'customer', 'Rajkot', ?, ?)",
    ).run(
      'Aarav Sharma',
      'customer@localji.in',
      '9000000002',
      hash,
      'Kalawad Road, Rajkot',
      'Foodie & weekend explorer hunting the best neighborhood cafes and deals.',
    );
  } else if (!customerExists.bio) {
    db.prepare(
      "UPDATE users SET city = 'Rajkot', address = ?, bio = ? WHERE id = ?",
    ).run(
      'Kalawad Road, Rajkot',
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
        "INSERT INTO users (name, email, phone, password_hash, role, city) VALUES (?, ?, ?, ?, 'merchant', 'Rajkot')",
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
          owner_user_id, business_name, category_id, description, address, landmark,
          address_source, city, latitude, longitude, contact_number, email,
          verification_info, images_json, opening_hours, website, highlights, price_range, status
        ) VALUES (?, ?, ?, ?, ?, ?, 'openstreetmap', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved')`,
      )
      .run(
        merchantUserId,
        'Roma Artisan Pizzeria',
        foodCat?.id || 1,
        romaRichDesc,
        '150 Feet Ring Road, Rajkot',
        'Near Imperial Palace Circle',
        'Rajkot',
        22.2882,
        70.7748,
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

  // Additional 9 customers (total 10 customers)
  const extraCustomers = [
    ['Neha Verma', 'neha@localji.in', '9000000011', 'Rajkot', 'Kalawad Road, Rajkot', 'Always on the lookout for brunch and coffee deals.'],
    ['Rohan Kulkarni', 'rohan@localji.in', '9000000012', 'Rajkot', 'University Road, Rajkot', 'Tech enthusiast & weekend foodie.'],
    ['Ananya Rao', 'ananya@localji.in', '9000000013', 'Rajkot', 'Yagnik Road, Rajkot', 'Spa, fitness, and sustainable fashion lover.'],
    ['Vikram Menon', 'vikram@localji.in', '9000000014', 'Rajkot', 'Race Course Road, Rajkot', 'Movie buff & gadget hunter.'],
    ['Kavya Shetty', 'kavya@localji.in', '9000000015', 'Rajkot', 'Amin Marg, Rajkot', 'Loves filter coffee and indie bakeries.'],
    ['Devansh Patel', 'devansh@localji.in', '9000000016', 'Rajkot', 'Kalawad Road, Rajkot', 'Exploring the best cafes and diners in Rajkot.'],
    ['Diya Jadeja', 'diya.jadeja@localji.in', '9000000017', 'Rajkot', 'Race Course Road, Rajkot', 'Fashion & wellness deals enthusiast.'],
    ['Karan Parmar', 'karan@localji.in', '9000000018', 'Rajkot', '150 Feet Ring Road, Rajkot', 'Fitness & electronics deal hunter.'],
    ['Meera Shah', 'meera@localji.in', '9000000019', 'Rajkot', 'Yagnik Road, Rajkot', 'Family dining & grocery savings fan.'],
  ];
  const custHash = bcrypt.hashSync('Customer@123', 10);
  for (const [cName, cEmail, cPhone, cCity, cAddr, cBio] of extraCustomers) {
    const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(cEmail);
    if (!exists) {
      db.prepare(
        "INSERT INTO users (name, email, phone, password_hash, role, city, address, bio) VALUES (?, ?, ?, ?, 'customer', ?, ?, ?)",
      ).run(cName, cEmail, cPhone, custHash, cCity, cAddr, cBio);
    }
  }

  // Additional 14 businesses (9 more in Bengaluru + 5 in Rajkot = 15 total merchants)
  const extraBusinesses = [
    {
      ownerName: 'Koramangala Brew Owner',
      ownerEmail: 'coffee@localji.in',
      phone: '9000000021',
      city: 'Rajkot',
      businessName: 'Koramangala Roast & Brew',
      categoryName: 'Cafes & Bakery',
      description:
        'Independent specialty coffee roastery and all-day neighborhood bakery on Kalawad Road. We source single-estate Chikmagalur beans, roast in small batches every morning, and serve velvety pour-overs, nitro cold brews, sourdough tartines, and flaky French croissants.',
      address: 'Kalawad Road, Near Kotecha Chowk, Rajkot',
      landmark: 'Opposite Kotecha Chowk Circle',
      lat: 22.2908,
      lng: 70.7852,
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
      city: 'Rajkot',
      businessName: 'Aura Wellness Salon & Spa',
      categoryName: 'Salon & Spa',
      description:
        'Boutique luxury salon and holistic wellness sanctuary on University Road. Our certified stylists and therapists specialize in precision haircuts, botanical keratin treatments, organic Ayurvedic facials, and deep-tissue aromatherapy massages in a tranquil, sunlit setting.',
      address: 'University Road, Near Indira Circle, Rajkot',
      landmark: 'Near Indira Circle',
      lat: 22.2864,
      lng: 70.7689,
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
    {
      ownerName: 'IronPeak Fitness Owner',
      ownerEmail: 'ironpeak@localji.in',
      phone: '9000000023',
      city: 'Rajkot',
      businessName: 'IronPeak Strength & Pilates',
      categoryName: 'Fitness & Gym',
      description:
        'Performance training studio on 150 Feet Ring Road equipped with Olympic lifting platforms, reformer pilates machines, and recovery cryo-saunas. Certified coaches run small-group HIIT and mobility sessions all day.',
      address: '150 Feet Ring Road, Near Nana Mava Circle, Rajkot',
      landmark: 'Near Nana Mava Circle',
      lat: 22.2752,
      lng: 70.7712,
      gstin: '29IRONPK1234F1Z1',
      openingHours: 'Mon–Sat: 5:30 AM – 10:00 PM',
      website: 'https://ironpeak.localji.in',
      highlights: 'Olympic lifting bays • Reformer pilates • Recovery sauna • Certified coaches',
      priceRange: '₹₹₹ • ₹1,800/month pass',
      images: [
        'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: '30% Off Monthly & Trial Passes',
      offerDesc: 'Get 30% off your first month or 5-day studio pass.',
      terms: 'Valid for new & returning members on plans above ₹1,000. Max discount ₹500.',
      discountType: 'percentage',
      discountValue: 30,
      minPurchase: 1000,
      maxDiscount: 500,
      totalLimit: 100,
    },
    {
      ownerName: 'Loom & Linen Owner',
      ownerEmail: 'loom@localji.in',
      phone: '9000000024',
      city: 'Rajkot',
      businessName: 'Loom & Linen Studio',
      categoryName: 'Fashion & Retail',
      description:
        'Contemporary Indian handloom and organic linen apparel boutique on Dr. Yagnik Road. Curated seasonal collections crafted with breathable natural dyes, tailored kurtas, and minimalist everyday wear.',
      address: 'Dr. Yagnik Road, Near Astronomical Chowk, Rajkot',
      landmark: 'Opposite Astronomical Chowk',
      lat: 22.2942,
      lng: 70.7968,
      gstin: '29LOOMLN1234F1Z3',
      openingHours: 'Mon–Sun: 10:30 AM – 9:30 PM',
      website: 'https://loomandlinen.localji.in',
      highlights: 'Organic cotton & linen • Free alterations • Handloom weaves • Gift wrapping',
      priceRange: '₹₹₹ • ₹1,500–₹4,500',
      images: [
        'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1483985988635-767283938640?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: 'Flat ₹400 Off Handloom Collection',
      offerDesc: 'Save ₹400 on kurtas, shirts, and linen dresses.',
      terms: 'Minimum purchase ₹1,800. Applicable on full-price apparel.',
      discountType: 'fixed',
      discountValue: 400,
      minPurchase: 1800,
      maxDiscount: 400,
      totalLimit: 90,
    },
    {
      ownerName: 'VoltHub Tech Owner',
      ownerEmail: 'volthub@localji.in',
      phone: '9000000025',
      city: 'Rajkot',
      businessName: 'VoltHub Gadgets & Audio',
      categoryName: 'Electronics',
      description:
        'Authorized multi-brand electronics and audiophile store on Gondal Road. Test flagship wireless headphones, mechanical keyboards, smartwatches, and fast-charging GaN accessories with instant warranty support.',
      address: 'Gondal Road, Near Bhakti Nagar Circle, Rajkot',
      landmark: 'Next to Bhakti Nagar Circle',
      lat: 22.2831,
      lng: 70.8012,
      gstin: '29VOLTHB1234F1Z4',
      openingHours: 'Mon–Sun: 10:00 AM – 9:00 PM',
      website: 'https://volthub.localji.in',
      highlights: 'Live audio demo bar • Same-day repair • Official warranty • Zero-cost EMI',
      priceRange: '₹₹₹ • ₹1,200+',
      images: [
        'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: '15% Off Audio & Accessories',
      offerDesc: 'Save 15% on headphones, chargers, and desk gear.',
      terms: 'Valid on accessories above ₹999. Max discount ₹600.',
      discountType: 'percentage',
      discountValue: 15,
      minPurchase: 999,
      maxDiscount: 600,
      totalLimit: 120,
    },
    {
      ownerName: 'GreenBasket Mart Owner',
      ownerEmail: 'greenbasket@localji.in',
      phone: '9000000026',
      city: 'Rajkot',
      businessName: 'GreenBasket Organic Market',
      categoryName: 'Groceries',
      description:
        'Farm-fresh organic produce, cold-pressed oils, millet staples, and artisanal cheeses sourced directly from Saurashtra farms. Restocked every morning at 6 AM on Sadhu Vaswani Road.',
      address: 'Sadhu Vaswani Road, Rajkot',
      landmark: 'Near Raiya Circle',
      lat: 22.2994,
      lng: 70.7642,
      gstin: '29GRNBKT1234F1Z5',
      openingHours: 'Mon–Sun: 7:00 AM – 9:30 PM',
      website: 'https://greenbasket.localji.in',
      highlights: '100% pesticide-free • Farm-to-shelf daily • Zero-plastic refill bar • Fresh dairy',
      priceRange: '₹₹ • Everyday essentials',
      images: [
        'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1506617420156-8e4536971650?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1488459716781-31db52582fe9?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: 'Flat ₹150 Off Organic Groceries',
      offerDesc: 'Instant ₹150 off on your weekly organic basket.',
      terms: 'Minimum bill ₹750. Valid on fruits, veggies, and pantry.',
      discountType: 'fixed',
      discountValue: 150,
      minPurchase: 750,
      maxDiscount: 150,
      totalLimit: 200,
    },
    {
      ownerName: 'CineDome Lounge Owner',
      ownerEmail: 'cinedome@localji.in',
      phone: '9000000027',
      city: 'Rajkot',
      businessName: 'CineDome Bowling & Arcade',
      categoryName: 'Entertainment',
      description:
        'High-energy 12-lane neon bowling alley, VR racing pods, and retro arcade lounge near Crystal Mall. Great for weekend hangouts, birthday nights, and corporate socials with gourmet sliders on tap.',
      address: 'Kalawad Road, Near Crystal Mall, Rajkot',
      landmark: 'Inside Crystal Mall Complex',
      lat: 22.2812,
      lng: 70.7669,
      gstin: '29CINEDM1234F1Z6',
      openingHours: 'Mon–Sun: 11:00 AM – 12:00 AM',
      website: 'https://cinedome.localji.in',
      highlights: '12 bowling lanes • VR simulators • Retro arcade • Craft mocktails & bites',
      priceRange: '₹₹ • ₹800 per person',
      images: [
        'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1511882150382-421056c89033?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1545128485-c400e7702796?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: '35% Off Bowling & Arcade Combos',
      offerDesc: 'Save 35% on 2-game bowling + arcade card bundles.',
      terms: 'Valid Mon–Fri before 7 PM. Min spend ₹500, max discount ₹350.',
      discountType: 'percentage',
      discountValue: 35,
      minPurchase: 500,
      maxDiscount: 350,
      totalLimit: 120,
    },
    {
      ownerName: 'SpiceTrail Kitchen Owner',
      ownerEmail: 'spicetrail@localji.in',
      phone: '9000000028',
      city: 'Rajkot',
      businessName: 'SpiceTrail Coastal Kitchen',
      categoryName: 'Food & Dining',
      description:
        'Award-winning coastal dining room on Race Course Road. Famous for ghee roast, neer dosa, wood-grilled seafood, and kokum coolers prepared with heirloom family spice blends.',
      address: 'Race Course Road, Near Bal Bhavan, Rajkot',
      landmark: 'Near Bal Bhavan Gate',
      lat: 22.3019,
      lng: 70.7918,
      gstin: '29SPICET1234F1Z7',
      openingHours: 'Tue–Sun: 12:00 PM – 11:00 PM',
      website: 'https://spicetrail.localji.in',
      highlights: 'Coastal specialties • Family dining • Fresh catch daily • Valet parking',
      priceRange: '₹₹ • ₹1,100 for two',
      images: [
        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: '20% Off Coastal Thalis & Mains',
      offerDesc: 'Enjoy 20% off dine-in seafood and vegetarian thalis.',
      terms: 'Valid on orders above ₹450. Max discount ₹180.',
      discountType: 'percentage',
      discountValue: 20,
      minPurchase: 450,
      maxDiscount: 180,
      totalLimit: 100,
    },
    {
      ownerName: 'Crumb & Butter Owner',
      ownerEmail: 'crumb@localji.in',
      phone: '9000000029',
      city: 'Rajkot',
      businessName: 'Crumb & Butter Patisserie',
      categoryName: 'Cafes & Bakery',
      description:
        'French-inspired dessert bar and patisserie on Amin Marg. Known for Belgian chocolate entremets, pistachio éclairs, Basque burnt cheesecake, and ceremonial matcha lattes.',
      address: 'Amin Marg, Near Big Bazaar, Rajkot',
      landmark: 'Opposite Panchvati Society Gate',
      lat: 22.2896,
      lng: 70.7864,
      gstin: '29CRUMBB1234F1Z8',
      openingHours: 'Mon–Sun: 9:00 AM – 10:30 PM',
      website: 'https://crumbandbutter.localji.in',
      highlights: 'Belgian chocolate • Eggless options • Outdoor garden • Custom celebration cakes',
      priceRange: '₹₹ • ₹700 for two',
      images: [
        'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1517433670267-08bbd4be890f?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: 'Flat ₹120 Off Dessert Boxes',
      offerDesc: 'Save ₹120 on pastry boxes and cheesecake slices.',
      terms: 'Minimum bill ₹400. Valid for dine-in and takeaway.',
      discountType: 'fixed',
      discountValue: 120,
      minPurchase: 400,
      maxDiscount: 120,
      totalLimit: 110,
    },
    // 5 Merchants in Rajkot
    {
      ownerName: 'Kathiyawad Haveli Owner',
      ownerEmail: 'haveli.rajkot@localji.in',
      phone: '9000000031',
      city: 'Rajkot',
      businessName: 'Kathiyawad Haveli Dining',
      categoryName: 'Food & Dining',
      description:
        'Authentic heritage Kathiyawadi thali and modern Gujarati kitchen on Kalawad Road. Savor hand-pounded lasaniya bataka, bajra rotla with white butter, chaas, and warm gulab jamun in a courtyard setting.',
      address: 'Kalawad Road, Near KKV Hall, Rajkot',
      landmark: 'Beside KKV Hall Circle',
      lat: 22.2889,
      lng: 70.7794,
      gstin: '24HAVELI1234F1Z1',
      openingHours: 'Mon–Sun: 11:30 AM – 11:00 PM',
      website: 'https://havelirajkot.localji.in',
      highlights: 'Unlimited Kathiyawadi thali • Pure ghee • Family courtyard • Live folk music weekends',
      priceRange: '₹₹ • ₹600 for two',
      images: [
        'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: '20% Off Heritage Thalis',
      offerDesc: 'Enjoy 20% off authentic Kathiyawadi thali dinners.',
      terms: 'Valid on dine-in orders above ₹350. Max discount ₹150.',
      discountType: 'percentage',
      discountValue: 20,
      minPurchase: 350,
      maxDiscount: 150,
      totalLimit: 140,
    },
    {
      ownerName: 'Saffron & Steam Owner',
      ownerEmail: 'saffron.rajkot@localji.in',
      phone: '9000000032',
      city: 'Rajkot',
      businessName: 'Saffron & Steam Cafe',
      categoryName: 'Cafes & Bakery',
      description:
        'Cozy specialty coffee house and waffle bar on Race Course Road, Rajkot. Serving cold-brew tonics, saffron-cardamom lattes, grilled paninis, and warm Belgian waffles late into the evening.',
      address: 'Race Course Ring Road, Rajkot',
      landmark: 'Opposite Race Course Ground Gate 2',
      lat: 22.3016,
      lng: 70.7939,
      gstin: '24SAFFRN1234F1Z2',
      openingHours: 'Mon–Sun: 8:30 AM – 11:30 PM',
      website: 'https://saffronsteam.localji.in',
      highlights: 'Late-night cafe • Board games • Free Wi-Fi • Eggless waffles',
      priceRange: '₹₹ • ₹550 for two',
      images: [
        'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: '25% Off Coffee & Waffles',
      offerDesc: 'Save 25% on all cold brews, lattes, and Belgian waffles.',
      terms: 'Valid all week on bills above ₹250. Max discount ₹125.',
      discountType: 'percentage',
      discountValue: 25,
      minPurchase: 250,
      maxDiscount: 125,
      totalLimit: 120,
    },
    {
      ownerName: 'Royal Glow Rajkot Owner',
      ownerEmail: 'royalglow.rajkot@localji.in',
      phone: '9000000033',
      city: 'Rajkot',
      businessName: 'Royal Glow Salon & Studio',
      categoryName: 'Salon & Spa',
      description:
        'Modern unisex hair, skin, and bridal grooming studio on 150 Feet Ring Road. Offering keratin smoothing, hydra-facials, beard styling, and relaxing head-and-shoulder spa rituals.',
      address: '150 Feet Ring Road, Near Crystal Mall, Rajkot',
      landmark: 'Next to Crystal Mall',
      lat: 22.2815,
      lng: 70.7681,
      gstin: '24ROYALG1234F1Z3',
      openingHours: 'Tue–Sun: 10:00 AM – 8:30 PM',
      website: 'https://royalglow.localji.in',
      highlights: 'Hydra-facial suite • Unisex styling • Hygienic tools • Bridal packages',
      priceRange: '₹₹ • ₹950 average',
      images: [
        'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: 'Flat ₹250 Off Hair & Facial Combos',
      offerDesc: 'Instant ₹250 savings on haircut + grooming or facial combos.',
      terms: 'Minimum spend ₹750. Prior booking recommended.',
      discountType: 'fixed',
      discountValue: 250,
      minPurchase: 750,
      maxDiscount: 250,
      totalLimit: 90,
    },
    {
      ownerName: 'Saurashtra Threads Owner',
      ownerEmail: 'threads.rajkot@localji.in',
      phone: '9000000034',
      city: 'Rajkot',
      businessName: 'Saurashtra Threads & Ethnic',
      categoryName: 'Fashion & Retail',
      description:
        'Flagship ethnic and smart-casual apparel store on Yagnik Road, Rajkot. Showcasing bandhani prints, festive sherwanis, linen shirts, and handcrafted footwear for every occasion.',
      address: 'Dr. Yagnik Road, Near Jagnath Temple, Rajkot',
      landmark: 'Opposite Jagnath Temple Chowk',
      lat: 22.2951,
      lng: 70.7995,
      gstin: '24SAURTH1234F1Z4',
      openingHours: 'Mon–Sun: 10:30 AM – 9:30 PM',
      website: 'https://saurashtrathreads.localji.in',
      highlights: 'Authentic Bandhani • Festive wear • Custom fitting • Easy exchange',
      priceRange: '₹₹ • ₹1,200–₹5,000',
      images: [
        'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1483985988635-767283938640?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: 'Flat ₹350 Off Festive & Casual Wear',
      offerDesc: 'Save ₹350 on ethnic sets, bandhani dupattas, and linen shirts.',
      terms: 'Valid on minimum purchase of ₹1,500.',
      discountType: 'fixed',
      discountValue: 350,
      minPurchase: 1500,
      maxDiscount: 350,
      totalLimit: 100,
    },
    {
      ownerName: 'TechZone Rajkot Owner',
      ownerEmail: 'techzone.rajkot@localji.in',
      phone: '9000000035',
      city: 'Rajkot',
      businessName: 'TechZone Mobile & Audio',
      categoryName: 'Electronics',
      description:
        'Trusted smartphone accessories, smartwatches, and gaming peripherals hub on Amin Marg, Rajkot. Stocking fast chargers, TWS earbuds, laptop stands, and tempered glass with instant installation.',
      address: 'Amin Marg, Near Kotecha Chowk, Rajkot',
      landmark: 'Near Kotecha Chowk',
      lat: 22.2903,
      lng: 70.7885,
      gstin: '24TECHZN1234F1Z5',
      openingHours: 'Mon–Sun: 10:00 AM – 9:00 PM',
      website: 'https://techzonerajkot.localji.in',
      highlights: 'Genuine accessories • Instant screen guard • 1-year replacement • Student discounts',
      priceRange: '₹₹ • ₹500+',
      images: [
        'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: '15% Off Earbuds & Smart Gear',
      offerDesc: 'Get 15% off wireless earbuds, powerbanks, and smartwatches.',
      terms: 'Valid on bills above ₹800. Max discount ₹450.',
      discountType: 'percentage',
      discountValue: 15,
      minPurchase: 800,
      maxDiscount: 450,
      totalLimit: 110,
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
          "INSERT INTO users (name, email, phone, password_hash, role, city) VALUES (?, ?, ?, ?, 'merchant', ?)",
        )
        .run(biz.ownerName, biz.ownerEmail, biz.phone, merchHash, biz.city || 'Rajkot');
      ownerId = Number(uInfo.lastInsertRowid);
    }
    const existingMerch = db
      .prepare('SELECT id, images_json, landmark FROM merchants WHERE owner_user_id = ?')
      .get(ownerId);
    if (!existingMerch) {
      const cat = db.prepare('SELECT id FROM categories WHERE name = ?').get(biz.categoryName);
      const mInfo = db
        .prepare(
          `INSERT INTO merchants (
            owner_user_id, business_name, category_id, description, address, landmark,
            address_source, city, latitude, longitude, contact_number, email,
            verification_info, images_json, opening_hours, website, highlights, price_range, status
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved')`,
        )
        .run(
          ownerId,
          biz.businessName,
          cat?.id || 1,
          biz.description,
          biz.address,
          biz.landmark || '',
          biz.addressSource || 'openstreetmap',
          biz.city || 'Rajkot',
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
    } else if (!existingMerch.landmark && biz.landmark) {
      db.prepare(
        "UPDATE merchants SET landmark = ?, address_source = ? WHERE id = ?",
      ).run(biz.landmark, biz.addressSource || 'openstreetmap', existingMerch.id);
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

  // Seed rich reviews & ratings across all 15 merchants
  const reviewCount = db.prepare('SELECT COUNT(*) AS cnt FROM reviews').get();
  if (reviewCount.cnt === 0) {
    const allCustomers = db
      .prepare("SELECT id FROM users WHERE role = 'customer' ORDER BY id ASC")
      .all();
    const allMerchants = db
      .prepare("SELECT id, business_name FROM merchants WHERE status = 'approved' ORDER BY id ASC")
      .all();

    const sampleComments = [
      [5, 'Superb experience! QR voucher worked instantly at the counter and the staff was very welcoming.'],
      [5, 'Great quality and awesome neighborhood deal. Definitely coming back with friends this weekend.'],
      [4, 'Loved the ambiance and quick service. Good value with the Localji discount.'],
      [4, 'Solid place! Slightly busy during evening hours, but the offer made it totally worth it.'],
      [5, 'One of my favorite spots in the area. Clean, reliable, and generous portions/service.'],
    ];

    const insertReview = db.prepare(
      'INSERT INTO reviews (merchant_id, user_id, rating, comment) VALUES (?, ?, ?, ?)',
    );
    for (let mIdx = 0; mIdx < allMerchants.length; mIdx += 1) {
      const m = allMerchants[mIdx];
      // 3-4 reviews per merchant from different seeded customers
      const numReviews = 3 + (mIdx % 2);
      for (let rIdx = 0; rIdx < numReviews; rIdx += 1) {
        const cust = allCustomers[(mIdx + rIdx + 1) % allCustomers.length];
        const [rVal, rText] = sampleComments[(mIdx + rIdx) % sampleComments.length];
        if (cust) {
          insertReview.run(m.id, cust.id, rVal, rText);
        }
      }
    }
  }

  // Seed followed merchants for default customer
  const mainCustomer = db
    .prepare("SELECT id FROM users WHERE email = 'customer@localji.in'")
    .get();
  if (mainCustomer) {
    const followCount = db
      .prepare('SELECT COUNT(*) AS cnt FROM followed_merchants WHERE user_id = ?')
      .get(mainCustomer.id);
    if (followCount.cnt === 0) {
      const top3 = db
        .prepare("SELECT id FROM merchants WHERE status = 'approved' ORDER BY id ASC LIMIT 3")
        .all();
      const insFollow = db.prepare(
        'INSERT OR IGNORE INTO followed_merchants (user_id, merchant_id) VALUES (?, ?)',
      );
      const updFollowerCount = db.prepare(
        'UPDATE merchants SET followers_count = followers_count + 1 WHERE id = ?',
      );
      for (const m of top3) {
        insFollow.run(mainCustomer.id, m.id);
        updFollowerCount.run(m.id);
      }
    }
  }
}

if (require.main === module) {
  seedDatabase();
  console.log('Database seeded successfully.');
}

module.exports = { seedDatabase };
