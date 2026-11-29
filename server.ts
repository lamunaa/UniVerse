import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import { searchGlobalDirectory } from './server/worldDirectory';
import { resolveRealUniversityPhoto } from './server/photoResolver';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

interface GroundingSource {
  title: string;
  uri: string;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function isSafeHttpUrl(rawUri: string): boolean {
  try {
    const parsed = new URL(rawUri);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function extractGroundingSources(
  groundingChunks: Array<{ web?: { uri?: string; title?: string } }> | undefined,
  existingMap?: Map<string, GroundingSource>
): GroundingSource[] {
  const map = existingMap ?? new Map<string, GroundingSource>();
  if (Array.isArray(groundingChunks)) {
    for (const chunk of groundingChunks) {
      const uri = chunk?.web?.uri?.trim();
      const title = chunk?.web?.title?.trim();
      if (uri && isSafeHttpUrl(uri) && !map.has(uri)) {
        let displayTitle = title || '';
        if (!displayTitle) {
          try {
            displayTitle = new URL(uri).hostname.replace(/^www\./, '');
          } catch {
            displayTitle = uri;
          }
        }
        map.set(uri, { title: displayTitle, uri });
      }
      if (map.size >= 8) break;
    }
  }
  return Array.from(map.values());
}

function safeParseJson<T>(rawText: string | undefined): T {
  let cleaned = (rawText ?? '{}').trim();
  if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return JSON.parse(cleaned) as T;
}

/**
 * Generates structured JSON grounded in live Google Search data.
 * Attempts direct googleSearch + responseSchema first; if the upstream model
 * rejects combining controlled JSON schema with built-in search tools,
 * executes a 2-step grounded-search -> structured-JSON pipeline so live web
 * verification and grounding citations are always preserved.
 */
async function generateGroundedJson<T>(params: {
  ai: GoogleGenAI;
  prompt: string;
  systemInstruction: string;
  responseSchema: Record<string, unknown>;
}): Promise<{ data: T; groundingSources: GroundingSource[] }> {
  const { ai, prompt, systemInstruction, responseSchema } = params;

  try {
    const directResponse = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        systemInstruction,
        tools: [{ googleSearch: {} }],
        responseMimeType: 'application/json',
        responseSchema,
      },
    });

    const parsed = safeParseJson<T>(directResponse.text);
    const chunks = directResponse.candidates?.[0]?.groundingMetadata?.groundingChunks as
      | Array<{ web?: { uri?: string; title?: string } }>
      | undefined;
    const groundingSources = extractGroundingSources(chunks);

    return { data: parsed, groundingSources };
  } catch (err) {
    const msg = err instanceof Error ? err.message : '';
    const isToolSchemaConflict =
      msg.includes('400') ||
      msg.toLowerCase().includes('mime') ||
      msg.toLowerCase().includes('schema') ||
      msg.toLowerCase().includes('controlled generation') ||
      msg.toLowerCase().includes('tools');

    if (!isToolSchemaConflict) {
      throw err;
    }

    // Step 1: Grounded live Google Search research
    const searchResponse = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `${prompt}\n\nUse Google Search to verify all current official admission requirements, test minimums, annual tuition fees, living costs, scholarship deadlines, and post-study work visa policies.`,
      config: {
        systemInstruction,
        tools: [{ googleSearch: {} }],
      },
    });

    const groundedFacts = (searchResponse.text ?? '').trim();
    const chunks = searchResponse.candidates?.[0]?.groundingMetadata?.groundingChunks as
      | Array<{ web?: { uri?: string; title?: string } }>
      | undefined;
    const groundingSources = extractGroundingSources(chunks);

    // Step 2: Structure verified web-grounded facts into exact JSON schema
    const jsonResponse = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: `Convert the following verified, web-grounded research into the exact required JSON structure. Preserve every verified number, test threshold, fee, scholarship deadline, and visa rule faithfully.\n\nVERIFIED WEB RESEARCH:\n${groundedFacts}`,
      config: {
        systemInstruction:
          'You are a strict JSON formatter. Extract only facts present in the verified research below without inventing numbers.',
        responseMimeType: 'application/json',
        responseSchema,
      },
    });

    const parsed = safeParseJson<T>(jsonResponse.text);
    return { data: parsed, groundingSources };
  }
}

function handleGeminiError(res: express.Response, err: unknown) {
  const message = err instanceof Error ? err.message : 'Unexpected Gemini API error';
  const statusMatch = message.match(/\b(400|401|403|404|429|500|503)\b/);
  const statusCode = statusMatch ? Number(statusMatch[1]) : 500;

  if (statusCode === 403 || statusCode === 400 || message.includes('API_KEY_INVALID') || message.includes('PERMISSION_DENIED')) {
    return res.status(403).json({
      error: 'Your Gemini API key could not be verified. Please check your key in the Settings > Secrets panel.',
    });
  }
  if (statusCode === 429 || message.includes('RESOURCE_EXHAUSTED')) {
    return res.status(429).json({
      error: 'Gemini API rate limit reached. Please wait a moment and try again, or verify your quota in Settings > Secrets.',
    });
  }
  if (statusCode === 404 || message.includes('NOT_FOUND')) {
    return res.status(404).json({
      error: 'The requested Gemini model endpoint was not found. Please verify model configuration.',
    });
  }
  return res.status(502).json({
    error: `Unable to reach AI intelligence service: ${message}`,
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // 0. Fast Paginated Search Across Global Directory (10,300+ Universities Worldwide)
  app.get('/api/universities/search', (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q : '';
    const country = typeof req.query.country === 'string' ? req.query.country : 'all';
    const budget = typeof req.query.budget === 'string' ? req.query.budget : 'all';
    const scholarship = typeof req.query.scholarship === 'string' ? req.query.scholarship : 'all';
    const offset = typeof req.query.offset === 'string' ? Number(req.query.offset) : 0;
    const limit = typeof req.query.limit === 'string' ? Number(req.query.limit) : 12;

    const result = searchGlobalDirectory({
      q,
      country,
      budget,
      scholarship,
      offset,
      limit,
    });
    return res.json(result);
  });

  // 0b. On-Demand Real Campus Photo Lookup (Cached + Rate-Limited, Never Crashes Browser)
  app.get('/api/university/photo', async (req, res) => {
    const id = typeof req.query.id === 'string' ? req.query.id.trim() : '';
    const name = typeof req.query.name === 'string' ? req.query.name.trim() : '';
    const country = typeof req.query.country === 'string' ? req.query.country.trim() : '';
    const websiteUrl = typeof req.query.websiteUrl === 'string' ? req.query.websiteUrl.trim() : '';

    if (!name || name.length < 2 || name.length > 160) {
      return res.status(400).json({ error: 'Invalid university name.' });
    }

    try {
      const result = await resolveRealUniversityPhoto({ id, name, country, websiteUrl });
      return res.json(result);
    } catch {
      return res.json({ imageUrl: null, source: 'fallback', cached: false });
    }
  });

  // 1. Dynamic University "Real Conditions" Report via Gemini API + Google Search Grounding
  app.post('/api/university/report', async (req, res) => {
    const rawName = typeof req.body?.universityName === 'string' ? req.body.universityName.trim() : '';
    const preserveId = typeof req.body?.preserveId === 'string' ? req.body.preserveId.trim() : '';
    const rawImageUrl = typeof req.body?.imageUrl === 'string' ? req.body.imageUrl.trim() : '';
    const safeImageUrl = /^\/src\/assets\/images\/[a-zA-Z0-9_.-]+\.(jpg|jpeg|png|webp)$/.test(rawImageUrl)
      ? rawImageUrl
      : undefined;
    const rawWebsiteUrl = typeof req.body?.websiteUrl === 'string' ? req.body.websiteUrl.trim() : '';
    let safeWebsiteUrl: string | undefined;
    if (rawWebsiteUrl) {
      try {
        const parsedUrl = new URL(rawWebsiteUrl);
        if (parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:') {
          safeWebsiteUrl = parsedUrl.toString();
        }
      } catch {
        safeWebsiteUrl = undefined;
      }
    }
    const rawScholarshipPageUrl =
      typeof req.body?.scholarshipPageUrl === 'string' ? req.body.scholarshipPageUrl.trim() : '';
    let safeScholarshipPageUrl: string | undefined;
    if (rawScholarshipPageUrl) {
      try {
        const parsedUrl = new URL(rawScholarshipPageUrl);
        if (parsedUrl.protocol === 'http:' || parsedUrl.protocol === 'https:') {
          safeScholarshipPageUrl = parsedUrl.toString();
        }
      } catch {
        safeScholarshipPageUrl = undefined;
      }
    }

    if (!rawName || rawName.length < 2 || rawName.length > 140) {
      return res.status(400).json({
        error: 'Please enter a valid university name between 2 and 140 characters.',
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.',
      });
    }

    try {
      const universitySchema = {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING, description: 'Lowercase kebab-case slug identifier' },
          name: { type: Type.STRING, description: 'Official full university name' },
          shortName: { type: Type.STRING, description: 'Common abbreviation or short name' },
          country: { type: Type.STRING },
          city: { type: Type.STRING },
          region: {
            type: Type.STRING,
            description: 'Must be one of: North America, Europe, Asia, Australia, Middle East, Latin America, Africa',
          },
          establishedYear: { type: Type.INTEGER },
          worldRankRange: { type: Type.STRING, description: 'e.g., #18 Global or #1 Regional' },
          websiteUrl: { type: Type.STRING, description: 'Official university homepage https URL verified via Google Search' },
          scholarshipPageUrl: { type: Type.STRING, description: 'Official university scholarships or financial aid portal https URL verified via Google Search' },
          acceptanceRate: { type: Type.STRING, description: 'e.g., 12% or 45%' },
          studentBodySize: { type: Type.STRING, description: 'e.g., 32,000' },
          annualTuitionUsd: { type: Type.NUMBER, description: 'Numeric estimated annual international undergraduate/master tuition in USD' },
          annualTuitionDisplay: { type: Type.STRING, description: 'Formatted tuition range with currency' },
          monthlyLivingUsd: { type: Type.NUMBER, description: 'Numeric estimated monthly living cost in USD' },
          scholarshipAvailability: { type: Type.STRING, description: 'High, Moderate, or Limited' },
          scholarshipSummary: { type: Type.STRING },
          overviewEditorial: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: 'Exactly 2 substantial editorial paragraphs explaining the university character and admissions reality.',
          },
          howToGetIn: {
            type: Type.OBJECT,
            properties: {
              gpaExpectation: { type: Type.STRING },
              requiredTests: { type: Type.ARRAY, items: { type: Type.STRING } },
              applicationTimeline: { type: Type.ARRAY, items: { type: Type.STRING } },
              admissionsStrategy: { type: Type.STRING },
            },
            required: ['gpaExpectation', 'requiredTests', 'applicationTimeline', 'admissionsStrategy'],
          },
          realConditions: {
            type: Type.OBJECT,
            properties: {
              campusCulture: { type: Type.STRING },
              academicPressure: { type: Type.STRING },
              housingReality: { type: Type.STRING },
              partTimeWorkOpportunities: { type: Type.STRING },
              postGradWorkVisa: { type: Type.STRING },
            },
            required: [
              'campusCulture',
              'academicPressure',
              'housingReality',
              'partTimeWorkOpportunities',
              'postGradWorkVisa',
            ],
          },
          costBreakdown: {
            type: Type.OBJECT,
            properties: {
              tuitionPerYear: { type: Type.STRING },
              rentPerMonth: { type: Type.STRING },
              foodPerMonth: { type: Type.STRING },
              transportAndMiscPerMonth: { type: Type.STRING },
              totalAnnualEstimate: { type: Type.STRING },
            },
            required: [
              'tuitionPerYear',
              'rentPerMonth',
              'foodPerMonth',
              'transportAndMiscPerMonth',
              'totalAnnualEstimate',
            ],
          },
          scholarships: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                name: { type: Type.STRING },
                coverage: { type: Type.STRING },
                eligibility: { type: Type.STRING },
                deadlineNote: { type: Type.STRING },
                deadlineIso: {
                  type: Type.STRING,
                  description:
                    'Exact next upcoming application deadline date in YYYY-MM-DD format relative to today, or empty string if rolling/automatic.',
                },
                officialUrl: {
                  type: Type.STRING,
                  description: 'Direct official https URL of this scholarship page verified via Google Search',
                },
              },
              required: ['name', 'coverage', 'eligibility', 'deadlineNote'],
            },
          },
          applicationDeadlines: {
            type: Type.ARRAY,
            description: 'Key upcoming admission and scholarship deadlines verified from live web results.',
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                label: { type: Type.STRING },
                deadlineIso: { type: Type.STRING, description: 'Exact YYYY-MM-DD date of next upcoming deadline' },
                category: { type: Type.STRING, description: 'Scholarship or Admission' },
                note: { type: Type.STRING },
              },
              required: ['label', 'deadlineIso', 'category'],
            },
          },
          topFields: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: [
          'id',
          'name',
          'shortName',
          'country',
          'city',
          'region',
          'establishedYear',
          'worldRankRange',
          'acceptanceRate',
          'studentBodySize',
          'annualTuitionUsd',
          'annualTuitionDisplay',
          'monthlyLivingUsd',
          'scholarshipAvailability',
          'scholarshipSummary',
          'overviewEditorial',
          'howToGetIn',
          'realConditions',
          'costBreakdown',
          'scholarships',
          'topFields',
        ],
      };

      const todayIso = new Date().toISOString().slice(0, 10);

      const { data: parsed, groundingSources } = await generateGroundedJson<Record<string, unknown>>({
        ai,
        prompt: `Today's date is ${todayIso}. Using Google Search to verify live official university pages and active admissions updates as of ${todayIso}, generate an accurate, candid, unfiltered, real-time admissions and student-life reality report for: "${rawName}".
Verify current admission requirements, required standardized/English test scores, latest annual tuition figures, realistic monthly living expenses, named scholarship deadlines (providing exact upcoming YYYY-MM-DD deadlineIso dates relative to ${todayIso} wherever published) and coverage, international part-time work rules, and current post-graduation work visa timelines.`,
        systemInstruction:
          `You are UniVerse, a real-time global university intelligence analyst. Today's date is ${todayIso}. Always ground admission requirements, test minimums, tuition fees, and upcoming scholarship/admission deadline dates against live Google Search results. Never sugarcoat housing shortages, grading curves, or visa restrictions.`,
        responseSchema: universitySchema,
      });

      const allowedRegions = new Set([
        'North America',
        'Europe',
        'Asia',
        'Australia',
        'Middle East',
        'Latin America',
        'Africa',
      ]);
      const allowedScholarships = new Set(['High', 'Moderate', 'Limited']);

      const rawId = typeof parsed.id === 'string' ? parsed.id : '';
      const computedId = preserveId || `${(rawId || rawName.toLowerCase().replace(/[^a-z0-9]+/g, '-')).replace(/^-|-$/g, '')}-${Date.now().toString(36)}`;
      const isValidIso = (val: unknown): val is string =>
        typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim());

      const safeUrlOrUndefined = (rawVal: unknown): string | undefined => {
        if (typeof rawVal !== 'string') return undefined;
        const trimmed = rawVal.trim();
        if (!trimmed || !isSafeHttpUrl(trimmed)) return undefined;
        return trimmed;
      };

      const rawScholarships = Array.isArray(parsed.scholarships) ? parsed.scholarships : [];
      const normalizedScholarships = rawScholarships
        .filter((s): s is Record<string, unknown> => typeof s === 'object' && s !== null)
        .map((s) => ({
          name: String(s.name ?? '').trim(),
          coverage: String(s.coverage ?? '').trim(),
          eligibility: String(s.eligibility ?? '').trim(),
          deadlineNote: String(s.deadlineNote ?? '').trim(),
          ...(isValidIso(s.deadlineIso) ? { deadlineIso: String(s.deadlineIso).trim() } : {}),
          ...(safeUrlOrUndefined(s.officialUrl) ? { officialUrl: safeUrlOrUndefined(s.officialUrl) } : {}),
        }))
        .filter((s) => s.name.length > 0);

      const rawAppDeadlines = Array.isArray(parsed.applicationDeadlines)
        ? parsed.applicationDeadlines
        : [];
      const normalizedDeadlines = rawAppDeadlines
        .filter((d): d is Record<string, unknown> => typeof d === 'object' && d !== null)
        .filter((d) => isValidIso(d.deadlineIso) && String(d.label ?? '').trim().length > 0)
        .map((d, idx) => ({
          id: String(d.id || `${computedId}-dl-${idx}`),
          label: String(d.label ?? '').trim(),
          deadlineIso: String(d.deadlineIso).trim(),
          category: String(d.category ?? '').toLowerCase().includes('scholar')
            ? ('Scholarship' as const)
            : ('Admission' as const),
          ...(typeof d.note === 'string' && d.note.trim() ? { note: d.note.trim() } : {}),
        }));

      const resolvedWebsiteUrl = safeUrlOrUndefined(parsed.websiteUrl) ?? safeWebsiteUrl;
      const resolvedScholarshipPageUrl =
        safeUrlOrUndefined(parsed.scholarshipPageUrl) ?? safeScholarshipPageUrl;

      const normalized = {
        ...parsed,
        id: computedId,
        ...(safeImageUrl ? { imageUrl: safeImageUrl } : {}),
        ...(resolvedWebsiteUrl ? { websiteUrl: resolvedWebsiteUrl } : {}),
        ...(resolvedScholarshipPageUrl ? { scholarshipPageUrl: resolvedScholarshipPageUrl } : {}),
        region: allowedRegions.has(String(parsed.region)) ? String(parsed.region) : 'Europe',
        scholarshipAvailability: allowedScholarships.has(String(parsed.scholarshipAvailability))
          ? String(parsed.scholarshipAvailability)
          : 'Moderate',
        scholarships: normalizedScholarships,
        ...(normalizedDeadlines.length > 0 ? { applicationDeadlines: normalizedDeadlines } : {}),
        isAiGenerated: !preserveId,
        groundingSources,
        verifiedAt: new Date().toISOString(),
      };

      return res.json({ university: normalized });
    } catch (err) {
      return handleGeminiError(res, err);
    }
  });

  // 2. Dynamic Field of Study Career Scope Lookup via Gemini API + Google Search Grounding
  app.post('/api/field/analyze', async (req, res) => {
    const rawQuery = typeof req.body?.fieldQuery === 'string' ? req.body.fieldQuery.trim() : '';
    if (!rawQuery || rawQuery.length < 2 || rawQuery.length > 120) {
      return res.status(400).json({
        error: 'Please enter a valid field of study or niche degree between 2 and 120 characters.',
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.',
      });
    }

    const universityOfferingItemSchema = {
      type: Type.OBJECT,
      properties: {
        name: { type: Type.STRING, description: 'Official university name' },
        country: { type: Type.STRING },
        tier: {
          type: Type.STRING,
          description: 'Must be exactly one of: Top Global, Scholarship / Tuition-Free, Accessible',
        },
        programTitle: { type: Type.STRING, description: 'Specific degree title taught at this university' },
        tuitionOrAidNote: { type: Type.STRING, description: 'Verified tuition or scholarship availability note' },
        admissionNote: { type: Type.STRING, description: 'Realistic entry criteria and acceptance note' },
      },
      required: ['name', 'country', 'tier', 'programTitle', 'tuitionOrAidNote', 'admissionNote'],
    };

    try {
      const fieldSchema = {
        type: Type.OBJECT,
        properties: {
          id: { type: Type.STRING },
          name: { type: Type.STRING },
          category: {
            type: Type.STRING,
            description:
              'Best matching category from: AI & Computing, Medicine & Biotech, Engineering & Energy, Business & Finance, Hidden & Emerging Hybrid Fields',
          },
          scopeScore: { type: Type.INTEGER, description: 'Integer between 1 and 100 for 2026-2035 global demand' },
          scopeTier: { type: Type.STRING, description: 'High Scope, Growing, Competitive, or Niche' },
          startingSalaryRange: { type: Type.STRING, description: 'e.g. $78,000 – $115,000' },
          saturationLevel: { type: Type.STRING, description: 'Low, Moderate, High, or Saturated' },
          aiAutomationResistance: { type: Type.INTEGER, description: 'Integer 1 to 100 where 100 means hardest for AI to automate' },
          growthProjection2035: { type: Type.STRING },
          editorialSummary: { type: Type.STRING },
          coreSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
          careerPaths: { type: Type.ARRAY, items: { type: Type.STRING } },
          topUniversities: { type: Type.ARRAY, items: { type: Type.STRING } },
          universitiesOffering: {
            type: Type.ARRAY,
            items: universityOfferingItemSchema,
            description: '6 real universities offering this field: 2 Top Global, 2 Scholarship / Tuition-Free, and 2 Accessible.',
          },
        },
        required: [
          'id',
          'name',
          'category',
          'scopeScore',
          'scopeTier',
          'startingSalaryRange',
          'saturationLevel',
          'aiAutomationResistance',
          'growthProjection2035',
          'editorialSummary',
          'coreSkills',
          'careerPaths',
          'topUniversities',
          'universitiesOffering',
        ],
      };

      const { data: parsed, groundingSources } = await generateGroundedJson<Record<string, unknown>>({
        ai,
        prompt: `Using Google Search to verify current 2026–2035 labor statistics, salary benchmarks, and university program offerings, evaluate the realistic global career scope, starting salary range, market saturation, and AI-automation resilience for the academic field or niche degree: "${rawQuery}". Include 6 real universities teaching this degree (2 Top Global, 2 Scholarship / Tuition-Free, and 2 Accessible).`,
        systemInstruction:
          'You are a labor economist and academic career strategist at UniVerse. Verify employment projections, salary ranges, and university degree programs with Google Search. Score fields honestly on a 1–100 scale without hype.',
        responseSchema: fieldSchema,
      });

      const clampScore = (val: unknown, fallback: number) => {
        const num = Number(val);
        if (!Number.isFinite(num)) return fallback;
        return Math.max(1, Math.min(100, Math.round(num)));
      };

      const normalizeTier = (rawTier: unknown): 'Top Global' | 'Scholarship / Tuition-Free' | 'Accessible' => {
        const t = String(rawTier ?? '').toLowerCase();
        if (t.includes('scholarship') || t.includes('tuition-free') || t.includes('free')) {
          return 'Scholarship / Tuition-Free';
        }
        if (t.includes('accessible')) {
          return 'Accessible';
        }
        return 'Top Global';
      };

      const score = clampScore(parsed.scopeScore, 65);
      const tier =
        score >= 82 ? 'High Scope' : score >= 68 ? 'Growing' : score >= 50 ? 'Competitive' : 'Niche';
      const allowedSat = new Set(['Low', 'Moderate', 'High', 'Saturated']);
      const rawId = typeof parsed.id === 'string' ? parsed.id : '';
      const rawOfferings = Array.isArray(parsed.universitiesOffering) ? parsed.universitiesOffering : [];
      const normalizedOfferings = rawOfferings
        .filter((u): u is Record<string, unknown> => typeof u === 'object' && u !== null)
        .map((u) => ({
          name: String(u.name ?? '').trim(),
          country: String(u.country ?? '').trim(),
          tier: normalizeTier(u.tier),
          programTitle: String(u.programTitle ?? '').trim(),
          tuitionOrAidNote: String(u.tuitionOrAidNote ?? '').trim(),
          admissionNote: String(u.admissionNote ?? '').trim(),
        }))
        .filter((u) => u.name.length > 0);

      const normalized = {
        ...parsed,
        id: `${(rawId || rawQuery.toLowerCase().replace(/[^a-z0-9]+/g, '-')).replace(/^-|-$/g, '')}-${Date.now().toString(36)}`,
        scopeScore: score,
        scopeTier: tier,
        aiAutomationResistance: clampScore(parsed.aiAutomationResistance, 70),
        saturationLevel: allowedSat.has(String(parsed.saturationLevel))
          ? String(parsed.saturationLevel)
          : 'Moderate',
        universitiesOffering: normalizedOfferings,
        isAiGenerated: true,
        groundingSources,
        verifiedAt: new Date().toISOString(),
      };

      return res.json({ field: normalized });
    } catch (err) {
      return handleGeminiError(res, err);
    }
  });

  // 2b. Discover 8 More Specialized / Niche Sub-Fields in Category via Gemini API + Google Search Grounding
  app.post('/api/field/discover', async (req, res) => {
    const rawCategory = typeof req.body?.category === 'string' ? req.body.category.trim() : 'All Fields';
    const existingNames: string[] = Array.isArray(req.body?.existingFieldNames)
      ? (req.body.existingFieldNames as unknown[])
          .filter((n): n is string => typeof n === 'string' && n.trim().length > 0)
          .slice(0, 60)
      : [];

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.',
      });
    }

    const validCategories = [
      'All Fields',
      'AI & Computing',
      'Medicine & Biotech',
      'Engineering & Energy',
      'Business & Finance',
      'Hidden & Emerging Hybrid Fields',
    ];
    const targetCategory = validCategories.includes(rawCategory) ? rawCategory : 'All Fields';

    const discoverSchema = {
      type: Type.OBJECT,
      properties: {
        fields: {
          type: Type.ARRAY,
          description: 'Exactly 8 specialized or niche academic sub-fields.',
          items: {
            type: Type.OBJECT,
            properties: {
              id: { type: Type.STRING },
              name: { type: Type.STRING },
              category: {
                type: Type.STRING,
                description:
                  targetCategory === 'All Fields'
                    ? 'One of: AI & Computing, Medicine & Biotech, Engineering & Energy, Business & Finance, Hidden & Emerging Hybrid Fields'
                    : `Must be "${targetCategory}"`,
              },
              scopeScore: { type: Type.INTEGER, description: 'Integer between 45 and 98 reflecting honest 2026-2035 demand' },
              scopeTier: { type: Type.STRING },
              startingSalaryRange: { type: Type.STRING },
              saturationLevel: { type: Type.STRING, description: 'Low, Moderate, High, or Saturated' },
              aiAutomationResistance: { type: Type.INTEGER, description: 'Integer 1 to 100' },
              growthProjection2035: { type: Type.STRING },
              editorialSummary: { type: Type.STRING },
              coreSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
              careerPaths: { type: Type.ARRAY, items: { type: Type.STRING } },
              topUniversities: { type: Type.ARRAY, items: { type: Type.STRING } },
              universitiesOffering: {
                type: Type.ARRAY,
                description: '3 real universities teaching this degree: 1 Top Global, 1 Scholarship / Tuition-Free, and 1 Accessible.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    name: { type: Type.STRING },
                    country: { type: Type.STRING },
                    tier: { type: Type.STRING, description: 'Top Global, Scholarship / Tuition-Free, or Accessible' },
                    programTitle: { type: Type.STRING },
                    tuitionOrAidNote: { type: Type.STRING },
                    admissionNote: { type: Type.STRING },
                  },
                  required: ['name', 'country', 'tier', 'programTitle', 'tuitionOrAidNote', 'admissionNote'],
                },
              },
            },
            required: [
              'id',
              'name',
              'category',
              'scopeScore',
              'scopeTier',
              'startingSalaryRange',
              'saturationLevel',
              'aiAutomationResistance',
              'growthProjection2035',
              'editorialSummary',
              'coreSkills',
              'careerPaths',
              'topUniversities',
              'universitiesOffering',
            ],
          },
        },
      },
      required: ['fields'],
    };

    try {
      const categoryDirective =
        targetCategory === 'All Fields'
          ? 'spanning across AI & Computing, Medicine & Biotech, Engineering & Energy, Business & Finance, and Hidden & Emerging Hybrid Fields'
          : `strictly within the "${targetCategory}" category`;

      const { data: parsed, groundingSources } = await generateGroundedJson<{ fields?: Array<Record<string, unknown>> }>({
        ai,
        prompt: `Using Google Search to verify real university degree programs and 2026–2035 labor demand, discover 8 distinct, specialized, lesser-known, or emerging niche academic sub-fields ${categoryDirective}.
DO NOT repeat or duplicate any of these already-listed fields:
${existingNames.map((n) => `- ${n}`).join('\n')}

For each of the 8 sub-fields, provide honest scope scores (1–100), realistic starting salary ranges, saturation levels, AI-automation resistance, core skills, career paths, and 3 verified universities teaching that degree (1 Top Global, 1 Scholarship / Tuition-Free, and 1 Accessible).`,
        systemInstruction:
          'You are UniVerse’s academic discovery strategist. Uncover real, specialized university majors that students rarely hear about in high school, grounded in live Google Search results.',
        responseSchema: discoverSchema,
      });

      const clampScore = (val: unknown, fallback: number) => {
        const num = Number(val);
        if (!Number.isFinite(num)) return fallback;
        return Math.max(1, Math.min(100, Math.round(num)));
      };

      const normalizeTier = (rawTier: unknown): 'Top Global' | 'Scholarship / Tuition-Free' | 'Accessible' => {
        const t = String(rawTier ?? '').toLowerCase();
        if (t.includes('scholarship') || t.includes('tuition-free') || t.includes('free')) {
          return 'Scholarship / Tuition-Free';
        }
        if (t.includes('accessible')) {
          return 'Accessible';
        }
        return 'Top Global';
      };

      const allowedSat = new Set(['Low', 'Moderate', 'High', 'Saturated']);
      const allowedCats = new Set(validCategories.slice(1));
      const verifiedAt = new Date().toISOString();

      const rawList = Array.isArray(parsed?.fields) ? parsed.fields : [];
      const existingLower = new Set(existingNames.map((n: string) => n.toLowerCase()));

      const normalizedFields = rawList
        .filter((item): item is Record<string, unknown> => typeof item === 'object' && item !== null)
        .filter((item) => {
          const nm = String(item.name ?? '').trim();
          return nm.length > 0 && !existingLower.has(nm.toLowerCase());
        })
        .slice(0, 8)
        .map((item, idx) => {
          const score = clampScore(item.scopeScore, 76);
          const tier =
            score >= 82 ? 'High Scope' : score >= 68 ? 'Growing' : score >= 50 ? 'Competitive' : 'Niche';
          const name = String(item.name ?? 'Specialized Field').trim();
          const itemCat =
            targetCategory !== 'All Fields'
              ? targetCategory
              : allowedCats.has(String(item.category))
              ? String(item.category)
              : 'Hidden & Emerging Hybrid Fields';
          const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
          const offeringsRaw = Array.isArray(item.universitiesOffering) ? item.universitiesOffering : [];
          const universitiesOffering = offeringsRaw
            .filter((u): u is Record<string, unknown> => typeof u === 'object' && u !== null)
            .map((u) => ({
              name: String(u.name ?? '').trim(),
              country: String(u.country ?? '').trim(),
              tier: normalizeTier(u.tier),
              programTitle: String(u.programTitle ?? '').trim(),
              tuitionOrAidNote: String(u.tuitionOrAidNote ?? '').trim(),
              admissionNote: String(u.admissionNote ?? '').trim(),
            }))
            .filter((u) => u.name.length > 0);

          return {
            ...item,
            id: `${slugBase}-${Date.now().toString(36)}-${idx}`,
            name,
            category: itemCat,
            scopeScore: score,
            scopeTier: tier,
            aiAutomationResistance: clampScore(item.aiAutomationResistance, 80),
            saturationLevel: allowedSat.has(String(item.saturationLevel))
              ? String(item.saturationLevel)
              : 'Low',
            universitiesOffering,
            isAiGenerated: true,
            groundingSources,
            verifiedAt,
          };
        });

      return res.json({ fields: normalizedFields });
    } catch (err) {
      return handleGeminiError(res, err);
    }
  });

  // 2c. Load More Universities Offering a Specific Field via Gemini API + Google Search Grounding
  app.post('/api/field/universities', async (req, res) => {
    const fieldName = typeof req.body?.fieldName === 'string' ? req.body.fieldName.trim() : '';
    const category = typeof req.body?.category === 'string' ? req.body.category.trim() : '';
    const existingUniversityNames: string[] = Array.isArray(req.body?.existingUniversityNames)
      ? (req.body.existingUniversityNames as unknown[])
          .filter((n): n is string => typeof n === 'string' && n.trim().length > 0)
          .slice(0, 60)
      : [];

    if (!fieldName || fieldName.length < 2 || fieldName.length > 140) {
      return res.status(400).json({ error: 'Please specify a valid academic field name.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.',
      });
    }

    const universitiesSchema = {
      type: Type.OBJECT,
      properties: {
        universities: {
          type: Type.ARRAY,
          description: '6 real universities: 2 Top Global, 2 Scholarship / Tuition-Free, and 2 Accessible.',
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              country: { type: Type.STRING },
              tier: {
                type: Type.STRING,
                description: 'Must be exactly one of: Top Global, Scholarship / Tuition-Free, Accessible',
              },
              programTitle: { type: Type.STRING },
              tuitionOrAidNote: { type: Type.STRING },
              admissionNote: { type: Type.STRING },
            },
            required: ['name', 'country', 'tier', 'programTitle', 'tuitionOrAidNote', 'admissionNote'],
          },
        },
      },
      required: ['universities'],
    };

    try {
      const { data: parsed, groundingSources } = await generateGroundedJson<{
        universities?: Array<Record<string, unknown>>;
      }>({
        ai,
        prompt: `Using Google Search to verify live official degree catalogs, find 6 additional real universities worldwide offering degree programs in "${fieldName}"${category ? ` (${category})` : ''}.
Return exactly:
- 2 "Top Global" universities (world-leading research hubs)
- 2 "Scholarship / Tuition-Free" universities (zero/low public tuition in Europe/Asia or major full-ride international scholarships)
- 2 "Accessible" universities (strong accredited programs with realistic admission rates)

DO NOT repeat any of these already-listed universities:
${existingUniversityNames.map((u) => `- ${u}`).join('\n') || '- None'}`,
        systemInstruction:
          'You are UniVerse’s global admissions researcher. Return only real, verified university programs and accurate tuition/scholarship figures grounded via Google Search.',
        responseSchema: universitiesSchema,
      });

      const normalizeTier = (rawTier: unknown): 'Top Global' | 'Scholarship / Tuition-Free' | 'Accessible' => {
        const t = String(rawTier ?? '').toLowerCase();
        if (t.includes('scholarship') || t.includes('tuition-free') || t.includes('free')) {
          return 'Scholarship / Tuition-Free';
        }
        if (t.includes('accessible')) {
          return 'Accessible';
        }
        return 'Top Global';
      };

      const existingLower = new Set(existingUniversityNames.map((n: string) => n.toLowerCase()));
      const rawList = Array.isArray(parsed?.universities) ? parsed.universities : [];
      const universities = rawList
        .filter((u): u is Record<string, unknown> => typeof u === 'object' && u !== null)
        .map((u) => ({
          name: String(u.name ?? '').trim(),
          country: String(u.country ?? '').trim(),
          tier: normalizeTier(u.tier),
          programTitle: String(u.programTitle ?? '').trim(),
          tuitionOrAidNote: String(u.tuitionOrAidNote ?? '').trim(),
          admissionNote: String(u.admissionNote ?? '').trim(),
        }))
        .filter((u) => u.name.length > 0 && !existingLower.has(u.name.toLowerCase()));

      return res.json({
        universities,
        groundingSources,
        verifiedAt: new Date().toISOString(),
      });
    } catch (err) {
      return handleGeminiError(res, err);
    }
  });

  // 2d. Field Finder Quiz Recommendations via Gemini API + Google Search Grounding
  app.post('/api/field/quiz', async (req, res) => {
    const subjects: string[] = Array.isArray(req.body?.subjects)
      ? (req.body.subjects as unknown[])
          .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
          .slice(0, 10)
      : [];
    const budgetPreference =
      typeof req.body?.budgetPreference === 'string' ? req.body.budgetPreference.trim() : '';
    const careerStyle =
      typeof req.body?.careerStyle === 'string' ? req.body.careerStyle.trim() : '';

    if (subjects.length === 0 || !budgetPreference || !careerStyle) {
      return res.status(400).json({
        error: 'Please select at least one favorite school subject, your budget preference, and your preferred career style.',
      });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.',
      });
    }

    const quizSchema = {
      type: Type.OBJECT,
      properties: {
        recommendations: {
          type: Type.ARRAY,
          description: 'Exactly 5 tailored high-scope academic field recommendations.',
          items: {
            type: Type.OBJECT,
            properties: {
              fitReason: {
                type: Type.STRING,
                description: '2-sentence explanation tying their favorite subjects and career style directly to this field.',
              },
              budgetMatchNote: {
                type: Type.STRING,
                description: '1-sentence explanation of how the recommended universities satisfy their budget preference.',
              },
              field: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  category: {
                    type: Type.STRING,
                    description:
                      'One of: AI & Computing, Medicine & Biotech, Engineering & Energy, Business & Finance, Hidden & Emerging Hybrid Fields',
                  },
                  scopeScore: { type: Type.INTEGER, description: 'Integer 75 to 98 reflecting strong 2026-2035 future scope' },
                  scopeTier: { type: Type.STRING },
                  startingSalaryRange: { type: Type.STRING },
                  saturationLevel: { type: Type.STRING, description: 'Low, Moderate, High, or Saturated' },
                  aiAutomationResistance: { type: Type.INTEGER, description: 'Integer 1 to 100' },
                  growthProjection2035: { type: Type.STRING },
                  editorialSummary: { type: Type.STRING },
                  coreSkills: { type: Type.ARRAY, items: { type: Type.STRING } },
                  careerPaths: { type: Type.ARRAY, items: { type: Type.STRING } },
                  topUniversities: { type: Type.ARRAY, items: { type: Type.STRING } },
                  universitiesOffering: {
                    type: Type.ARRAY,
                    description:
                      '3-4 real matching universities offering this field that strongly fit the student budget preference across Top Global, Scholarship / Tuition-Free, and Accessible tiers.',
                    items: {
                      type: Type.OBJECT,
                      properties: {
                        name: { type: Type.STRING },
                        country: { type: Type.STRING },
                        tier: {
                          type: Type.STRING,
                          description: 'Must be one of: Top Global, Scholarship / Tuition-Free, Accessible',
                        },
                        programTitle: { type: Type.STRING },
                        tuitionOrAidNote: { type: Type.STRING },
                        admissionNote: { type: Type.STRING },
                      },
                      required: [
                        'name',
                        'country',
                        'tier',
                        'programTitle',
                        'tuitionOrAidNote',
                        'admissionNote',
                      ],
                    },
                  },
                },
                required: [
                  'id',
                  'name',
                  'category',
                  'scopeScore',
                  'scopeTier',
                  'startingSalaryRange',
                  'saturationLevel',
                  'aiAutomationResistance',
                  'growthProjection2035',
                  'editorialSummary',
                  'coreSkills',
                  'careerPaths',
                  'topUniversities',
                  'universitiesOffering',
                ],
              },
            },
            required: ['fitReason', 'budgetMatchNote', 'field'],
          },
        },
      },
      required: ['recommendations'],
    };

    try {
      const budgetGuidance =
        budgetPreference === 'Tuition-Free / Scholarship Only'
          ? 'The student requires Tuition-Free public universities (e.g. Germany, Norway, Finland, Austria, Switzerland low-fee ETH/EPFL) or full-ride international scholarships (Erasmus Mundus, DAAD, Swedish Institute, KAIST, MEXT). Prioritize "Scholarship / Tuition-Free" universities in every recommendation.'
          : budgetPreference === 'Moderate'
          ? 'The student prefers Moderate annual tuition (~$10k–$30k/yr or strong merit bursaries/co-op offsets across Canada, Europe, UK, Australia, or US state flagships).'
          : 'The student is open to Any global budget, including top private US/UK research universities alongside high-ROI European options.';

      const { data: parsed, groundingSources } = await generateGroundedJson<{
        recommendations?: Array<Record<string, unknown>>;
      }>({
        ai,
        prompt: `Using Google Search to verify live 2026–2035 labor trends and real university degree offerings, recommend 5 high-scope academic fields for a student with this profile:
- Favorite School Subjects: ${subjects.join(', ')}
- Budget Preference: ${budgetPreference} (${budgetGuidance})
- Preferred Career Style: ${careerStyle}

IMPORTANT:
1. Prioritize high-scope fields (Scope Score 78–97) and prominently feature lesser-known, high-demand, specialized or hybrid degrees that most high schoolers overlook (e.g., Bioinformatics, Actuarial Science, Mechatronics, Neuromorphic Engineering, Health Informatics, Synthetic Biology, Quantitative Risk, Neurotechnology, Precision Agri-Tech, Photonics, Computational Social Science, etc.) rather than only obvious generic degrees.
2. For each of the 5 fields, include 3–4 real, verified matching universities aligned with their budget preference ("${budgetPreference}").`,
        systemInstruction:
          'You are UniVerse’s academic discovery advisor. Match students to high-scope, often overlooked majors and verified budget-matched universities using live Google Search.',
        responseSchema: quizSchema,
      });

      const clampScore = (val: unknown, fallback: number) => {
        const num = Number(val);
        if (!Number.isFinite(num)) return fallback;
        return Math.max(1, Math.min(100, Math.round(num)));
      };

      const normalizeTier = (rawTier: unknown): 'Top Global' | 'Scholarship / Tuition-Free' | 'Accessible' => {
        const t = String(rawTier ?? '').toLowerCase();
        if (t.includes('scholarship') || t.includes('tuition-free') || t.includes('free')) {
          return 'Scholarship / Tuition-Free';
        }
        if (t.includes('accessible')) {
          return 'Accessible';
        }
        return 'Top Global';
      };

      const allowedSat = new Set(['Low', 'Moderate', 'High', 'Saturated']);
      const allowedCats = new Set([
        'AI & Computing',
        'Medicine & Biotech',
        'Engineering & Energy',
        'Business & Finance',
        'Hidden & Emerging Hybrid Fields',
      ]);
      const verifiedAt = new Date().toISOString();
      const rawRecs = Array.isArray(parsed?.recommendations) ? parsed.recommendations : [];

      const recommendations = rawRecs
        .filter((rec): rec is Record<string, unknown> => typeof rec === 'object' && rec !== null)
        .slice(0, 5)
        .map((rec, idx) => {
          const rawField =
            typeof rec.field === 'object' && rec.field !== null
              ? (rec.field as Record<string, unknown>)
              : {};
          const name = String(rawField.name ?? 'Specialized High-Scope Field').trim();
          const score = clampScore(rawField.scopeScore, 84);
          const tier =
            score >= 82 ? 'High Scope' : score >= 68 ? 'Growing' : score >= 50 ? 'Competitive' : 'Niche';
          const slugBase = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
          const offeringsRaw = Array.isArray(rawField.universitiesOffering)
            ? rawField.universitiesOffering
            : [];
          const universitiesOffering = offeringsRaw
            .filter((u): u is Record<string, unknown> => typeof u === 'object' && u !== null)
            .map((u) => ({
              name: String(u.name ?? '').trim(),
              country: String(u.country ?? '').trim(),
              tier: normalizeTier(u.tier),
              programTitle: String(u.programTitle ?? '').trim(),
              tuitionOrAidNote: String(u.tuitionOrAidNote ?? '').trim(),
              admissionNote: String(u.admissionNote ?? '').trim(),
            }))
            .filter((u) => u.name.length > 0);

          return {
            fitReason: String(rec.fitReason ?? '').trim(),
            budgetMatchNote: String(rec.budgetMatchNote ?? '').trim(),
            field: {
              ...rawField,
              id: `${slugBase}-quiz-${Date.now().toString(36)}-${idx}`,
              name,
              category: allowedCats.has(String(rawField.category))
                ? String(rawField.category)
                : 'Hidden & Emerging Hybrid Fields',
              scopeScore: score,
              scopeTier: tier,
              startingSalaryRange: String(rawField.startingSalaryRange ?? '$78,000 – $125,000'),
              saturationLevel: allowedSat.has(String(rawField.saturationLevel))
                ? String(rawField.saturationLevel)
                : 'Low',
              aiAutomationResistance: clampScore(rawField.aiAutomationResistance, 85),
              growthProjection2035: String(rawField.growthProjection2035 ?? ''),
              editorialSummary: String(rawField.editorialSummary ?? ''),
              coreSkills: Array.isArray(rawField.coreSkills)
                ? rawField.coreSkills.map((s) => String(s))
                : [],
              careerPaths: Array.isArray(rawField.careerPaths)
                ? rawField.careerPaths.map((s) => String(s))
                : [],
              topUniversities: Array.isArray(rawField.topUniversities)
                ? rawField.topUniversities.map((s) => String(s))
                : universitiesOffering.map((u) => u.name),
              universitiesOffering,
              isAiGenerated: true,
              groundingSources,
              verifiedAt,
            },
          };
        })
        .sort((a, b) => b.field.scopeScore - a.field.scopeScore);

      return res.json({
        recommendations,
        groundingSources,
        verifiedAt,
      });
    } catch (err) {
      return handleGeminiError(res, err);
    }
  });

  // 3. AI Application & Essay Coach (SSE Streaming Chat with Google Search Grounding + My Assets Context)
  app.post('/api/coach/chat', async (req, res) => {
    const rawMessages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const savedUniversities = Array.isArray(req.body?.savedUniversities) ? req.body.savedUniversities : [];
    const savedFields = Array.isArray(req.body?.savedFields) ? req.body.savedFields : [];

    if (rawMessages.length === 0 || rawMessages.length > 40) {
      return res.status(400).json({ error: 'Conversation history must include between 1 and 40 messages.' });
    }

    const sanitizedContents = rawMessages
      .filter(
        (m: unknown): m is { role: 'user' | 'model'; text: string } =>
          typeof m === 'object' &&
          m !== null &&
          ((m as { role?: string }).role === 'user' || (m as { role?: string }).role === 'model') &&
          typeof (m as { text?: unknown }).text === 'string' &&
          (m as { text: string }).text.trim().length > 0
      )
      .slice(-20)
      .map((m: { role: 'user' | 'model'; text: string }) => ({
        role: m.role,
        parts: [{ text: m.text.slice(0, 8000) }],
      }));

    if (sanitizedContents.length === 0) {
      return res.status(400).json({ error: 'Please provide a valid message to send to your coach.' });
    }

    const ai = getGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is not configured. Please add your API key in Settings > Secrets.',
      });
    }

    const uniContextLines = savedUniversities
      .slice(0, 12)
      .map((u: Record<string, unknown>) => {
        const name = typeof u.name === 'string' ? u.name : 'University';
        const country = typeof u.country === 'string' ? u.country : '';
        const tuition = typeof u.annualTuitionDisplay === 'string' ? u.annualTuitionDisplay : '';
        const gpa = typeof u.gpaExpectation === 'string' ? u.gpaExpectation : '';
        const visa = typeof u.postGradWorkVisa === 'string' ? u.postGradWorkVisa : '';
        return `- ${name} (${country}) | Tuition: ${tuition} | GPA/Entry: ${gpa} | Visa: ${visa}`;
      })
      .join('\n');

    const fieldContextLines = savedFields
      .slice(0, 12)
      .map((f: Record<string, unknown>) => {
        const name = typeof f.name === 'string' ? f.name : 'Field';
        const score = typeof f.scopeScore === 'number' ? f.scopeScore : '';
        const salary = typeof f.startingSalaryRange === 'string' ? f.startingSalaryRange : '';
        return `- ${name} (Scope Score: ${score}/100, Starting Salary: ${salary})`;
      })
      .join('\n');

    const todayIso = new Date().toISOString().slice(0, 10);
    const systemInstruction = `You are UniVerse AI Application & Essay Coach — a seasoned former admissions committee reader and international scholarship advisor with live Google Search access. Today's date is ${todayIso}.
Your coaching is concrete, tailored, structured, and verified against live admissions, tuition, and real-time scholarship deadlines as of ${todayIso} whenever facts or dates are discussed. When drafting Statements of Purpose (SOPs), Motivation Letters, or Cold Emails to Professors, write crisp, compelling prose with clear placeholders like [Your Specific Project/Lab] only where personal facts are needed, and cite exact characteristics of the student's saved target universities when relevant.

STUDENT'S SAVED "MY ASSETS" CONTEXT:
Target Universities (${savedUniversities.length}):
${uniContextLines || '- None saved yet. Encourage the student to save target schools in Explore Universities or ask about any institution directly.'}

Chosen Fields of Study (${savedFields.length}):
${fieldContextLines || '- None saved yet.'}

Always verify current tuition, application deadlines, and scholarship rules with Google Search when comparing schools or advising on timelines. Keep formatting clean with clear headings and bullet lists.`;

    try {
      res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
      res.setHeader('Cache-Control', 'no-cache, no-transform');
      res.setHeader('Connection', 'keep-alive');

      const stream = await ai.models.generateContentStream({
        model: MODEL_NAME,
        contents: sanitizedContents,
        config: {
          systemInstruction,
          tools: [{ googleSearch: {} }],
        },
      });

      const collectedSources = new Map<string, GroundingSource>();

      for await (const chunk of stream) {
        const text = chunk.text ?? '';
        if (text) {
          res.write(`data: ${JSON.stringify({ text })}\n\n`);
        }
        const chunks = chunk.candidates?.[0]?.groundingMetadata?.groundingChunks as
          | Array<{ web?: { uri?: string; title?: string } }>
          | undefined;
        if (chunks) {
          extractGroundingSources(chunks, collectedSources);
        }
      }

      if (collectedSources.size > 0) {
        res.write(`data: ${JSON.stringify({ sources: Array.from(collectedSources.values()) })}\n\n`);
      }
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (err) {
      if (!res.headersSent) {
        return handleGeminiError(res, err);
      }
      const message = err instanceof Error ? err.message : 'Streaming failed';
      res.write(`data: ${JSON.stringify({ error: message })}\n\n`);
      res.end();
    }
  });

  // Vite middleware in dev, static serving in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`UniVerse server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
