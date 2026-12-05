export const STORE_CONFIG = {
  STORE_NAME: 'New Sujan Store',
  LEGAL_NAME: 'New Sujan Store',
  BRAND_TAGLINE: 'Traditional & Ceremonial Boutique',
  LOCATION_SHORT: 'Chamati, Kathmandu',
  WHATSAPP_NUMBER: '9779851237839',
  DISPLAY_PHONE: '+977 9851237839',
  ORDER_EMAIL: 'Sthapit.Rojan@gmail.com',
  CONTACT_EMAIL: 'Sujan.store.np@gmail.com',
  ORDER_CC_EMAILS: 'Sujan.store.np@gmail.com,unisha.karanjit@gmail.com',
  SITE_BASE_URL: 'https://sujanstore.com.np/',
  LIVE_SHEET_CSV_URL:
    'https://docs.google.com/spreadsheets/d/1Oghzph9BTPKGlJ-YbD9wvcZWHJtdoj4fU5Rlc9QTsio/export?format=csv&gid=0',
  CATEGORY_ORDER: [
    ['Mala', 'Ceremonial Mala & Garlands'],
    ['Pote', 'Ceremonial Mala & Garlands'],
    ['Bag', 'Bags & Makhmal Clutches'],
    ['Nariwol set', 'Nariwol & Bridal Sets'],
    ['Set', 'Nariwol & Bridal Sets'],
    ['Ghumto', 'Nariwol & Bridal Sets'],
    ['Crown', 'Nariwol & Bridal Sets'],
    ['Dhago', 'Traditional Dhago'],
    ['Bangle', 'Bangles & Traditional Jewelry'],
    ['Natthi', 'Bangles & Traditional Jewelry'],
    ['Saree Pin', 'Bangles & Traditional Jewelry'],
    ['Hair Pin', 'Bangles & Traditional Jewelry'],
    ['Tika', 'Ceremonial Essentials'],
    ['Saptarangi Tika', 'Ceremonial Essentials'],
    ['Sindur', 'Ceremonial Essentials'],
    ['Sindur Chopne', 'Ceremonial Essentials'],
    ['Ala', 'Ceremonial Essentials'],
    ['Shoes', 'Footwear'],
    ['Kajal', 'Beauty & Cosmetics'],
    ['Blush', 'Beauty & Cosmetics'],
    ['Mascara', 'Beauty & Cosmetics'],
    ['Nail Polish', 'Beauty & Cosmetics'],
  ] as const,
  SOCIAL_LINKS: [
    { label: 'Facebook', url: 'https://www.facebook.com/sujanstore.makhan' },
    { label: 'Instagram', url: 'https://instagram.com/store_sujan' },
    { label: 'TikTok', url: 'https://tiktok.com/@sujan_store' },
    { label: 'Daraz Store', url: 'https://www.daraz.com.np/shop/qph7mfs9' },
    { label: 'Linktree', url: 'https://linktr.ee/SujanStore' },
  ] as const,
};

export const GROUP_TO_SECTION: Record<string, string> = Object.fromEntries(
  STORE_CONFIG.CATEGORY_ORDER
);

export const SECTION_ORDER: string[] = Array.from(
  new Set(STORE_CONFIG.CATEGORY_ORDER.map(([, section]) => section))
);

export const SORT_LABELS: Record<string, string> = {
  FEATURED: 'Featured',
  NEW_FIRST: 'New Arrivals',
  PRICE_ASC: 'Price: Low to High',
  PRICE_DESC: 'Price: High to Low',
};
