export type RegionName =
  | 'North America'
  | 'Europe'
  | 'Asia'
  | 'Australia'
  | 'Middle East'
  | 'Latin America'
  | 'Africa';

export type ScholarshipTier = 'High' | 'Moderate' | 'Limited';

export interface UniversityScholarship {
  name: string;
  coverage: string;
  eligibility: string;
  deadlineNote: string;
  deadlineIso?: string;
  officialUrl?: string;
}

export interface DeadlineItem {
  id: string;
  label: string;
  deadlineIso: string; // YYYY-MM-DD
  category: 'Scholarship' | 'Admission' | 'Custom';
  note?: string;
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface UniversityProfile {
  id: string;
  name: string;
  shortName: string;
  country: string;
  city: string;
  region: RegionName;
  imageUrl?: string;
  websiteUrl?: string;
  scholarshipPageUrl?: string;
  establishedYear: number;
  worldRankRange: string;
  acceptanceRate: string;
  studentBodySize: string;
  annualTuitionUsd: number;
  annualTuitionDisplay: string;
  monthlyLivingUsd: number;
  scholarshipAvailability: ScholarshipTier;
  scholarshipSummary: string;
  overviewEditorial: string[];
  howToGetIn: {
    gpaExpectation: string;
    requiredTests: string[];
    applicationTimeline: string[];
    admissionsStrategy: string;
  };
  realConditions: {
    campusCulture: string;
    academicPressure: string;
    housingReality: string;
    partTimeWorkOpportunities: string;
    postGradWorkVisa: string;
  };
  costBreakdown: {
    tuitionPerYear: string;
    rentPerMonth: string;
    foodPerMonth: string;
    transportAndMiscPerMonth: string;
    totalAnnualEstimate: string;
  };
  scholarships: UniversityScholarship[];
  applicationDeadlines?: DeadlineItem[];
  topFields: string[];
  isAiGenerated?: boolean;
  groundingSources?: GroundingSource[];
  verifiedAt?: string;
}

export type ScopeTier = 'High Scope' | 'Growing' | 'Competitive' | 'Niche';
export type SaturationLevel = 'Low' | 'Moderate' | 'High' | 'Saturated';

export type FieldCategory =
  | 'All Fields'
  | 'AI & Computing'
  | 'Medicine & Biotech'
  | 'Engineering & Energy'
  | 'Business & Finance'
  | 'Hidden & Emerging Hybrid Fields';

export const FIELD_CATEGORIES: FieldCategory[] = [
  'All Fields',
  'AI & Computing',
  'Medicine & Biotech',
  'Engineering & Energy',
  'Business & Finance',
  'Hidden & Emerging Hybrid Fields',
];

export type UniversityOfferingTier =
  | 'Top Global'
  | 'Scholarship / Tuition-Free'
  | 'Accessible';

export interface FieldUniversityOffering {
  name: string;
  country: string;
  tier: UniversityOfferingTier;
  programTitle: string;
  tuitionOrAidNote: string;
  admissionNote: string;
}

export interface AcademicField {
  id: string;
  name: string;
  category: string;
  scopeScore: number;
  scopeTier: ScopeTier;
  startingSalaryRange: string;
  saturationLevel: SaturationLevel;
  aiAutomationResistance: number;
  growthProjection2035: string;
  editorialSummary: string;
  coreSkills: string[];
  careerPaths: string[];
  topUniversities: string[];
  universitiesOffering?: FieldUniversityOffering[];
  isAiGenerated?: boolean;
  groundingSources?: GroundingSource[];
  verifiedAt?: string;
}

export type ChecklistKey =
  | 'transcripts'
  | 'englishTest'
  | 'sopDrafted'
  | 'recommendations'
  | 'financialProof'
  | 'visaApplied';

export type ApplicationChecklist = Record<ChecklistKey, boolean>;

export interface SavedUniversityAsset {
  university: UniversityProfile;
  savedAt: string;
  checklist: ApplicationChecklist;
  notes?: string;
  customDeadlines?: DeadlineItem[];
}

export interface SavedFieldAsset {
  field: AcademicField;
  savedAt: string;
}

export interface CoachMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: string;
  groundingSources?: GroundingSource[];
}

export interface QuizRecommendation {
  field: AcademicField;
  fitReason: string;
  budgetMatchNote: string;
}

export type ActiveTab = 'universities' | 'fields' | 'quiz' | 'coach' | 'assets';
export type LegalPageKey = 'about' | 'privacy' | 'terms' | 'contact';
