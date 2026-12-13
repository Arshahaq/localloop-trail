// Curated original & Wikimedia Commons LocalLoop photography stored in web/public/images/.
// Every asset is locally served for fast, reliable, offline-capable rendering.
export const PHOTOS: Record<string, string> = {
  // Hero & Editorial
  'karnataka-hero': '/images/hero/karnataka-hero.jpg',
  'artisan-community': '/images/community/artisan-community.jpg',
  'cta-western-ghats': '/images/community/cta-western-ghats.jpg',

  // Karnataka Destinations
  coorg: '/images/destinations/coorg.jpg',
  hampi: '/images/destinations/hampi.jpg',
  gokarna: '/images/destinations/gokarna.jpg',
  chikmagalur: '/images/destinations/chikmagalur.jpg',
  mysuru: '/images/destinations/mysuru.jpg',
  udupi: '/images/destinations/udupi.jpg',
  badami: '/images/destinations/badami.jpg',
  sakleshpur: '/images/destinations/sakleshpur.jpg',
  dandeli: '/images/destinations/dandeli.jpg',
  'jog-falls': '/images/destinations/jog-falls.jpg',
  'gokarna-kudle': '/images/destinations/gokarna-kudle.jpg',
  'gokarna-om': '/images/destinations/gokarna-om.jpg',
  'murudeshwar-photo': '/images/destinations/murudeshwar-photo.jpg',
  'halebidu-photo': '/images/destinations/halebidu-photo.jpg',
  'bidar-photo': '/images/destinations/bidar-photo.jpg',
  'kabini-photo': '/images/destinations/kabini-photo.jpg',

  // Hidden Gems
  anegundi: '/images/destinations/anegundi.jpg',
  melkote: '/images/destinations/melkote.jpg',
  kemmangundi: '/images/destinations/kemmangundi.jpg',
  murudeshwar: '/images/destinations/murudeshwar.svg',
  halebidu: '/images/destinations/halebidu.svg',
  bidar: '/images/destinations/bidar.svg',
  kabini: '/images/destinations/kabini.svg',

  // Homestays (by title slug & destination fallback)
  'estate-bungalow-stay': '/images/homestays/coorg-bungalow.jpg',
  'kodava-family-home': '/images/homestays/coorg-kodava.jpg',
  'riverside-courtyard-rooms': '/images/homestays/hampi-courtyard.jpg',
  'village-guesthouse': '/images/homestays/anegundi-guesthouse.jpg',
  'coastal-cottage': '/images/homestays/gokarna-cottage.jpg',
  'heritage-house-rooms': '/images/homestays/udupi-heritage.jpg',
  'hillside-planter-s-home': '/images/homestays/chikmagalur-planter.jpg',
  'ghat-view-cottage': '/images/homestays/sakleshpur-ghat.jpg',
  'kudle-garden-cottage': '/images/homestays/gokarna-cottage.jpg',
  'om-cove-rooms': '/images/homestays/gokarna-cottage.jpg',
  'temple-lane-guesthouse': '/images/homestays/udupi-heritage.jpg',
  'mango-grove-homestay': '/images/homestays/hampi-courtyard.jpg',
  'bazaar-lane-rooms': '/images/homestays/hampi-courtyard.jpg',
  'rainforest-edge-cottage': '/images/homestays/coorg-bungalow.jpg',
  'misty-ridge-family-stay': '/images/homestays/coorg-kodava.jpg',
  'malpe-coast-family-rooms': '/images/homestays/udupi-heritage.jpg',

  // Experiences (by destination+category and category fallback)
  coorgplantation: '/images/experiences/plantation-walk.jpg',
  coorgcooking: '/images/experiences/cooking.jpg',
  hampivillage_walk: '/images/experiences/village-walk.jpg',
  anegundicraft: '/images/experiences/craft.jpg',
  udupifood: '/images/experiences/food.jpg',
  gokarnavillage_walk: '/images/experiences/village-walk.jpg',
  mysurupottery: '/images/experiences/pottery.jpg',
  chikmagalurnature_walk: '/images/experiences/nature-walk.jpg',
  plantation: '/images/experiences/plantation-walk.jpg',
  cooking: '/images/experiences/cooking.jpg',
  pottery: '/images/experiences/pottery.jpg',
  village_walk: '/images/experiences/village-walk.jpg',
  food: '/images/experiences/food.jpg',
  craft: '/images/experiences/craft.jpg',
  nature_walk: '/images/experiences/nature-walk.jpg',
  performing_arts: '/images/community/artisan-community.jpg',
};

export const PHOTO_ATTRIBUTIONS: Record<string, { creator: string; sourceUrl: string; license: string; licenseUrl: string }> = {
  '/images/destinations/gokarna-kudle.jpg': {
    creator: 'Devender Goyal',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Strawberry_Farms,_Kudle_Beach,_Gokarna_03.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  '/images/destinations/gokarna-om.jpg': {
    creator: 'Sourabh.biswas003',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:PXL_20260103_101009613_People_and_Beach_Om_Beach_Gokarna,_Karnataka_35.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  '/images/destinations/murudeshwar-photo.jpg': {
    creator: 'A.Murali',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Mhatobar_Shri_Murudeshwar_Temple,_Karnataka_02.jpg',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
  '/images/destinations/halebidu-photo.jpg': {
    creator: 'A.Murali',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Carvings,_Hoysaleswara_Temple_16,_Halebidu,_Karnataka_15.jpg',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
  '/images/destinations/bidar-photo.jpg': {
    creator: 'iMahesh',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Bidar_Fort_Museum.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  '/images/destinations/kabini-photo.jpg': {
    creator: 'Arron Menezes',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Antarasante_Kabini_Backwaters.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  '/images/hero/karnataka-hero.jpg': {
    creator: 'Pradyumnakp',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Mystic_Layers_of_Agumbe.jpg',
    license: 'CC0 1.0',
    licenseUrl: 'https://creativecommons.org/publicdomain/zero/1.0/',
  },
  '/images/destinations/udupi.jpg': {
    creator: 'Ms Sarah Welch',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Sri_Krishna_Matha_(Monastery)_and_temple,_Udupi_Karnataka.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
  '/images/destinations/badami.jpg': {
    creator: 'Sandip Dey',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Cave_Temple_3,_Badami.JPG',
    license: 'CC BY 3.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/3.0/',
  },
  '/images/destinations/kemmangundi.jpg': {
    creator: 'Dinesh Valke',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:..._view_from_Kemmangundi_(30311054433).jpg',
    license: 'CC BY-SA 2.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/2.0/',
  },
  '/images/homestays/anegundi-guesthouse.jpg': {
    creator: 'Vyacheslav Argenberg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Hampi_village,_Karnataka,_India.jpg',
    license: 'CC BY 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  },
  '/images/experiences/village-walk.jpg': {
    creator: 'Ingo Mehling',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Anegundi_-_Rice_Farmers_-_2.jpg',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/',
  },
};

export function slugifyTitle(title: string): string {
  return title
    .replace(/\s*\(demo\)\s*/gi, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export const photoFor = (slug: string, fallbackSlug?: string): string | undefined =>
  PHOTOS[slug] ?? (fallbackSlug ? PHOTOS[fallbackSlug] : undefined);
