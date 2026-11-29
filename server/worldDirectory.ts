import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { INITIAL_UNIVERSITIES } from '../src/data/universities';
import { GLOBAL_DIRECTORY_UNIVERSITIES } from '../src/data/globalDirectory';
import { resolveCampusImageUrl } from '../src/utils/campusImage';
import {
  resolveOfficialScholarshipPageUrl,
  resolveOfficialWebsiteUrl,
} from '../src/utils/officialLinks';
import type { RegionName, ScholarshipTier, UniversityProfile } from '../src/types/universe';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

type CompactWorldRow = [string, string, string, string]; // [name, country, stateProvince, webUrl]

interface CountryDefaults {
  region: RegionName;
  annualTuitionUsd: number;
  annualTuitionDisplay: string;
  monthlyLivingUsd: number;
  scholarshipAvailability: ScholarshipTier;
  postGradWorkVisa: string;
  partTimeWorkOpportunities: string;
  housingReality: string;
  requiredTests: string[];
}

interface IndexedUniversity {
  id: string;
  name: string;
  nameLower: string;
  shortName: string;
  country: string;
  countryLower: string;
  city: string;
  region: RegionName;
  annualTuitionUsd: number;
  scholarshipAvailability: ScholarshipTier;
  searchBlob: string;
  isCurated: boolean;
  curatedProfile?: UniversityProfile;
  websiteUrl?: string;
}

const TERRITORY_DEFAULTS: Record<string, Partial<CountryDefaults>> = {
  'Hong Kong': {
    region: 'Asia',
    annualTuitionUsd: 18500,
    annualTuitionDisplay: 'HKD $145,000 (~$18,500) / yr (Gov aid available)',
    monthlyLivingUsd: 1200,
    scholarshipAvailability: 'High',
    postGradWorkVisa: 'IANG Visa grants 24 months unconditional stay after graduation to seek work in Hong Kong.',
  },
  Macao: {
    region: 'Asia',
    annualTuitionUsd: 5500,
    annualTuitionDisplay: 'MOP 44,000 (~$5,500) / yr',
    monthlyLivingUsd: 850,
    scholarshipAvailability: 'Moderate',
  },
  'Puerto Rico': {
    region: 'North America',
    annualTuitionUsd: 9500,
    annualTuitionDisplay: '$6,500–$14,000 / yr',
    monthlyLivingUsd: 950,
    scholarshipAvailability: 'Moderate',
  },
  Greenland: {
    region: 'Europe',
    annualTuitionUsd: 0,
    annualTuitionDisplay: 'DKK 0 EU/Nordic / ~€10,000 non-EU',
    monthlyLivingUsd: 1300,
    scholarshipAvailability: 'Moderate',
  },
  'Faroe Islands': {
    region: 'Europe',
    annualTuitionUsd: 0,
    annualTuitionDisplay: 'DKK 0 EU/Nordic / ~€9,000 non-EU',
    monthlyLivingUsd: 1250,
    scholarshipAvailability: 'Moderate',
  },
  Bermuda: {
    region: 'North America',
    annualTuitionUsd: 9000,
    annualTuitionDisplay: '$9,000 / yr',
    monthlyLivingUsd: 1650,
    scholarshipAvailability: 'Moderate',
  },
  'Cayman Islands': {
    region: 'Latin America',
    annualTuitionUsd: 9500,
    annualTuitionDisplay: '$9,500 / yr',
    monthlyLivingUsd: 1550,
    scholarshipAvailability: 'Limited',
  },
  Guam: {
    region: 'Australia',
    annualTuitionUsd: 14500,
    annualTuitionDisplay: '$14,500 / yr',
    monthlyLivingUsd: 1100,
    scholarshipAvailability: 'Moderate',
  },
  'French Guiana': {
    region: 'Latin America',
    annualTuitionUsd: 3000,
    annualTuitionDisplay: '€170–€2,850 / yr (French Public)',
    monthlyLivingUsd: 900,
    scholarshipAvailability: 'Moderate',
  },
  Guadeloupe: {
    region: 'Latin America',
    annualTuitionUsd: 3000,
    annualTuitionDisplay: '€170–€2,850 / yr (French Public)',
    monthlyLivingUsd: 920,
    scholarshipAvailability: 'Moderate',
  },
  'French Polynesia': {
    region: 'Australia',
    annualTuitionUsd: 3000,
    annualTuitionDisplay: '€170–€2,850 / yr (French Public)',
    monthlyLivingUsd: 1050,
    scholarshipAvailability: 'Moderate',
  },
  'New Caledonia': {
    region: 'Australia',
    annualTuitionUsd: 3000,
    annualTuitionDisplay: '€170–€2,850 / yr (French Public)',
    monthlyLivingUsd: 1050,
    scholarshipAvailability: 'Moderate',
  },
  'Réunion': {
    region: 'Africa',
    annualTuitionUsd: 3000,
    annualTuitionDisplay: '€170–€2,850 / yr (French Public)',
    monthlyLivingUsd: 880,
    scholarshipAvailability: 'Moderate',
  },
  'Turks and Caicos Islands': {
    region: 'Latin America',
    annualTuitionUsd: 6500,
    annualTuitionDisplay: '$6,500 / yr',
    monthlyLivingUsd: 1100,
    scholarshipAvailability: 'Limited',
  },
  'Virgin Islands, British': {
    region: 'Latin America',
    annualTuitionUsd: 7500,
    annualTuitionDisplay: '$7,500 / yr',
    monthlyLivingUsd: 1150,
    scholarshipAvailability: 'Limited',
  },
  Niue: {
    region: 'Australia',
    annualTuitionUsd: 2400,
    annualTuitionDisplay: '$2,400 / yr',
    monthlyLivingUsd: 600,
    scholarshipAvailability: 'Limited',
  },
  Montserrat: {
    region: 'Latin America',
    annualTuitionUsd: 4200,
    annualTuitionDisplay: '$4,200 / yr',
    monthlyLivingUsd: 750,
    scholarshipAvailability: 'Limited',
  },
};

const FALLBACK_DEFAULTS: CountryDefaults = {
  region: 'Europe',
  annualTuitionUsd: 4500,
  annualTuitionDisplay: '$3,000–$8,000 / yr (verify official page)',
  monthlyLivingUsd: 750,
  scholarshipAvailability: 'Moderate',
  postGradWorkVisa:
    'Post-study work permit eligibility varies by nationality and degree level; verify live immigration rules via Google Search.',
  partTimeWorkOpportunities:
    'Student visa part-time employment rules vary by country (commonly 15–20 hrs/week during term where permitted).',
  housingReality:
    'Mix of institutional dormitories (apply early) and private student rentals near campus.',
  requiredTests: [
    'Secondary / Undergraduate Academic Transcripts',
    'IELTS 6.0–7.0 / TOEFL or local instruction language proficiency',
  ],
};

function sanitizeHttpUrl(raw: string): string | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }
  return undefined;
}

function makeShortName(fullName: string): string {
  const parenMatch = fullName.match(/\(([A-Z0-9-]{3,14})\)\s*$/);
  if (parenMatch) return parenMatch[1];
  if (fullName.length <= 28) return fullName;
  const words = fullName
    .replace(/,.*$/, '')
    .replace(/\s+[–—-]\s+.*$/, '')
    .trim()
    .split(/\s+/)
    .filter((w) => w.length > 0);
  if (words.length <= 3) return words.join(' ');
  const stop = new Set(['of', 'the', 'and', 'for', 'in', 'at', 'de', 'la', 'del', 'y', 'und', 'für']);
  const initials = words
    .filter((w) => !stop.has(w.toLowerCase()))
    .map((w) => w[0]?.toUpperCase() || '')
    .join('');
  if (initials.length >= 2 && initials.length <= 8) return initials;
  return `${words.slice(0, 3).join(' ')}…`;
}

function foldSearchText(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ğ/gi, 'g')
    .replace(/ş/gi, 's')
    .replace(/ı/g, 'i')
    .replace(/İ/g, 'i')
    .replace(/ø/gi, 'o')
    .replace(/ł/gi, 'l')
    .toLowerCase();
}

function normalizeNameForMatch(name: string): string {
  return foldSearchText(name)
    .replace(/\([^)]*\)/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function buildDirectoryStore() {
  const seenCurated = new Set<string>();
  const curatedList: UniversityProfile[] = [];
  for (const uni of [...INITIAL_UNIVERSITIES, ...GLOBAL_DIRECTORY_UNIVERSITIES]) {
    const k = uni.name.toLowerCase();
    if (!seenCurated.has(k)) {
      seenCurated.add(k);
      curatedList.push(uni);
    }
  }

  // Derive country defaults directly from curated global flagships
  const countryDefaultsMap = new Map<string, CountryDefaults>();
  for (const uni of curatedList) {
    if (!countryDefaultsMap.has(uni.country)) {
      countryDefaultsMap.set(uni.country, {
        region: uni.region,
        annualTuitionUsd: uni.annualTuitionUsd,
        annualTuitionDisplay: `${uni.annualTuitionDisplay} (Country Est.)`,
        monthlyLivingUsd: uni.monthlyLivingUsd,
        scholarshipAvailability: uni.scholarshipAvailability,
        postGradWorkVisa: uni.realConditions.postGradWorkVisa,
        partTimeWorkOpportunities: uni.realConditions.partTimeWorkOpportunities,
        housingReality: uni.realConditions.housingReality,
        requiredTests: uni.howToGetIn.requiredTests,
      });
    }
  }

  for (const [country, partial] of Object.entries(TERRITORY_DEFAULTS)) {
    if (!countryDefaultsMap.has(country)) {
      countryDefaultsMap.set(country, {
        ...FALLBACK_DEFAULTS,
        ...partial,
      });
    }
  }

  // Load compact 10,253+ world universities JSON
  const dataPath = path.resolve(__dirname, '../data/world_universities.json');
  let worldRows: CompactWorldRow[] = [];
  try {
    const raw = fs.readFileSync(dataPath, 'utf8');
    worldRows = JSON.parse(raw) as CompactWorldRow[];
  } catch (err) {
    console.warn('Could not load data/world_universities.json:', err);
  }

  // Map normalized curated names -> curated index to attach official websites & avoid duplicate entries
  const curatedByCountryAndNorm = new Map<string, UniversityProfile>();
  for (const uni of curatedList) {
    curatedByCountryAndNorm.set(
      `${uni.country.toLowerCase()}::${normalizeNameForMatch(uni.name)}`,
      uni
    );
    curatedByCountryAndNorm.set(
      `${uni.country.toLowerCase()}::${normalizeNameForMatch(uni.shortName)}`,
      uni
    );
  }

  const indexed: IndexedUniversity[] = curatedList.map((uni) => ({
    id: uni.id,
    name: uni.name,
    nameLower: uni.name.toLowerCase(),
    shortName: uni.shortName,
    country: uni.country,
    countryLower: uni.country.toLowerCase(),
    city: uni.city,
    region: uni.region,
    annualTuitionUsd: uni.annualTuitionUsd,
    scholarshipAvailability: uni.scholarshipAvailability,
    searchBlob: foldSearchText(
      [
        uni.name,
        uni.shortName,
        uni.country,
        uni.city,
        uni.region,
        ...uni.topFields,
      ].join(' ')
    ),
    isCurated: true,
    curatedProfile: uni,
    websiteUrl: uni.websiteUrl,
  }));

  const curatedById = new Map<string, IndexedUniversity>();
  for (const entry of indexed) {
    curatedById.set(entry.id, entry);
  }

  for (let i = 0; i < worldRows.length; i++) {
    const row = worldRows[i];
    if (!Array.isArray(row) || row.length < 2) continue;
    const [name, country, stateProvince, rawWeb] = row;
    const websiteUrl = sanitizeHttpUrl(rawWeb || '');
    const normKey = `${country.toLowerCase()}::${normalizeNameForMatch(name)}`;
    const matchedCurated = curatedByCountryAndNorm.get(normKey);

    if (matchedCurated) {
      if (websiteUrl && !matchedCurated.websiteUrl) {
        matchedCurated.websiteUrl = websiteUrl;
        const idxRef = curatedById.get(matchedCurated.id);
        if (idxRef) idxRef.websiteUrl = websiteUrl;
      }
      continue;
    }

    const defaults = countryDefaultsMap.get(country) ?? FALLBACK_DEFAULTS;
    const cityLabel = stateProvince ? stateProvince : country;
    const shortName = makeShortName(name);
    const slug = `${country}-${name}`
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 64);

    let hostHint = '';
    if (websiteUrl) {
      try {
        hostHint = new URL(websiteUrl).hostname.replace(/^www\./, '');
      } catch {
        hostHint = '';
      }
    }

    indexed.push({
      id: `world-${slug}-${i}`,
      name,
      nameLower: name.toLowerCase(),
      shortName,
      country,
      countryLower: country.toLowerCase(),
      city: cityLabel,
      region: defaults.region,
      annualTuitionUsd: defaults.annualTuitionUsd,
      scholarshipAvailability: defaults.scholarshipAvailability,
      searchBlob: foldSearchText(`${name} ${shortName} ${country} ${cityLabel} ${defaults.region} ${hostHint}`),
      isCurated: false,
      websiteUrl,
    });
  }

  const allCountries = Array.from(new Set(indexed.map((u) => u.country))).sort((a, b) =>
    a.localeCompare(b)
  );

  return { indexed, countryDefaultsMap, allCountries };
}

const STORE = buildDirectoryStore();

function materializeProfile(item: IndexedUniversity): UniversityProfile {
  if (item.curatedProfile) {
    const resolvedWebsite = resolveOfficialWebsiteUrl(item.curatedProfile);
    const resolvedSch = resolveOfficialScholarshipPageUrl({
      ...item.curatedProfile,
      websiteUrl: resolvedWebsite,
    });
    return {
      ...item.curatedProfile,
      imageUrl: resolveCampusImageUrl(item.curatedProfile),
      websiteUrl: resolvedWebsite,
      scholarshipPageUrl: item.curatedProfile.scholarshipPageUrl || resolvedSch.url,
    };
  }

  const defaults = STORE.countryDefaultsMap.get(item.country) ?? FALLBACK_DEFAULTS;
  const totalEst = defaults.annualTuitionUsd + defaults.monthlyLivingUsd * 12;
  const resolvedWebsite = resolveOfficialWebsiteUrl({
    id: item.id,
    name: item.name,
    websiteUrl: item.websiteUrl,
  });
  const resolvedSch = resolveOfficialScholarshipPageUrl({
    id: item.id,
    name: item.name,
    country: item.country,
    websiteUrl: resolvedWebsite,
  });

  return {
    id: item.id,
    name: item.name,
    shortName: item.shortName,
    country: item.country,
    city: item.city,
    region: defaults.region,
    imageUrl: resolveCampusImageUrl({
      id: item.id,
      name: item.name,
      country: item.country,
      region: defaults.region,
    }),
    websiteUrl: resolvedWebsite,
    scholarshipPageUrl: resolvedSch.url,
    establishedYear: 1965,
    worldRankRange: `Accredited Institution (${item.country})`,
    acceptanceRate: 'Varies by program',
    studentBodySize: 'Regional / National Cohort',
    annualTuitionUsd: defaults.annualTuitionUsd,
    annualTuitionDisplay: defaults.annualTuitionDisplay,
    monthlyLivingUsd: defaults.monthlyLivingUsd,
    scholarshipAvailability: defaults.scholarshipAvailability,
    scholarshipSummary: `Baseline ${item.country} higher-education funding estimate (${defaults.scholarshipAvailability}). Click "Verify Live Data via Google Search" to fetch exact institutional scholarships and 2026–2027 deadlines for ${item.name}.`,
    overviewEditorial: [
      `${item.name} is an accredited higher-education institution in ${item.city}${item.city !== item.country ? `, ${item.country}` : ''} indexed in the UniVerse global directory${item.websiteUrl ? ` (${item.websiteUrl.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, '')})` : ''}.`,
      `The tuition (${defaults.annualTuitionDisplay}) and living cost (~$${defaults.monthlyLivingUsd.toLocaleString()}/month) benchmarks below reflect ${item.country} baseline estimates. Click "Verify Live Data via Google Search" in the Action Center for live department admission grades, exact fees, and campus conditions tailored specifically to ${item.name}.`,
    ],
    howToGetIn: {
      gpaExpectation: `Meets ${item.country} national secondary or bachelor entry criteria; verify exact faculty cutoff via Google Search.`,
      requiredTests: defaults.requiredTests,
      applicationTimeline: [
        '6–9 months before intake: Prepare academic transcripts, passport, and language test results.',
        '3–6 months before intake: Submit direct application on the official university portal and apply for national/merit aid.',
        '1–3 months before intake: Complete student visa filing, housing confirmation, and financial documentation.',
      ],
      admissionsStrategy: `Review exact department prerequisites on ${item.name}’s official admissions page and click "Verify Live Data via Google Search" for tailored 2026–2027 guidance.`,
    },
    realConditions: {
      campusCulture: `Institutional environment in ${item.city}, ${item.country}; verify specific campus housing, clubs, and student-to-faculty ratio via Google Search.`,
      academicPressure:
        'Standard semester/term structure following national accreditation benchmarks.',
      housingReality: defaults.housingReality,
      partTimeWorkOpportunities: defaults.partTimeWorkOpportunities,
      postGradWorkVisa: defaults.postGradWorkVisa,
    },
    costBreakdown: {
      tuitionPerYear: defaults.annualTuitionDisplay,
      rentPerMonth: `~$${Math.round(defaults.monthlyLivingUsd * 0.52).toLocaleString()}`,
      foodPerMonth: `~$${Math.round(defaults.monthlyLivingUsd * 0.28).toLocaleString()}`,
      transportAndMiscPerMonth: `~$${Math.round(defaults.monthlyLivingUsd * 0.20).toLocaleString()}`,
      totalAnnualEstimate: `~$${totalEst.toLocaleString()} / yr (${item.country} baseline)`,
    },
    scholarships: [
      {
        name: `${item.country} National / Institutional Aid`,
        coverage:
          defaults.scholarshipAvailability === 'High'
            ? 'Merit tuition waivers or government fellowships often available'
            : 'Partial tuition reduction or need-based bursaries',
        eligibility: `Incoming students at ${item.name}; click "Verify Live Data via Google Search" for exact named grants.`,
        deadlineNote: 'Verify live deadline via Google Search',
      },
    ],
    topFields: ['Computer Science & IT', 'Engineering & Applied Sciences', 'Business & Economics', 'Health & Social Sciences'],
  };
}

export interface SearchDirectoryParams {
  q?: string;
  country?: string;
  budget?: string;
  scholarship?: string;
  offset?: number;
  limit?: number;
}

export function searchGlobalDirectory(params: SearchDirectoryParams) {
  const rawQ = foldSearchText((params.q ?? '').trim());
  const tokens = rawQ ? rawQ.split(/\s+/).filter(Boolean) : [];
  const country = (params.country ?? 'all').trim();
  const budget = (params.budget ?? 'all').trim();
  const scholarship = (params.scholarship ?? 'all').trim();
  const offset = Math.max(0, Number.isFinite(params.offset) ? Number(params.offset) : 0);
  const limit = Math.min(50, Math.max(1, Number.isFinite(params.limit) ? Number(params.limit) : 12));

  const matches: Array<{ item: IndexedUniversity; score: number }> = [];

  for (let i = 0; i < STORE.indexed.length; i++) {
    const item = STORE.indexed[i];

    if (country !== 'all' && item.country !== country) continue;

    if (budget === 'under-10k' && item.annualTuitionUsd > 10000) continue;
    if (budget === '10k-40k' && (item.annualTuitionUsd <= 10000 || item.annualTuitionUsd > 40000)) {
      continue;
    }
    if (budget === '40k-plus' && item.annualTuitionUsd <= 40000) continue;

    if (scholarship !== 'all' && item.scholarshipAvailability !== scholarship) continue;

    if (tokens.length > 0) {
      let allMatch = true;
      for (let t = 0; t < tokens.length; t++) {
        if (!item.searchBlob.includes(tokens[t])) {
          allMatch = false;
          break;
        }
      }
      if (!allMatch) continue;

      let score = item.isCurated ? 40 : 0;
      if (item.nameLower === rawQ) {
        score += 1000;
      } else if (item.shortName.toLowerCase() === rawQ) {
        score += 900;
      } else if (
        item.nameLower === `${rawQ} university` ||
        item.nameLower === `university of ${rawQ}`
      ) {
        score += 850;
      } else if (item.nameLower.startsWith(`${rawQ} `)) {
        score += 550;
      } else if (item.nameLower.startsWith(rawQ)) {
        score += 400;
      } else if (item.nameLower.includes(rawQ)) {
        score += 180;
      } else if (item.countryLower === rawQ) {
        score += 120;
      }
      matches.push({ item, score });
    } else {
      matches.push({ item, score: item.isCurated ? 100 : 0 });
    }
  }

  if (tokens.length > 0) {
    matches.sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name));
  }

  const total = matches.length;
  const sliced = matches.slice(offset, offset + limit).map((m) => materializeProfile(m.item));

  return {
    universities: sliced,
    total,
    totalDirectoryCount: STORE.indexed.length,
    countriesCount: STORE.allCountries.length,
    countries: STORE.allCountries,
  };
}
