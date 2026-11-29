import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  Shield,
  GraduationCap,
  Award,
  Globe,
  Loader2,
  AlertCircle,
  Plus,
} from 'lucide-react';
import type {
  AcademicField,
  FieldUniversityOffering,
  GroundingSource,
  UniversityOfferingTier,
} from '../types/universe';
import { GroundedSourcesList } from './GroundedSourcesList';

interface FieldDetailViewProps {
  field: AcademicField;
  isSaved: boolean;
  onToggleSave: (field: AcademicField) => void;
  onUpdateField: (updated: AcademicField) => void;
  onBack: () => void;
}

const TIER_ORDER: UniversityOfferingTier[] = [
  'Top Global',
  'Scholarship / Tuition-Free',
  'Accessible',
];

const TIER_META: Record<
  UniversityOfferingTier,
  {
    subtitle: string;
    badgeClass: string;
    icon: React.ReactNode;
  }
> = {
  'Top Global': {
    subtitle: 'World-leading research labs, flagship faculty, and top global prestige',
    badgeClass: 'bg-[#4A7C59] text-white',
    icon: <Award className="w-4 h-4 text-[#4A7C59]" aria-hidden="true" />,
  },
  'Scholarship / Tuition-Free': {
    subtitle: 'Zero/low public tuition hubs or major full-ride international scholarships',
    badgeClass: 'bg-[#D97757] text-[#2B2D2A]',
    icon: <GraduationCap className="w-4 h-4 text-[#B85738]" aria-hidden="true" />,
  },
  Accessible: {
    subtitle: 'Realistic admission rates, transparent entry paths, and strong job placement',
    badgeClass: 'neu-raised-sm text-[#4A7C59]',
    icon: <Globe className="w-4 h-4 text-[#4A7C59]" aria-hidden="true" />,
  },
};

export const FieldDetailView: React.FC<FieldDetailViewProps> = ({
  field,
  isSaved,
  onToggleSave,
  onUpdateField,
  onBack,
}) => {
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [tierFilter, setTierFilter] = useState<'All' | UniversityOfferingTier>('All');

  const isHighScope = field.scopeScore >= 82;

  const offerings = useMemo<FieldUniversityOffering[]>(() => {
    if (field.universitiesOffering && field.universitiesOffering.length > 0) {
      return field.universitiesOffering;
    }
    // Fallback for any previously cached field objects lacking structured tiers
    return field.topUniversities.map((uniName) => ({
      name: uniName,
      country: 'Global',
      tier: 'Top Global' as UniversityOfferingTier,
      programTitle: `Degree Programs in ${field.name}`,
      tuitionOrAidNote: 'Check official university portal or click "Load More Universities" for verified aid details.',
      admissionNote: 'Click "Load More Universities" below to fetch live admissions criteria.',
    }));
  }, [field]);

  const groupedOfferings = useMemo(() => {
    const groups: Record<UniversityOfferingTier, FieldUniversityOffering[]> = {
      'Top Global': [],
      'Scholarship / Tuition-Free': [],
      Accessible: [],
    };
    for (const uni of offerings) {
      groups[uni.tier]?.push(uni);
    }
    return groups;
  }, [offerings]);

  const visibleTiers = useMemo(() => {
    if (tierFilter === 'All') return TIER_ORDER;
    return [tierFilter];
  }, [tierFilter]);

  const handleLoadMoreUniversities = async () => {
    setIsLoadingMore(true);
    setLoadError(null);

    try {
      const existingNames = Array.from(
        new Set([
          ...offerings.map((u) => u.name),
          ...field.topUniversities,
        ])
      );

      const res = await fetch('/api/field/universities', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fieldName: field.name,
          category: field.category,
          existingUniversityNames: existingNames,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setLoadError(data?.error || 'Could not load additional universities right now.');
        return;
      }

      const incoming = Array.isArray(data?.universities)
        ? (data.universities as FieldUniversityOffering[])
        : [];
      if (incoming.length === 0) {
        setLoadError('No additional distinct universities were returned. Try again in a moment.');
        return;
      }

      const existingLower = new Set(offerings.map((u) => u.name.toLowerCase()));
      const dedupedIncoming = incoming.filter(
        (u) => u.name && !existingLower.has(u.name.toLowerCase())
      );

      const mergedSourcesMap = new Map<string, GroundingSource>();
      for (const s of field.groundingSources ?? []) {
        if (s.uri) mergedSourcesMap.set(s.uri, s);
      }
      for (const s of (data?.groundingSources as GroundingSource[] | undefined) ?? []) {
        if (s.uri && !mergedSourcesMap.has(s.uri)) mergedSourcesMap.set(s.uri, s);
      }

      const updatedField: AcademicField = {
        ...field,
        universitiesOffering: [...offerings, ...dedupedIncoming],
        topUniversities: Array.from(
          new Set([...field.topUniversities, ...dedupedIncoming.map((u) => u.name)])
        ),
        groundingSources: Array.from(mergedSourcesMap.values()),
        verifiedAt: data?.verifiedAt || new Date().toISOString(),
      };

      onUpdateField(updatedField);
    } catch {
      setLoadError('Network error while contacting Gemini university discovery service.');
    } finally {
      setIsLoadingMore(false);
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 space-y-6">
      <button
        type="button"
        onClick={onBack}
        className="neu-btn px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#2B2D2A] inline-flex items-center gap-2 min-h-[42px]"
      >
        <ArrowLeft className="w-4 h-4 text-[#4A7C59]" aria-hidden="true" />
        <span>Back to Fields by Future Scope</span>
      </button>

      {/* Main Field Editorial Overview */}
      <article className="neu-raised p-6 sm:p-10 space-y-8">
        <header className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#63645F]">
              <span className="font-semibold text-[#4A7C59]">{field.category}</span>
              <span aria-hidden="true">·</span>
              {isHighScope ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#D97757] text-[#2B2D2A] font-bold">
                  High Scope (2026–2035)
                </span>
              ) : (
                <span className="font-semibold text-[#63645F]">{field.scopeTier}</span>
              )}
              {field.isAiGenerated && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-[#4A7C59]">AI-Evaluated Degree</span>
                </>
              )}
            </div>

            <h1 className="text-2xl sm:text-4xl font-extrabold text-[#2B2D2A] tracking-tight leading-[1.15]">
              {field.name}
            </h1>

            <p className="text-sm sm:text-base leading-[1.7] text-[#63645F]">
              {field.editorialSummary}
            </p>
          </div>

          {/* Scope Score & Save Action */}
          <div className="flex sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-4 shrink-0">
            <div className="neu-inset-sm px-5 py-4 min-w-[190px]">
              <div className="flex items-baseline justify-between gap-3">
                <span className="text-xs font-semibold text-[#63645F]">Scope Score</span>
                <span
                  className={`font-mono-tabular text-3xl font-extrabold ${
                    isHighScope ? 'text-[#B85738]' : 'text-[#4A7C59]'
                  }`}
                >
                  {field.scopeScore}
                  <span className="text-xs font-medium text-[#63645F]">/100</span>
                </span>
              </div>
              <div className="mt-2.5 h-2.5 w-full rounded-full neu-inset-sm overflow-hidden bg-[#e5e2d9]">
                <div
                  className={`h-full rounded-full transition-all duration-300 ${
                    isHighScope ? 'bg-[#D97757]' : 'bg-[#4A7C59]'
                  }`}
                  style={{ width: `${field.scopeScore}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={() => onToggleSave(field)}
              className={`px-5 py-3 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 min-h-[44px] whitespace-nowrap ${
                isSaved ? 'neu-btn-active text-[#4A7C59]' : 'neu-btn-primary'
              }`}
            >
              {isSaved ? (
                <>
                  <Check className="w-4 h-4" aria-hidden="true" />
                  <span>Saved to My Assets</span>
                </>
              ) : (
                <>
                  <Bookmark className="w-4 h-4" aria-hidden="true" />
                  <span>+ Save Field to My Assets</span>
                </>
              )}
            </button>
          </div>
        </header>

        {/* 4-Metric Quantitative Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="neu-inset-sm p-4">
            <span className="block text-[11px] font-medium text-[#63645F]">
              Starting Salary Range
            </span>
            <span className="block font-mono-tabular text-sm sm:text-base font-bold text-[#2B2D2A] mt-1">
              {field.startingSalaryRange}
            </span>
          </div>

          <div className="neu-inset-sm p-4">
            <span className="block text-[11px] font-medium text-[#63645F]">
              Job Market Saturation
            </span>
            <span
              className={`block text-sm sm:text-base font-bold mt-1 ${
                field.saturationLevel === 'Low'
                  ? 'text-[#4A7C59]'
                  : field.saturationLevel === 'Saturated'
                  ? 'text-[#DC2626]'
                  : 'text-[#2B2D2A]'
              }`}
            >
              {field.saturationLevel} Saturation
            </span>
          </div>

          <div className="neu-inset-sm p-4">
            <span className="text-[11px] font-medium text-[#63645F] flex items-center gap-1">
              <Shield className="w-3.5 h-3.5 text-[#4A7C59]" aria-hidden="true" />
              <span>AI-Automation Resistance</span>
            </span>
            <span className="block font-mono-tabular text-sm sm:text-base font-bold text-[#2B2D2A] mt-1">
              {field.aiAutomationResistance} / 100
            </span>
          </div>

          <div className="neu-inset-sm p-4">
            <span className="block text-[11px] font-medium text-[#63645F]">
              2035 Outlook
            </span>
            <span className="block text-xs sm:text-sm font-medium text-[#2B2D2A] mt-1 leading-relaxed">
              {field.growthProjection2035}
            </span>
          </div>
        </div>

        {/* Core Skills & Primary Career Paths */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2 border-t border-[#dedbd2]/70">
          <div className="neu-inset-sm p-5 space-y-2.5">
            <h2 className="text-sm font-bold text-[#2B2D2A]">Core Skills &amp; Prerequisites</h2>
            <ul className="space-y-1.5 text-sm text-[#63645F]">
              {field.coreSkills.map((skill, idx) => (
                <li key={idx}>• {skill}</li>
              ))}
            </ul>
          </div>

          <div className="neu-inset-sm p-5 space-y-2.5">
            <h2 className="text-sm font-bold text-[#2B2D2A]">Primary Career Paths</h2>
            <ul className="space-y-1.5 text-sm text-[#63645F]">
              {field.careerPaths.map((role, idx) => (
                <li key={idx}>• {role}</li>
              ))}
            </ul>
          </div>
        </div>

        {/* Universities Offering This Field Section */}
        <section className="pt-6 border-t border-[#dedbd2]/80 space-y-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <p className="text-xs font-bold tracking-wide text-[#4A7C59]">
                Where to Study This Degree
              </p>
              <h2 className="text-xl sm:text-2xl font-extrabold text-[#2B2D2A]">
                Universities Offering This Field ({offerings.length})
              </h2>
              <p className="text-xs sm:text-sm text-[#63645F]">
                Compare elite global research leaders, tuition-free / scholarship-rich public hubs, and accessible programs with realistic entry criteria.
              </p>
            </div>

            {/* Tier Quick Filter Pills */}
            <div className="flex flex-wrap items-center gap-2">
              {(['All', ...TIER_ORDER] as const).map((tierOption) => {
                const active = tierFilter === tierOption;
                const count =
                  tierOption === 'All'
                    ? offerings.length
                    : groupedOfferings[tierOption].length;
                return (
                  <button
                    key={tierOption}
                    type="button"
                    onClick={() => setTierFilter(tierOption)}
                    className={`px-3.5 py-2 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                      active
                        ? 'bg-[#4A7C59] text-white shadow-[4px_4px_10px_#cfcbc0,-3px_-3px_8px_#ffffff]'
                        : 'neu-btn text-[#63645F] hover:text-[#2B2D2A]'
                    }`}
                  >
                    {tierOption} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-7">
            {visibleTiers.map((tier) => {
              const list = groupedOfferings[tier];
              const meta = TIER_META[tier];
              if (list.length === 0) return null;

              return (
                <div key={tier} className="space-y-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      {meta.icon}
                      <h3 className="text-base font-bold text-[#2B2D2A]">{tier}</h3>
                      <span
                        className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${meta.badgeClass}`}
                      >
                        {list.length} {list.length === 1 ? 'University' : 'Universities'}
                      </span>
                    </div>
                    <p className="text-xs text-[#63645F]">{meta.subtitle}</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {list.map((uni, idx) => (
                      <div
                        key={`${uni.name}-${idx}`}
                        className="neu-inset-sm p-5 space-y-2.5 flex flex-col justify-between"
                      >
                        <div className="space-y-1.5">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h4 className="text-sm sm:text-base font-bold text-[#2B2D2A]">
                                {uni.name}
                              </h4>
                              <p className="text-xs font-medium text-[#63645F]">{uni.country}</p>
                            </div>
                            <span
                              className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold shrink-0 ${meta.badgeClass}`}
                            >
                              {uni.tier}
                            </span>
                          </div>

                          <p className="text-xs sm:text-sm font-semibold text-[#4A7C59]">
                            {uni.programTitle}
                          </p>
                        </div>

                        <div className="space-y-1.5 pt-2 border-t border-[#dedbd2]/60 text-xs">
                          <p className="text-[#2B2D2A]">
                            <span className="font-semibold">Tuition &amp; Aid: </span>
                            <span className="text-[#63645F]">{uni.tuitionOrAidNote}</span>
                          </p>
                          <p className="text-[#2B2D2A]">
                            <span className="font-semibold">Admissions Reality: </span>
                            <span className="text-[#63645F]">{uni.admissionNote}</span>
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          {loadError && (
            <div
              role="alert"
              className="neu-inset-sm px-4 py-3 flex items-start gap-2.5 text-sm text-[#DC2626]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{loadError}</span>
            </div>
          )}

          {/* Load More Universities Powered by Gemini AI */}
          <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4 neu-inset-sm p-5">
            <div className="space-y-0.5">
              <p className="text-sm font-bold text-[#2B2D2A]">
                Want more universities teaching {field.name}?
              </p>
              <p className="text-xs text-[#63645F]">
                Use Gemini AI + Google Search Grounding to load 6 more verified Top Global, Scholarship / Tuition-Free, and Accessible options.
              </p>
            </div>
            <button
              type="button"
              disabled={isLoadingMore}
              onClick={handleLoadMoreUniversities}
              className="neu-btn-primary px-5 py-3 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 min-h-[44px] whitespace-nowrap shrink-0 disabled:opacity-70"
            >
              {isLoadingMore ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Loading More Universities...</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Load More Universities</span>
                </>
              )}
            </button>
          </div>
        </section>

        {(field.groundingSources?.length ?? 0) > 0 && (
          <div className="pt-4 border-t border-[#dedbd2]/70">
            <GroundedSourcesList
              sources={field.groundingSources}
              verifiedAt={field.verifiedAt}
            />
          </div>
        )}
      </article>
    </section>
  );
};
