const bcrypt = require('bcryptjs');
const { getDb, runMigrations } = require('./connection');
const indianCities = require('../data/indianCities');

function seedDatabase(db = getDb()) {
  runMigrations(db);

  const existingCategories = db.prepare('SELECT COUNT(*) AS cnt FROM categories').get();
  if (existingCategories.cnt === 0) {
    const insertCat = db.prepare('INSERT INTO categories (name, icon) VALUES (?, ?)');
    const categories = [
      ['Fashion', 'shirt-outline'],
      ['Jewellery', 'diamond-outline'],
      ['Furniture', 'bed-outline'],
      ['Electronics', 'headset-outline'],
      ['Restaurants', 'restaurant-outline'],
      ['Beauty', 'sparkles-outline'],
      ['Fitness', 'barbell-outline'],
      ['Hotels', 'business-outline'],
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
      'Riya Kotecha',
      'customer@localji.in',
      '9000000002',
      hash,
      'Kalawad Road, Rajkot',
      'Rajkot local discovering dining, fashion, and lifestyle steals across the city.',
    );
  } else if (!customerExists.bio) {
    db.prepare(
      "UPDATE users SET city = 'Rajkot', address = ?, bio = ? WHERE id = ?",
    ).run(
      'Kalawad Road, Rajkot',
      'Rajkot local discovering dining, fashion, and lifestyle steals across the city.',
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
      .run('Pranav Mehta', 'merchant@localji.in', '9000000003', hash);
    merchantUserId = Number(info.lastInsertRowid);
  }

  const saffronImages = [
    'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=900&q=80',
    'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=900&q=80',
  ];
  const saffronDesc =
    'Contemporary Rajkot dining room on Kalawad Road serving slow-cooked Kathiyawadi platters, chargrilled kebabs, wood-fired flatbreads, and house-infused coolers in a warm courtyard setting.';
  const saffronHighlights = 'Open-air courtyard • Family seating • Freshly ground spices • Valet parking';
  const saffronHours = 'Mon–Sun: 11:30 AM – 11:30 PM';
  const saffronWebsite = 'https://saffroncourtyard.localji.in';
  const saffronPriceRange = '₹₹ • ₹850 for two';

  const merchantExists = db
    .prepare('SELECT id, images_json FROM merchants WHERE owner_user_id = ?')
    .get(merchantUserId);
  if (!merchantExists) {
    const restCat = db.prepare("SELECT id FROM categories WHERE name = 'Restaurants'").get();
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
        'Saffron Courtyard Kitchen',
        restCat?.id || 1,
        saffronDesc,
        'Kalawad Road, Near Kotecha Chowk, Rajkot',
        'Opposite Kotecha Chowk',
        'Rajkot',
        22.2882,
        70.7748,
        '9825011001',
        'merchant@localji.in',
        'GSTIN: 24SAFFR1234F1Z5',
        JSON.stringify(saffronImages),
        saffronHours,
        saffronWebsite,
        saffronHighlights,
        saffronPriceRange,
      );
    const merchantId = Number(mInfo.lastInsertRowid);

    const oInfo = db
      .prepare(
        `INSERT INTO offers (merchant_id, category_id, title, description, terms, is_featured, status)
         VALUES (?, ?, ?, ?, ?, 1, 'active')`,
      )
      .run(
        merchantId,
        restCat?.id || 1,
        '20% Off Courtyard Platters & Mains',
        'Enjoy 20% off dine-in platters, curries, and wood-fired breads.',
        'Valid on dine-in orders above ₹300. Max discount ₹100.',
      );
    const offerId = Number(oInfo.lastInsertRowid);

    const validFrom = new Date(Date.now() - 86400000).toISOString();
    const validUntil = new Date(Date.now() + 30 * 86400000).toISOString();

    db.prepare(
      `INSERT INTO coupon_campaigns (
        merchant_id, offer_id, title, description, discount_type, discount_value,
        min_purchase, max_discount, total_limit, issued_count, per_user_limit,
        valid_from, valid_until, status
      ) VALUES (?, ?, ?, ?, 'percentage', 20, 300, 100, 120, 0, 1, ?, ?, 'active')`,
    ).run(
      merchantId,
      offerId,
      '20% Off Courtyard Platters & Mains',
      'Get 20% off up to ₹100 on dine-in orders above ₹300.',
      validFrom,
      validUntil,
    );
  }

  // Rajkot-only customers
  const extraCustomers = [
    ['Ishaan Jadeja', 'ishaan@localji.in', '9825020001', 'Rajkot', 'Kalawad Road, Rajkot', 'Weekend foodie & fitness enthusiast in Rajkot.'],
    ['Mahi Vaghela', 'mahi@localji.in', '9825020002', 'Rajkot', 'Dr. Yagnik Road, Rajkot', 'Loves boutique fashion, jewellery, and spa days.'],
    ['Kunjal Doshi', 'kunjal@localji.in', '9825020003', 'Rajkot', 'University Road, Rajkot', 'Tech & audio gear collector hunting local deals.'],
    ['Harshil Gohil', 'harshil@localji.in', '9825020004', 'Rajkot', 'Race Course Road, Rajkot', 'Exploring Rajkot hotels, dining, and home decor.'],
    ['Bhumi Parmar', 'bhumi@localji.in', '9825020005', 'Rajkot', 'Amin Marg, Rajkot', 'Always saving on salon rituals and weekend brunches.'],
    ['Yashraj Solanki', 'yashraj@localji.in', '9825020006', 'Rajkot', '150 Feet Ring Road, Rajkot', 'Strength training and gadget deal hunter.'],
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

  // 15 more Rajkot-only businesses (2 total per category across all 8 categories)
  const extraBusinesses = [
    {
      ownerName: 'Nidhi Chudasama',
      ownerEmail: 'veranda.rajkot@localji.in',
      phone: '9825011002',
      city: 'Rajkot',
      businessName: 'The Spice Veranda',
      categoryName: 'Restaurants',
      description:
        'Sunlit rooftop bistro on Race Course Road serving artisanal pastas, smoky tandoor bowls, and cold-pressed citrus coolers overlooking the ring.',
      address: 'Race Course Road, Near Bal Bhavan, Rajkot',
      landmark: 'Near Bal Bhavan Gate',
      lat: 22.3019,
      lng: 70.7918,
      gstin: '24VERND1234F1Z2',
      openingHours: 'Tue–Sun: 12:00 PM – 11:00 PM',
      website: 'https://spiceveranda.localji.in',
      highlights: 'Rooftop dining • Live acoustic Fridays • Vegan-friendly menu • Valet',
      priceRange: '₹₹ • ₹950 for two',
      images: [
        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1504674900247-0877df9cc836?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: '20% Off Rooftop Mains & Drinks',
      offerDesc: 'Save 20% on all mains and signature coolers.',
      terms: 'Valid on dine-in bills above ₹500. Max discount ₹200.',
      discountType: 'percentage',
      discountValue: 20,
      minPurchase: 500,
      maxDiscount: 200,
      totalLimit: 120,
    },
    {
      ownerName: 'Krina Patel',
      ownerEmail: 'kalaari.rajkot@localji.in',
      phone: '9825011003',
      city: 'Rajkot',
      businessName: 'Kalaari Handloom & Couture',
      categoryName: 'Fashion',
      description:
        'Contemporary handloom boutique on Dr. Yagnik Road curating breathable linen kurtas, bandhani silhouettes, and festive ensembles crafted by Gujarat artisans.',
      address: 'Dr. Yagnik Road, Near Astronomical Chowk, Rajkot',
      landmark: 'Opposite Astronomical Chowk',
      lat: 22.2942,
      lng: 70.7968,
      gstin: '24KALAR1234F1Z3',
      openingHours: 'Mon–Sun: 10:30 AM – 9:30 PM',
      website: 'https://kalaari.localji.in',
      highlights: 'Pure linen & cotton • Custom tailoring • Festive collections • Gift wrap',
      priceRange: '₹₹₹ • ₹1,800–₹5,500',
      images: [
        'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1483985988635-767283938640?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: 'Flat ₹500 Off Festive & Linen Wear',
      offerDesc: 'Instant ₹500 savings on handloom kurtas, sarees, and linen shirts.',
      terms: 'Minimum purchase ₹2,000. Valid on full-price apparel.',
      discountType: 'fixed',
      discountValue: 500,
      minPurchase: 2000,
      maxDiscount: 500,
      totalLimit: 90,
    },
    {
      ownerName: 'Arjun Trivedi',
      ownerEmail: 'vastravibe.rajkot@localji.in',
      phone: '9825011004',
      city: 'Rajkot',
      businessName: 'VastraVibe Streetwear',
      categoryName: 'Fashion',
      description:
        'Modern casualwear and denim studio on 150 Feet Ring Road offering heavyweight tees, selvedge denim, sneakers, and travel backpacks.',
      address: '150 Feet Ring Road, Near Crystal Mall, Rajkot',
      landmark: 'Beside Crystal Mall',
      lat: 22.2815,
      lng: 70.7681,
      gstin: '24VASTR1234F1Z4',
      openingHours: 'Mon–Sun: 11:00 AM – 10:00 PM',
      website: 'https://vastravibe.localji.in',
      highlights: 'Heavyweight cotton • Denim bar • Easy 14-day exchange • Student perks',
      priceRange: '₹₹ • ₹900–₹3,200',
      images: [
        'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: '30% Off Denim & Streetwear',
      offerDesc: 'Save 30% on graphic tees, cargos, and denim jackets.',
      terms: 'Valid on orders above ₹1,200. Max discount ₹450.',
      discountType: 'percentage',
      discountValue: 30,
      minPurchase: 1200,
      maxDiscount: 450,
      totalLimit: 110,
    },
    {
      ownerName: 'Siddharth Soni',
      ownerEmail: 'swarnamahal.rajkot@localji.in',
      phone: '9825011005',
      city: 'Rajkot',
      businessName: 'SwarnaMahal Fine Jewels',
      categoryName: 'Jewellery',
      description:
        'Heritage BIS-hallmarked gold, polki, and solitaire showroom on Palace Road, Rajkot, renowned for bridal heirloom craftsmanship and transparent pricing.',
      address: 'Palace Road, Near Trikon Baug, Rajkot',
      landmark: 'Near Trikon Baug Circle',
      lat: 22.2974,
      lng: 70.8021,
      gstin: '24SWARN1234F1Z5',
      openingHours: 'Mon–Sat: 10:30 AM – 8:30 PM',
      website: 'https://swarnamahal.localji.in',
      highlights: 'BIS 916 Hallmarked • IGI certified diamonds • Bridal lounge • Custom engraving',
      priceRange: '₹₹₹ • Fine Jewellery',
      images: [
        'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1601121141799-c70460d2d8b2?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: '25% Off Making Charges',
      offerDesc: 'Save 25% on making charges across 22K gold and diamond jewellery.',
      terms: 'Valid on purchases above ₹10,000. Max discount ₹2,500.',
      discountType: 'percentage',
      discountValue: 25,
      minPurchase: 10000,
      maxDiscount: 2500,
      totalLimit: 60,
    },
    {
      ownerName: 'Roshni Zaveri',
      ownerEmail: 'kundankraft.rajkot@localji.in',
      phone: '9825011006',
      city: 'Rajkot',
      businessName: 'KundanKraft Silver Studio',
      categoryName: 'Jewellery',
      description:
        'Artisanal 925 sterling silver, oxidised jhumkas, and contemporary jadau studio on Amin Marg designed for everyday elegance and gifting.',
      address: 'Amin Marg, Near Panchvati Circle, Rajkot',
      landmark: 'Opposite Panchvati Circle',
      lat: 22.2896,
      lng: 70.7864,
      gstin: '24KUNDN1234F1Z6',
      openingHours: 'Mon–Sun: 11:00 AM – 9:00 PM',
      website: 'https://kundankraft.localji.in',
      highlights: '925 Sterling Silver • Hypoallergenic • Gift boxes • Lifetime polish',
      priceRange: '₹₹ • ₹800–₹4,500',
      images: [
        'https://images.unsplash.com/photo-1535632066927-ab7c9ab60908?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: '20% Off Silver & Jadau Sets',
      offerDesc: 'Flat 20% off sterling silver rings, bracelets, and earrings.',
      terms: 'Minimum purchase ₹1,500. Max discount ₹600.',
      discountType: 'percentage',
      discountValue: 20,
      minPurchase: 1500,
      maxDiscount: 600,
      totalLimit: 100,
    },
    {
      ownerName: 'Viral Gajjar',
      ownerEmail: 'teakcraft.rajkot@localji.in',
      phone: '9825011007',
      city: 'Rajkot',
      businessName: 'TeakCraft Living Studio',
      categoryName: 'Furniture',
      description:
        'Bespoke solid Burma teakwood furniture gallery on Gondal Road featuring handcrafted lounge sofas, six-seater dining tables, and carved consoles.',
      address: 'Gondal Road, Near Bhakti Nagar Circle, Rajkot',
      landmark: 'Next to Bhakti Nagar Circle',
      lat: 22.2831,
      lng: 70.8012,
      gstin: '24TEAKC1234F1Z7',
      openingHours: 'Mon–Sun: 10:00 AM – 8:30 PM',
      website: 'https://teakcraft.localji.in',
      highlights: 'Seasoned teakwood • Custom upholstery • Free Rajkot delivery • 5-year warranty',
      priceRange: '₹₹₹ • Home Furniture',
      images: [
        'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1538688525198-9b88f6f53126?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: 'Flat ₹2,000 Off Sofas & Dining',
      offerDesc: 'Save ₹2,000 on living room sofas, coffee tables, and dining sets.',
      terms: 'Valid on orders above ₹15,000. Includes free city delivery.',
      discountType: 'fixed',
      discountValue: 2000,
      minPurchase: 15000,
      maxDiscount: 2000,
      totalLimit: 50,
    },
    {
      ownerName: 'Dhruv Panchal',
      ownerEmail: 'modnest.rajkot@localji.in',
      phone: '9825011008',
      city: 'Rajkot',
      businessName: 'ModNest Home & Decor',
      categoryName: 'Furniture',
      description:
        'Modern modular workspace, accent armchairs, rattan lamps, and minimalist storage units on 150 Feet Ring Road built for compact urban homes.',
      address: '150 Feet Ring Road, Near Nana Mava Circle, Rajkot',
      landmark: 'Near Nana Mava Circle',
      lat: 22.2752,
      lng: 70.7712,
      gstin: '24MODNT1234F1Z8',
      openingHours: 'Mon–Sun: 10:30 AM – 9:00 PM',
      website: 'https://modnest.localji.in',
      highlights: 'Ergonomic chairs • Modular shelving • Same-day assembly • Interior styling',
      priceRange: '₹₹ • ₹2,500–₹25,000',
      images: [
        'https://images.unsplash.com/photo-1586023492125-27b2c045efd7?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: '15% Off Study Desks & Chairs',
      offerDesc: 'Enjoy 15% off ergonomic chairs, study desks, and accent lighting.',
      terms: 'Minimum bill ₹3,000. Max discount ₹1,200.',
      discountType: 'percentage',
      discountValue: 15,
      minPurchase: 3000,
      maxDiscount: 1200,
      totalLimit: 80,
    },
    {
      ownerName: 'Neel Bhatt',
      ownerEmail: 'sonicwave.rajkot@localji.in',
      phone: '9825011009',
      city: 'Rajkot',
      businessName: 'SonicWave Audio & Tech',
      categoryName: 'Electronics',
      description:
        'Audiophile listening bar and authorized electronics store on Tagore Road stocking wireless ANC headphones, studio monitors, and smartwatches.',
      address: 'Tagore Road, Near Astron Chowk, Rajkot',
      landmark: 'Near Astron Chowk',
      lat: 22.2925,
      lng: 70.7931,
      gstin: '24SONIC1234F1Z9',
      openingHours: 'Mon–Sun: 10:00 AM – 9:00 PM',
      website: 'https://sonicwave.localji.in',
      highlights: 'Live sound demo bar • Official brand warranty • Instant GST billing • EMI',
      priceRange: '₹₹₹ • ₹1,200+',
      images: [
        'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: '15% Off Headphones & Smartwatches',
      offerDesc: 'Save 15% on flagship wireless headphones and fitness wearables.',
      terms: 'Valid on purchases above ₹1,500. Max discount ₹750.',
      discountType: 'percentage',
      discountValue: 15,
      minPurchase: 1500,
      maxDiscount: 750,
      totalLimit: 100,
    },
    {
      ownerName: 'Ritik Kansara',
      ownerEmail: 'pixelpulse.rajkot@localji.in',
      phone: '9825011010',
      city: 'Rajkot',
      businessName: 'PixelPulse Gadget Hub',
      categoryName: 'Electronics',
      description:
        'One-stop smartphone, laptop accessories, GaN fast chargers, and gaming peripherals hub on University Road with express screen & battery service.',
      address: 'University Road, Near Indira Circle, Rajkot',
      landmark: 'Opposite Indira Circle',
      lat: 22.2864,
      lng: 70.7689,
      gstin: '24PIXEL1234F1Z0',
      openingHours: 'Mon–Sun: 10:00 AM – 9:30 PM',
      website: 'https://pixelpulse.localji.in',
      highlights: 'Genuine GaN chargers • Mechanical keyboards • Express service • Student offers',
      priceRange: '₹₹ • ₹500+',
      images: [
        'https://images.unsplash.com/photo-1519389950473-47ba0277781c?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1546868871-7041f2a55e12?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: 'Flat ₹750 Off Tech Accessories',
      offerDesc: 'Instant ₹750 off mechanical keyboards, powerbanks, and hubs.',
      terms: 'Valid on minimum bill of ₹3,500.',
      discountType: 'fixed',
      discountValue: 750,
      minPurchase: 3500,
      maxDiscount: 750,
      totalLimit: 90,
    },
    {
      ownerName: 'Aashka Thakkar',
      ownerEmail: 'velvetbloom.rajkot@localji.in',
      phone: '9825011011',
      city: 'Rajkot',
      businessName: 'VelvetBloom Salon & Aesthetics',
      categoryName: 'Beauty',
      description:
        'Luxury unisex hair, skin, and nail studio on Amin Marg offering botanical keratin treatments, Korean glass-skin facials, and precision styling.',
      address: 'Amin Marg, Near Kotecha Chowk, Rajkot',
      landmark: 'Near Kotecha Chowk',
      lat: 22.2903,
      lng: 70.7885,
      gstin: '24VELVT1234F1Z1',
      openingHours: 'Tue–Sun: 10:00 AM – 8:30 PM',
      website: 'https://velvetbloom.localji.in',
      highlights: 'Hydra-facial suite • Ammonia-free color • Sterilized tools • Bridal studio',
      priceRange: '₹₹₹ • ₹1,200 average',
      images: [
        'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: 'Flat ₹300 Off Hair & Hydra-Facials',
      offerDesc: 'Save ₹300 on haircuts, keratin care, and hydra-facial rituals.',
      terms: 'Minimum bill ₹999. Prior appointment recommended.',
      discountType: 'fixed',
      discountValue: 300,
      minPurchase: 999,
      maxDiscount: 300,
      totalLimit: 100,
    },
    {
      ownerName: 'Simran Sodha',
      ownerEmail: 'noor.rajkot@localji.in',
      phone: '9825011012',
      city: 'Rajkot',
      businessName: 'Noor Botanicals Spa',
      categoryName: 'Beauty',
      description:
        'Tranquil Ayurvedic & aromatherapy day spa on Race Course Ring Road specializing in deep-tissue rituals, saffron body polishes, and stress-relief therapies.',
      address: 'Race Course Ring Road, Rajkot',
      landmark: 'Opposite Race Course Gate 2',
      lat: 22.3016,
      lng: 70.7939,
      gstin: '24NOORS1234F1Z2',
      openingHours: 'Mon–Sun: 10:00 AM – 8:30 PM',
      website: 'https://noorbotanicals.localji.in',
      highlights: 'Private therapy suites • Pure essential oils • Steam & shower • Herbal tea',
      priceRange: '₹₹₹ • ₹1,500 average',
      images: [
        'https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1544161515-4ab6ce6db874?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: '25% Off Spa & Wellness Rituals',
      offerDesc: 'Enjoy 25% off full-body aromatherapy and skin glow packages.',
      terms: 'Valid on therapies above ₹1,200. Max discount ₹500.',
      discountType: 'percentage',
      discountValue: 25,
      minPurchase: 1200,
      maxDiscount: 500,
      totalLimit: 85,
    },
    {
      ownerName: 'Kabir Rathod',
      ownerEmail: 'pulseforge.rajkot@localji.in',
      phone: '9825011013',
      city: 'Rajkot',
      businessName: 'PulseForge Athletic Club',
      categoryName: 'Fitness',
      description:
        'High-performance strength & conditioning club on Kalawad Road featuring Olympic lifting racks, sled turf, HIIT zones, and certified personal trainers.',
      address: 'Kalawad Road, Near KKV Hall, Rajkot',
      landmark: 'Beside KKV Hall',
      lat: 22.2889,
      lng: 70.7794,
      gstin: '24PULSE1234F1Z3',
      openingHours: 'Mon–Sat: 5:30 AM – 10:00 PM',
      website: 'https://pulseforge.localji.in',
      highlights: 'Olympic lifting bays • Turf track • InBody scan • Certified coaches',
      priceRange: '₹₹₹ • ₹1,800/month',
      images: [
        'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: '30% Off Gym & Transformation Passes',
      offerDesc: 'Save 30% on monthly, quarterly, and coached starter memberships.',
      terms: 'Valid on plans above ₹1,500. Max discount ₹750.',
      discountType: 'percentage',
      discountValue: 30,
      minPurchase: 1500,
      maxDiscount: 750,
      totalLimit: 100,
    },
    {
      ownerName: 'Mehek Desai',
      ownerEmail: 'zencore.rajkot@localji.in',
      phone: '9825011014',
      city: 'Rajkot',
      businessName: 'ZenCore Movement Studio',
      categoryName: 'Fitness',
      description:
        'Sunlit reformer pilates, aerial yoga, and mobility training studio on Sadhu Vaswani Road built for posture, core strength, and mindful recovery.',
      address: 'Sadhu Vaswani Road, Near Raiya Circle, Rajkot',
      landmark: 'Near Raiya Circle',
      lat: 22.2994,
      lng: 70.7642,
      gstin: '24ZENCR1234F1Z4',
      openingHours: 'Mon–Sat: 6:00 AM – 9:00 PM',
      website: 'https://zencore.localji.in',
      highlights: 'Reformer pilates • Small-group batches • Mobility coaching • Locker showers',
      priceRange: '₹₹ • ₹1,400/month',
      images: [
        'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: 'Flat ₹500 Off Pilates & Yoga Packs',
      offerDesc: 'Instant ₹500 off 8-class and monthly unlimited studio packs.',
      terms: 'Valid on packs above ₹1,500.',
      discountType: 'fixed',
      discountValue: 500,
      minPurchase: 1500,
      maxDiscount: 500,
      totalLimit: 90,
    },
    {
      ownerName: 'Devrat Sinh',
      ownerEmail: 'imperial.rajkot@localji.in',
      phone: '9825011015',
      city: 'Rajkot',
      businessName: 'The Imperial Courtyard Hotel',
      categoryName: 'Hotels',
      description:
        'Upscale business and family hotel on 150 Feet Ring Road, Rajkot offering plush king suites, rooftop pool deck, banquet halls, and 24-hour dining.',
      address: '150 Feet Ring Road, Near Indira Circle, Rajkot',
      landmark: 'Near Indira Circle',
      lat: 22.2858,
      lng: 70.7705,
      gstin: '24IMPER1234F1Z5',
      openingHours: 'Open 24 Hours',
      website: 'https://imperialcourtyard.localji.in',
      highlights: 'Rooftop pool • Complimentary breakfast • Executive lounge • Airport pickup',
      priceRange: '₹₹₹ • ₹4,500/night',
      images: [
        'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: '25% Off Weekend Stays & Buffet',
      offerDesc: 'Enjoy 25% off deluxe room bookings and Sunday brunch buffets.',
      terms: 'Valid on bookings above ₹3,000. Max discount ₹1,500.',
      discountType: 'percentage',
      discountValue: 25,
      minPurchase: 3000,
      maxDiscount: 1500,
      totalLimit: 70,
    },
    {
      ownerName: 'Rohan Lakhani',
      ownerEmail: 'regency.rajkot@localji.in',
      phone: '9825011016',
      city: 'Rajkot',
      businessName: 'Regency Crest Boutique Stay',
      categoryName: 'Hotels',
      description:
        'Boutique city-center hotel on Dr. Yagnik Road designed for business travelers and weekend guests, featuring soundproof rooms and artisanal breakfast.',
      address: 'Dr. Yagnik Road, Near Jagnath Chowk, Rajkot',
      landmark: 'Opposite Jagnath Chowk',
      lat: 22.2951,
      lng: 70.7995,
      gstin: '24REGNC1234F1Z6',
      openingHours: 'Open 24 Hours',
      website: 'https://regencycrest.localji.in',
      highlights: 'Central Rajkot location • High-speed Wi-Fi • Late check-out • Cafe lounge',
      priceRange: '₹₹₹ • ₹3,600/night',
      images: [
        'https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=900&q=80',
        'https://images.unsplash.com/photo-1618773928121-c32242e63f39?auto=format&fit=crop&w=900&q=80',
      ],
      offerTitle: 'Flat ₹1,000 Off Boutique Suites',
      offerDesc: 'Save ₹1,000 on executive suites with complimentary breakfast.',
      terms: 'Minimum booking ₹3,500. Subject to room availability.',
      discountType: 'fixed',
      discountValue: 1000,
      minPurchase: 3500,
      maxDiscount: 1000,
      totalLimit: 60,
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
          "INSERT INTO users (name, email, phone, password_hash, role, city) VALUES (?, ?, ?, ?, 'merchant', 'Rajkot')",
        )
        .run(biz.ownerName, biz.ownerEmail, biz.phone, merchHash);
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
          ) VALUES (?, ?, ?, ?, ?, ?, 'openstreetmap', 'Rajkot', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'approved')`,
        )
        .run(
          ownerId,
          biz.businessName,
          cat?.id || 1,
          biz.description,
          biz.address,
          biz.landmark || '',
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
    }
  }

  const brandCount = db.prepare('SELECT COUNT(*) AS cnt FROM brand_offers').get();
  if (brandCount.cnt === 0) {
    const bFrom = new Date(Date.now() - 86400000).toISOString();
    const bUntil = new Date(Date.now() + 45 * 86400000).toISOString();
    const insertBrand = db.prepare(
      `INSERT INTO brand_offers (
        brand_name, title, description, coupon_code, redemption_url, terms, valid_from, valid_until, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active')`,
    );
    insertBrand.run(
      'Tata CLiQ',
      'Flat 15% Off Fashion & Jewellery',
      'Exclusive partner savings across curated ethnic and western collections.',
      'CLIQ15LOCAL',
      'https://www.tatacliq.com',
      'Minimum order ₹1,499 on Tata CLiQ app or web.',
      bFrom,
      bUntil,
    );
    insertBrand.run(
      'Nykaa',
      'Extra ₹250 Off Beauty & Skincare',
      'Save on serums, fragrances, and salon-grade haircare.',
      'NYKAA250',
      'https://www.nykaa.com',
      'Valid on minimum cart value of ₹1,199.',
      bFrom,
      bUntil,
    );
    insertBrand.run(
      'Pepperfry',
      'Flat ₹500 Off Home & Furniture',
      'Instant savings on accent chairs, lamps, and living room decor.',
      'PEPPER500',
      'https://www.pepperfry.com',
      'Valid on minimum spend of ₹3,999.',
      bFrom,
      bUntil,
    );
    insertBrand.run(
      'Croma',
      '10% Instant Off Audio & Electronics',
      'Promo discount on headphones, smartwatches, and accessories.',
      'CROMA10',
      'https://www.croma.com',
      'Valid on accessories above ₹1,999. Max discount ₹1,000.',
      bFrom,
      bUntil,
    );
  }

  // Seed fresh reviews across all approved Rajkot merchants
  const reviewCount = db.prepare('SELECT COUNT(*) AS cnt FROM reviews').get();
  if (reviewCount.cnt === 0) {
    const allCustomers = db
      .prepare("SELECT id FROM users WHERE role = 'customer' ORDER BY id ASC")
      .all();
    const allMerchants = db
      .prepare("SELECT id FROM merchants WHERE status = 'approved' ORDER BY id ASC")
      .all();

    const sampleComments = [
      [5, 'Smooth QR redemption at the counter and genuine discount on the final bill.'],
      [5, 'Great place in Rajkot! Clean ambiance, polite staff, and solid savings.'],
      [4, 'Loved the quality and quick checkout with the Localji pass.'],
      [5, 'One of my go-to spots in the neighborhood. Totally worth visiting.'],
      [4, 'Good experience overall and transparent offer terms with zero hassle.'],
    ];

    const insertReview = db.prepare(
      'INSERT INTO reviews (merchant_id, user_id, rating, comment) VALUES (?, ?, ?, ?)',
    );
    for (let mIdx = 0; mIdx < allMerchants.length; mIdx += 1) {
      const m = allMerchants[mIdx];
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
