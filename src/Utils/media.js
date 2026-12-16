const CATEGORY_IMAGES = {
  Fashion:
    'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80',
  Jewellery:
    'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&w=800&q=80',
  Furniture:
    'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80',
  Electronics:
    'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=800&q=80',
  Restaurants:
    'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80',
  Beauty:
    'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=800&q=80',
  Fitness:
    'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80',
  Hotels:
    'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
  'Food & Dining':
    'https://images.unsplash.com/photo-1513104890138-7c749659a591?auto=format&fit=crop&w=800&q=80',
  'Cafes & Bakery':
    'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=800&q=80',
  'Salon & Spa':
    'https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=800&q=80',
  'Fitness & Gym':
    'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?auto=format&fit=crop&w=800&q=80',
  'Fashion & Retail':
    'https://images.unsplash.com/photo-1441986300917-64674bd600d8?auto=format&fit=crop&w=800&q=80',
  Groceries:
    'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80',
  Entertainment:
    'https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?auto=format&fit=crop&w=800&q=80',
};

const BRAND_IMAGES = {
  'Tata CLiQ':
    'https://images.unsplash.com/photo-1483985988635-767283938640?auto=format&fit=crop&w=800&q=80',
  Nykaa:
    'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?auto=format&fit=crop&w=800&q=80',
  Pepperfry:
    'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=800&q=80',
  Croma:
    'https://images.unsplash.com/photo-1498049794561-7780e7231661?auto=format&fit=crop&w=800&q=80',
};

const DEFAULT_OFFER_IMAGE =
  'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=800&q=80';

export const getOfferImageUri = item => {
  if (item?.image_url) {
    return item.image_url;
  }
  const merchantImgs = parseMerchantImages({ images_json: item?.merchant_images_json || item?.images_json });
  if (merchantImgs.length > 0) {
    return merchantImgs[0];
  }
  if (item?.category_name && CATEGORY_IMAGES[item.category_name]) {
    return CATEGORY_IMAGES[item.category_name];
  }
  return DEFAULT_OFFER_IMAGE;
};

export const parseMerchantImages = item => {
  if (item?.images_json) {
    try {
      const parsed =
        typeof item.images_json === 'string'
          ? JSON.parse(item.images_json)
          : item.images_json;
      if (Array.isArray(parsed)) {
        return parsed.filter(uri => typeof uri === 'string' && uri.trim().length > 0);
      }
    } catch (_e) {
      // fallback below
    }
  }
  return [];
};

export const getMerchantImages = item => {
  const parsed = parseMerchantImages(item);
  if (parsed.length > 0) {
    return parsed;
  }
  return [getMerchantImageUri(item)];
};

export const getMerchantImageUri = item => {
  if (item?.image_url) {
    return item.image_url;
  }
  if (item?.images_json) {
    try {
      const parsed =
        typeof item.images_json === 'string'
          ? JSON.parse(item.images_json)
          : item.images_json;
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed[0];
      }
    } catch (_e) {
      // fallback below
    }
  }
  if (item?.category_name && CATEGORY_IMAGES[item.category_name]) {
    return CATEGORY_IMAGES[item.category_name];
  }
  return DEFAULT_OFFER_IMAGE;
};

export const getBrandImageUri = item => {
  if (item?.image_url) {
    return item.image_url;
  }
  if (item?.brand_name && BRAND_IMAGES[item.brand_name]) {
    return BRAND_IMAGES[item.brand_name];
  }
  return DEFAULT_OFFER_IMAGE;
};

export const getCategoryImageUri = categoryName => {
  return CATEGORY_IMAGES[categoryName] || DEFAULT_OFFER_IMAGE;
};

const CATEGORY_ICON_IMAGES = {
  'Food & Dining': require('../assets/images/categories/food_dining.png'),
  'Cafes & Bakery': require('../assets/images/categories/cafe_bakery.png'),
  'Cafe & Bakery': require('../assets/images/categories/cafe_bakery.png'),
  'Salon & Spa': require('../assets/images/categories/salon_spa.png'),
  'Fitness & Gym': require('../assets/images/categories/fitness_gym.png'),
  'Fashion & Retail': require('../assets/images/categories/fashion_retail.png'),
  Electronics: require('../assets/images/categories/electronics.png'),
  Groceries: require('../assets/images/categories/groceries.png'),
  Entertainment: require('../assets/images/categories/entertainment.png'),
};

export const getCategoryIconSource = categoryName => {
  if (!categoryName) {
    return null;
  }
  return CATEGORY_ICON_IMAGES[categoryName] || null;
};
