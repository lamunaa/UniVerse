import type { RegionName, UniversityProfile } from '../types/universe';

const IMG = {
  mit: '/src/assets/images/campus_mit_dome_1795945476615.jpg',
  liberalArts: '/src/assets/images/campus_liberal_arts_1795949866645.jpg',
  toronto: '/src/assets/images/campus_toronto_hart_1795945478052.jpg',
  oxford: '/src/assets/images/campus_oxford_quad_1795945476488.jpg',
  tum: '/src/assets/images/campus_tum_munich_1795945477897.jpg',
  nordicAlpine: '/src/assets/images/campus_nordic_alpine_1795949866194.jpg',
  mediterranean: '/src/assets/images/campus_mediterranean_1795949866177.jpg',
  eastAsia: '/src/assets/images/campus_east_asia_1795949863733.jpg',
  southeastAsia: '/src/assets/images/campus_southeast_asia_1795949864029.jpg',
  lums: '/src/assets/images/campus_lums_lahore_1795945477359.jpg',
  melbourne: '/src/assets/images/campus_melbourne_sandstone_1795945478797.jpg',
  middleEast: '/src/assets/images/campus_middle_east_1795949865012.jpg',
  latinAmerica: '/src/assets/images/campus_latin_america_1795949864920.jpg',
  africa: '/src/assets/images/campus_africa_hub_1795949865236.jpg',
} as const;

const MEDITERRANEAN_COUNTRIES = new Set([
  'Italy',
  'Spain',
  'Portugal',
  'Greece',
  'Malta',
  'Cyprus',
  'Croatia',
  'Albania',
  'Montenegro',
  'Vatican City',
  'San Marino',
]);

const NORDIC_ALPINE_COUNTRIES = new Set([
  'Switzerland',
  'Austria',
  'Norway',
  'Sweden',
  'Finland',
  'Denmark',
  'Iceland',
  'Estonia',
  'Latvia',
  'Lithuania',
  'Liechtenstein',
  'Greenland',
  'Faroe Islands',
]);

const UK_IRELAND_COUNTRIES = new Set(['United Kingdom', 'Ireland']);

const EAST_ASIA_COUNTRIES = new Set([
  'Japan',
  'South Korea',
  'China',
  'Taiwan',
  'Hong Kong',
  'Macao',
  'Mongolia',
  'North Korea',
]);

const SOUTHEAST_ASIA_COUNTRIES = new Set([
  'Singapore',
  'Malaysia',
  'Indonesia',
  'Thailand',
  'Vietnam',
  'Philippines',
  'Brunei',
  'Cambodia',
  'Laos',
  'Myanmar',
  'Timor-Leste',
]);

const NORTH_AFRICA_COUNTRIES = new Set(['Egypt', 'Morocco', 'Tunisia', 'Algeria', 'Libya']);

function hashSeed(input: string): number {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

export function resolveCampusImageUrl(uni: Pick<UniversityProfile, 'id' | 'name' | 'country' | 'region' | 'imageUrl'>): string {
  if (uni.imageUrl && uni.imageUrl.trim().length > 0) {
    return uni.imageUrl;
  }

  const key = hashSeed(`${uni.id}|${uni.name}|${uni.country}`);
  const country = uni.country;
  const region: RegionName = uni.region;
  const lowerName = uni.name.toLowerCase();

  let pool: string[];

  if (region === 'North America') {
    if (
      lowerName.includes('technology') ||
      lowerName.includes('polytechnic') ||
      lowerName.includes('engineering') ||
      lowerName.includes('science')
    ) {
      pool = [IMG.mit, IMG.toronto, IMG.tum];
    } else if (country === 'Canada') {
      pool = [IMG.toronto, IMG.liberalArts, IMG.mit];
    } else {
      pool = [IMG.liberalArts, IMG.mit, IMG.toronto];
    }
  } else if (region === 'Europe') {
    if (MEDITERRANEAN_COUNTRIES.has(country)) {
      pool = [IMG.mediterranean, IMG.oxford];
    } else if (NORDIC_ALPINE_COUNTRIES.has(country)) {
      pool = [IMG.nordicAlpine, IMG.tum];
    } else if (UK_IRELAND_COUNTRIES.has(country)) {
      pool = [IMG.oxford, IMG.liberalArts, IMG.toronto];
    } else {
      pool = [IMG.tum, IMG.oxford, IMG.nordicAlpine, IMG.mediterranean];
    }
  } else if (region === 'Asia') {
    if (EAST_ASIA_COUNTRIES.has(country)) {
      pool = [IMG.eastAsia, IMG.tum];
    } else if (SOUTHEAST_ASIA_COUNTRIES.has(country)) {
      pool = [IMG.southeastAsia, IMG.eastAsia];
    } else {
      pool = [IMG.lums, IMG.eastAsia];
    }
  } else if (region === 'Australia') {
    if (country === 'Australia' || country === 'New Zealand') {
      pool = [IMG.melbourne, IMG.nordicAlpine];
    } else {
      pool = [IMG.southeastAsia, IMG.melbourne];
    }
  } else if (region === 'Middle East') {
    pool = [IMG.middleEast, IMG.mediterranean];
  } else if (region === 'Latin America') {
    if (
      country === 'Jamaica' ||
      country === 'Barbados' ||
      country === 'Bahamas' ||
      country === 'Trinidad and Tobago' ||
      country === 'Grenada' ||
      country === 'Saint Lucia' ||
      country === 'Antigua and Barbuda' ||
      country === 'Dominica'
    ) {
      pool = [IMG.southeastAsia, IMG.latinAmerica];
    } else {
      pool = [IMG.latinAmerica, IMG.mediterranean];
    }
  } else {
    // Africa
    if (NORTH_AFRICA_COUNTRIES.has(country)) {
      pool = [IMG.middleEast, IMG.africa];
    } else {
      pool = [IMG.africa, IMG.lums];
    }
  }

  return pool[key % pool.length];
}
