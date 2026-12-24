import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Bookmark,
  Check,
  Loader2,
  ArrowRight,
  RotateCcw,
  AlertCircle,
  ExternalLink,
  Globe,
  Award,
} from 'lucide-react';
import type { ScholarshipTier, UniversityProfile } from '../types/universe';
import {
  resolveOfficialScholarshipPageUrl,
  resolveOfficialWebsiteUrl,
} from '../utils/officialLinks';
import {
  isJsonResponse,
  isServerSearchApiAvailable,
  markServerSearchApiAvailable,
  markServerSearchApiUnavailable,
  searchClientWorldDirectory,
} from '../utils/clientWorldDirectory';
import { AdSlot } from './AdSlot';
import { UniversityDetailArticle, UniversityVisualHeader } from './UniversityDetailArticle';

interface UniversityExplorerProps {
  universities: UniversityProfile[];
  onAddAiUniversity: (uni: UniversityProfile) => void;
  onUpdateUniversity: (uni: UniversityProfile) => void;
  selectedUniversity: UniversityProfile | null;
  onSelectUniversity: (uni: UniversityProfile | null) => void;
  isUniversitySaved: (id: string) => boolean;
  onToggleSaveUniversity: (uni: UniversityProfile) => void;
  onAskCoachForUniversity: (uni: UniversityProfile) => void;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
}

type BudgetFilter = 'all' | 'under-10k' | '10k-40k' | '40k-plus';

const PAGE_SIZE = 12;

export const UniversityExplorer: React.FC<UniversityExplorerProps> = ({
  universities,
  onAddAiUniversity,
  onUpdateUniversity,
  selectedUniversity,
  onSelectUniversity,
  isUniversitySaved,
  onToggleSaveUniversity,
  onAskCoachForUniversity,
  searchInputRef,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [countryFilter, setCountryFilter] = useState<string>('all');
  const [budgetFilter, setBudgetFilter] = useState<BudgetFilter>('all');
  const [scholarshipFilter, setScholarshipFilter] = useState<'all' | ScholarshipTier>('all');

  const [serverUniversities, setServerUniversities] = useState<UniversityProfile[] | null>(null);
  const [serverTotal, setServerTotal] = useState<number | null>(null);
  const [totalDirectoryCount, setTotalDirectoryCount] = useState<number>(universities.length);
  const [serverCountries, setServerCountries] = useState<string[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);

  // Debounce text search so typing is smooth while querying 10,000+ universities
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 160);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch matching slice (first 12) from server, or seamlessly fall back to static /data/world_universities.json on Cloudflare Pages
  useEffect(() => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    const queryParams = {
      q: debouncedQuery.trim(),
      country: countryFilter,
      budget: budgetFilter,
      scholarship: scholarshipFilter,
      offset: 0,
      limit: PAGE_SIZE,
    };

    const applyResult = (data: {
      universities?: UniversityProfile[];
      total?: number;
      totalDirectoryCount?: number;
      countries?: string[];
    }) => {
      if (Array.isArray(data?.universities)) {
        setServerUniversities(data.universities);
      }
      if (typeof data?.total === 'number') {
        setServerTotal(data.total);
      }
      if (typeof data?.totalDirectoryCount === 'number') {
        setTotalDirectoryCount(data.totalDirectoryCount);
      }
      if (Array.isArray(data?.countries)) {
        setServerCountries(data.countries);
      }
    };

    const runSearch = async () => {
      setIsSearching(true);
      try {
        if (isServerSearchApiAvailable()) {
          const params = new URLSearchParams({
            q: queryParams.q,
            country: queryParams.country,
            budget: queryParams.budget,
            scholarship: queryParams.scholarship,
            offset: String(queryParams.offset),
            limit: String(queryParams.limit),
          });
          try {
            const res = await fetch(`/api/universities/search?${params.toString()}`, {
              signal: controller.signal,
            });
            if (res.ok && isJsonResponse(res)) {
              const data = await res.json();
              if (controller.signal.aborted) return;
              if (Array.isArray(data?.universities)) {
                markServerSearchApiAvailable();
                applyResult(data);
                return;
              }
            }
            markServerSearchApiUnavailable();
          } catch (err) {
            if (err instanceof Error && err.name === 'AbortError') return;
            markServerSearchApiUnavailable();
          }
        }

        const clientResult = await searchClientWorldDirectory(queryParams);
        if (controller.signal.aborted) return;
        if (clientResult) {
          applyResult(clientResult);
        }
      } finally {
        if (!controller.signal.aborted) {
          setIsSearching(false);
        }
      }
    };

    void runSearch();

    return () => controller.abort();
  }, [debouncedQuery, countryFilter, budgetFilter, scholarshipFilter]);

  const countries = useMemo(() => {
    if (serverCountries && serverCountries.length > 0) {
      return serverCountries;
    }
    const unique = Array.from(new Set(universities.map((u) => u.country)));
    return unique.sort();
  }, [serverCountries, universities]);

  const localFallbackMatches = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return universities.filter((uni) => {
      const matchesQuery =
        !q ||
        uni.name.toLowerCase().includes(q) ||
        uni.shortName.toLowerCase().includes(q) ||
        uni.country.toLowerCase().includes(q) ||
        uni.city.toLowerCase().includes(q) ||
        uni.topFields.some((f) => f.toLowerCase().includes(q));

      const matchesCountry = countryFilter === 'all' || uni.country === countryFilter;

      let matchesBudget = true;
      if (budgetFilter === 'under-10k') matchesBudget = uni.annualTuitionUsd <= 10000;
      else if (budgetFilter === '10k-40k')
        matchesBudget = uni.annualTuitionUsd > 10000 && uni.annualTuitionUsd <= 40000;
      else if (budgetFilter === '40k-plus') matchesBudget = uni.annualTuitionUsd > 40000;

      const matchesScholarship =
        scholarshipFilter === 'all' || uni.scholarshipAvailability === scholarshipFilter;

      return matchesQuery && matchesCountry && matchesBudget && matchesScholarship;
    });
  }, [universities, searchQuery, countryFilter, budgetFilter, scholarshipFilter]);

  // Overlay any freshly generated/verified updates from App state onto server results
  const displayedUniversities = useMemo(() => {
    const baseList = serverUniversities ?? localFallbackMatches.slice(0, PAGE_SIZE);
    const updatedById = new Map(universities.map((u) => [u.id, u]));
    return baseList.map((item) => updatedById.get(item.id) ?? item);
  }, [serverUniversities, localFallbackMatches, universities]);

  const totalMatching = serverTotal ?? localFallbackMatches.length;

  const handleShowMore = async () => {
    if (isLoadingMore || displayedUniversities.length >= totalMatching) return;
    setIsLoadingMore(true);

    const queryParams = {
      q: debouncedQuery.trim(),
      country: countryFilter,
      budget: budgetFilter,
      scholarship: scholarshipFilter,
      offset: displayedUniversities.length,
      limit: PAGE_SIZE,
    };

    const appendResult = (data: {
      universities?: UniversityProfile[];
      total?: number;
    }) => {
      if (Array.isArray(data?.universities)) {
        setServerUniversities((prev) => {
          const current = prev ?? localFallbackMatches.slice(0, PAGE_SIZE);
          const seenIds = new Set(current.map((u) => u.id));
          const next = (data.universities as UniversityProfile[]).filter(
            (u) => !seenIds.has(u.id)
          );
          return [...current, ...next];
        });
      }
      if (typeof data?.total === 'number') {
        setServerTotal(data.total);
      }
    };

    try {
      if (isServerSearchApiAvailable()) {
        const params = new URLSearchParams({
          q: queryParams.q,
          country: queryParams.country,
          budget: queryParams.budget,
          scholarship: queryParams.scholarship,
          offset: String(queryParams.offset),
          limit: String(queryParams.limit),
        });
        try {
          const res = await fetch(`/api/universities/search?${params.toString()}`);
          if (res.ok && isJsonResponse(res)) {
            const data = await res.json();
            if (Array.isArray(data?.universities)) {
              appendResult(data);
              return;
            }
          }
          markServerSearchApiUnavailable();
        } catch {
          markServerSearchApiUnavailable();
        }
      }

      const clientResult = await searchClientWorldDirectory(queryParams);
      if (clientResult) {
        appendResult(clientResult);
      }
    } catch {
      // ignore transient errors on load more
    } finally {
      setIsLoadingMore(false);
    }
  };

  const handleGenerateRealityReport = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const targetName = searchQuery.trim();
    if (!targetName) {
      setApiError('Enter any university name worldwide (e.g., ETH Zurich, NUS, Harvard) to generate its Reality Report.');
      searchInputRef.current?.focus();
      return;
    }

    setIsGenerating(true);
    setApiError(null);

    try {
      const res = await fetch('/api/university/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ universityName: targetName }),
      });
      const data = await res.json();
      if (!res.ok) {
        setApiError(data?.error || 'Could not generate university report right now.');
        return;
      }
      if (data?.university) {
        onAddAiUniversity(data.university);
        setServerUniversities((prev) =>
          prev ? [data.university, ...prev.filter((u) => u.id !== data.university.id)] : [data.university]
        );
        onSelectUniversity(data.university);
      }
    } catch {
      setApiError('Network error while contacting UniVerse intelligence service.');
    } finally {
      setIsGenerating(false);
    }
  };

  const resetFilters = () => {
    setSearchQuery('');
    setDebouncedQuery('');
    setCountryFilter('all');
    setBudgetFilter('all');
    setScholarshipFilter('all');
    setApiError(null);
  };

  if (selectedUniversity) {
    return (
      <UniversityDetailArticle
        university={selectedUniversity}
        isSaved={isUniversitySaved(selectedUniversity.id)}
        onToggleSave={onToggleSaveUniversity}
        onUpdateUniversity={onUpdateUniversity}
        onBack={() => onSelectUniversity(null)}
        onAskCoach={onAskCoachForUniversity}
      />
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8">
      {/* Hero Search & Filter Command Card */}
      <div className="neu-raised p-6 sm:p-10 space-y-6">
        <div className="max-w-3xl space-y-2.5">
          <p className="text-xs font-bold tracking-wide text-[#4A7C59]">
            Global Admissions &amp; Campus Truth
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#2B2D2A] tracking-tight text-balance leading-[1.15]">
            Search any university on earth. Read the unfiltered reality before you apply.
          </h1>
          <p className="text-sm sm:text-base text-[#63645F] leading-relaxed">
            Browse {totalDirectoryCount.toLocaleString()}+ accredited universities, colleges, and institutes across {countries.length} countries—from small regional colleges to global research flagships.
          </p>
        </div>

        {/* Inset Search Bar + Gemini Deep Dive CTA */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!isSearching && totalMatching === 0 && searchQuery.trim()) {
              handleGenerateRealityReport();
            }
          }}
          className="space-y-4"
        >
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
            <div className="relative flex-1 neu-inset flex items-center px-4 min-h-[52px]">
              <Search className="w-5 h-5 text-[#63645F] shrink-0 mr-3" aria-hidden="true" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (apiError) setApiError(null);
                }}
                placeholder="Search any small or large university, college, city, or country worldwide..."
                aria-label="Search universities worldwide"
                className="w-full bg-transparent text-sm sm:text-base text-[#2B2D2A] placeholder-[#63645F]/75 focus:outline-none py-3"
              />
              {isSearching && (
                <Loader2 className="w-4 h-4 animate-spin text-[#4A7C59] shrink-0 ml-2" aria-hidden="true" />
              )}
            </div>

            <button
              type="button"
              disabled={isGenerating}
              onClick={() => handleGenerateRealityReport()}
              className="neu-btn-primary px-6 py-3.5 text-sm font-semibold whitespace-nowrap shrink-0 min-h-[52px] inline-flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Generating Reality Report...</span>
                </>
              ) : (
                <span>Generate Full Reality Report</span>
              )}
            </button>
          </div>

          {apiError && (
            <div
              role="alert"
              className="neu-inset-sm px-4 py-3 flex items-start gap-2.5 text-sm text-[#DC2626]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{apiError}</span>
            </div>
          )}

          {/* Filter Track */}
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-4 gap-3 pt-1">
            <div>
              <label htmlFor="filter-country" className="block text-[11px] font-semibold text-[#63645F] mb-1.5">
                Country
              </label>
              <select
                id="filter-country"
                value={countryFilter}
                onChange={(e) => setCountryFilter(e.target.value)}
                className="w-full neu-inset-sm px-3.5 py-2.5 text-sm font-medium text-[#2B2D2A] bg-transparent focus:outline-2 focus:outline-[#4A7C59] min-h-[42px]"
              >
                <option value="all">All Countries ({countries.length})</option>
                {countries.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="filter-budget" className="block text-[11px] font-semibold text-[#63645F] mb-1.5">
                Annual Tuition Budget
              </label>
              <select
                id="filter-budget"
                value={budgetFilter}
                onChange={(e) => setBudgetFilter(e.target.value as BudgetFilter)}
                className="w-full neu-inset-sm px-3.5 py-2.5 text-sm font-medium text-[#2B2D2A] bg-transparent focus:outline-2 focus:outline-[#4A7C59] min-h-[42px]"
              >
                <option value="all">All Budgets</option>
                <option value="under-10k">Under $10,000 / yr</option>
                <option value="10k-40k">$10,000 – $40,000 / yr</option>
                <option value="40k-plus">$40,000+ / yr</option>
              </select>
            </div>

            <div>
              <label htmlFor="filter-scholarship" className="block text-[11px] font-semibold text-[#63645F] mb-1.5">
                Scholarship Availability
              </label>
              <select
                id="filter-scholarship"
                value={scholarshipFilter}
                onChange={(e) => setScholarshipFilter(e.target.value as 'all' | ScholarshipTier)}
                className="w-full neu-inset-sm px-3.5 py-2.5 text-sm font-medium text-[#2B2D2A] bg-transparent focus:outline-2 focus:outline-[#4A7C59] min-h-[42px]"
              >
                <option value="all">All Funding Levels</option>
                <option value="High">High Scholarship Access</option>
                <option value="Moderate">Moderate Funding</option>
                <option value="Limited">Limited Aid</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="button"
                onClick={resetFilters}
                className="w-full neu-btn px-4 py-2.5 text-sm font-semibold text-[#63645F] hover:text-[#2B2D2A] inline-flex items-center justify-center gap-2 min-h-[42px]"
              >
                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Filters</span>
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* AdSense 728x90 Leaderboard Banner — >= 24px (my-8 = 32px) from controls */}
      <AdSlot variant="leaderboard" />

      {/* Section Heading */}
      <div className="flex flex-wrap items-baseline justify-between gap-4 mb-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[#2B2D2A]">
            Global University Directory
          </h2>
          <p className="text-sm text-[#63645F] mt-0.5">
            Showing {displayedUniversities.length} of {totalMatching.toLocaleString()} matching institutions across {countries.length} countries ({totalDirectoryCount.toLocaleString()} indexed).
          </p>
        </div>
      </div>

      {/* Empty Search State -> Direct AI Deep-Dive Trigger */}
      {totalMatching === 0 && !isSearching ? (
        <div className="neu-raised p-8 sm:p-12 text-center space-y-4">
          <h3 className="text-lg font-bold text-[#2B2D2A]">
            No directory match for &ldquo;{searchQuery || 'your current filters'}&rdquo;
          </h3>
          <p className="text-sm text-[#63645F] max-w-lg mx-auto">
            {searchQuery.trim()
              ? `Generate a live, unfiltered Gemini AI Reality Report for "${searchQuery.trim()}" covering exact entry grades, housing conditions, part-time work rules, and post-study visas.`
              : 'Try broadening your country, budget, or scholarship filters to view matching institutions.'}
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {searchQuery.trim() && (
              <button
                type="button"
                disabled={isGenerating}
                onClick={() => handleGenerateRealityReport()}
                className="neu-btn-primary px-5 py-3 text-sm font-semibold inline-flex items-center gap-2 min-h-[44px]"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Generating Reality Report...</span>
                  </>
                ) : (
                  <span>Generate Full Reality Report for &ldquo;{searchQuery.trim()}&rdquo;</span>
                )}
              </button>
            )}
            <button
              type="button"
              onClick={resetFilters}
              className="neu-btn px-5 py-3 text-sm font-semibold min-h-[44px]"
            >
              Show All Universities
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7">
            {displayedUniversities.map((uni) => {
              const saved = isUniversitySaved(uni.id);
              const officialWebsiteUrl = resolveOfficialWebsiteUrl(uni);
              const officialScholarship = resolveOfficialScholarshipPageUrl(uni);
              return (
                <article
                  key={uni.id}
                  className="neu-raised p-5 flex flex-col justify-between gap-5"
                >
                  <div className="space-y-4">
                    <UniversityVisualHeader university={uni} className="h-44" />

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#63645F]">
                        <span>{uni.region}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate max-w-[160px]">{uni.worldRankRange}</span>
                        <span aria-hidden="true">·</span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[11px] ${
                            uni.scholarshipAvailability === 'High'
                              ? 'bg-[#D97757] text-[#2B2D2A] font-bold'
                              : 'bg-[#D97757]/20 text-[#2B2D2A] font-semibold'
                          }`}
                        >
                          {uni.scholarshipAvailability} Aid
                        </span>
                      </div>

                      <h3 className="text-lg font-bold text-[#2B2D2A] leading-snug">
                        {uni.name}
                      </h3>

                      <p className="text-xs leading-relaxed text-[#63645F] line-clamp-3">
                        {uni.overviewEditorial[0]}
                      </p>
                    </div>

                    {/* Clean tabular metrics row */}
                    <div className="neu-inset-sm px-3.5 py-2.5 grid grid-cols-2 gap-3 text-xs">
                      <div>
                        <span className="block text-[11px] text-[#63645F]">Tuition / yr</span>
                        <span className="font-mono-tabular font-bold text-[#2B2D2A]">
                          {uni.annualTuitionDisplay}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-[#63645F]">Monthly Living</span>
                        <span className="font-mono-tabular font-bold text-[#2B2D2A]">
                          ~${uni.monthlyLivingUsd.toLocaleString()}/mo
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-[#63645F] leading-relaxed">
                      <strong className="text-[#2B2D2A]">Post-Study Visa:</strong>{' '}
                      <span className="line-clamp-2">{uni.realConditions.postGradWorkVisa}</span>
                    </p>
                  </div>

                  <div className="space-y-2.5 pt-1">
                    <div className="grid grid-cols-2 gap-2">
                      <a
                        href={officialWebsiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="neu-inset-sm px-3 py-2 text-[11px] font-semibold text-[#4A7C59] hover:text-[#2B2D2A] inline-flex items-center justify-center gap-1.5 min-h-[34px] truncate"
                      >
                        <Globe className="w-3 h-3 shrink-0" aria-hidden="true" />
                        <span className="truncate">Official Site</span>
                        <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </a>
                      <a
                        href={officialScholarship.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="neu-inset-sm px-3 py-2 text-[11px] font-semibold text-[#B85738] hover:text-[#2B2D2A] inline-flex items-center justify-center gap-1.5 min-h-[34px] truncate"
                      >
                        <Award className="w-3 h-3 shrink-0 text-[#D97757]" aria-hidden="true" />
                        <span className="truncate">Scholarships</span>
                        <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                      </a>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onSelectUniversity(uni)}
                        className="flex-1 neu-btn-primary px-4 py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 min-h-[40px] whitespace-nowrap"
                      >
                        <span>Reality Report</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleSaveUniversity(uni)}
                        aria-label={saved ? `Remove ${uni.shortName} from My Assets` : `Save ${uni.shortName} to My Assets`}
                        className={`px-3.5 py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 min-h-[40px] whitespace-nowrap shrink-0 ${
                          saved ? 'neu-btn-active text-[#4A7C59]' : 'neu-btn text-[#2B2D2A]'
                        }`}
                      >
                        {saved ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Saved</span>
                          </>
                        ) : (
                          <>
                            <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Save</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {totalMatching > displayedUniversities.length && (
            <div className="mt-8 flex flex-col items-center gap-2">
              <button
                type="button"
                disabled={isLoadingMore}
                onClick={handleShowMore}
                className="neu-btn px-6 py-3 text-sm font-semibold text-[#4A7C59] min-h-[44px] inline-flex items-center gap-2 disabled:opacity-60"
              >
                {isLoadingMore ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Loading more universities...</span>
                  </>
                ) : (
                  <span>
                    Show More Universities ({(totalMatching - displayedUniversities.length).toLocaleString()} remaining)
                  </span>
                )}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
};
