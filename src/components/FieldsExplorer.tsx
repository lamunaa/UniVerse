import React, { useMemo, useState } from 'react';
import {
  Search,
  ArrowUpDown,
  ArrowRight,
  Bookmark,
  Check,
  Loader2,
  Shield,
  TrendingUp,
  AlertCircle,
  Sparkles,
} from 'lucide-react';
import { FIELD_CATEGORIES, type AcademicField } from '../types/universe';
import { GroundedSourcesList } from './GroundedSourcesList';
import { FieldDetailView } from './FieldDetailView';

interface FieldsExplorerProps {
  fields: AcademicField[];
  selectedField: AcademicField | null;
  onSelectField: (field: AcademicField | null) => void;
  onAddAiField: (field: AcademicField) => void;
  onAddAiFields: (fields: AcademicField[]) => void;
  onUpdateField: (updated: AcademicField) => void;
  isFieldSaved: (id: string) => boolean;
  onToggleSaveField: (field: AcademicField) => void;
}

export const FieldsExplorer: React.FC<FieldsExplorerProps> = ({
  fields,
  selectedField,
  onSelectField,
  onAddAiField,
  onAddAiFields,
  onUpdateField,
  isFieldSaved,
  onToggleSaveField,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOrder, setSortOrder] = useState<'highest' | 'lowest'>('highest');
  const [categoryFilter, setCategoryFilter] = useState<string>('All Fields');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [discoverError, setDiscoverError] = useState<string | null>(null);
  const [discoverNotice, setDiscoverNotice] = useState<string | null>(null);

  const extraCategories = useMemo(() => {
    const coreSet = new Set<string>(FIELD_CATEGORIES);
    return Array.from(new Set(fields.map((f) => f.category)))
      .filter((c) => !coreSet.has(c))
      .sort();
  }, [fields]);

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { 'All Fields': fields.length };
    for (const cat of FIELD_CATEGORIES) {
      if (cat !== 'All Fields') counts[cat] = 0;
    }
    for (const f of fields) {
      counts[f.category] = (counts[f.category] ?? 0) + 1;
    }
    return counts;
  }, [fields]);

  const sortedAndFiltered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = fields.filter((field) => {
      const matchesQuery =
        !q ||
        field.name.toLowerCase().includes(q) ||
        field.category.toLowerCase().includes(q) ||
        field.coreSkills.some((s) => s.toLowerCase().includes(q)) ||
        field.careerPaths.some((c) => c.toLowerCase().includes(q));
      const matchesCategory =
        categoryFilter === 'All Fields' || field.category === categoryFilter;
      return matchesQuery && matchesCategory;
    });

    return [...filtered].sort((a, b) =>
      sortOrder === 'highest' ? b.scopeScore - a.scopeScore : a.scopeScore - b.scopeScore
    );
  }, [fields, searchQuery, sortOrder, categoryFilter]);

  const handleAnalyzeNicheField = async (e: React.FormEvent) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (!query) {
      setApiError('Enter any degree or specialization (e.g., Computational Neuroscience, Marine Biology, Actuarial Science).');
      return;
    }

    setIsAnalyzing(true);
    setApiError(null);
    try {
      const res = await fetch('/api/field/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fieldQuery: query }),
      });
      const data = await res.json();
      if (!res.ok) {
        setApiError(data?.error || 'Could not evaluate this academic field right now.');
        return;
      }
      if (data?.field) {
        onAddAiField(data.field);
        setSearchQuery('');
        setCategoryFilter('All Fields');
      }
    } catch {
      setApiError('Network error while contacting Gemini career scope analyzer.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDiscoverMoreInCategory = async () => {
    setIsDiscovering(true);
    setDiscoverError(null);
    setDiscoverNotice(null);

    const requestCategory = FIELD_CATEGORIES.includes(categoryFilter as typeof FIELD_CATEGORIES[number])
      ? categoryFilter
      : 'All Fields';

    try {
      const res = await fetch('/api/field/discover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: requestCategory,
          existingFieldNames: fields.map((f) => f.name),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setDiscoverError(data?.error || 'Could not discover additional specialized fields right now.');
        return;
      }
      const discovered = Array.isArray(data?.fields) ? (data.fields as AcademicField[]) : [];
      if (discovered.length === 0) {
        setDiscoverError('No new specialized fields were returned. Please try again.');
        return;
      }
      onAddAiFields(discovered);
      setDiscoverNotice(
        `Added ${discovered.length} specialized sub-fields in ${requestCategory}, sorted by Scope Score.`
      );
    } catch {
      setDiscoverError('Network error while contacting Gemini field discovery service.');
    } finally {
      setIsDiscovering(false);
    }
  };

  if (selectedField) {
    return (
      <FieldDetailView
        field={selectedField}
        isSaved={isFieldSaved(selectedField.id)}
        onToggleSave={onToggleSaveField}
        onUpdateField={onUpdateField}
        onBack={() => onSelectField(null)}
      />
    );
  }

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 space-y-8">
      {/* Header, Category Filter Pills & Gemini Niche Degree Search */}
      <div className="neu-raised p-6 sm:p-10 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-3xl space-y-2.5">
            <p className="text-xs font-bold tracking-wide text-[#4A7C59]">
              2026–2035 Career Scope Index
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold text-[#2B2D2A] tracking-tight text-balance leading-[1.15]">
              Fields of Study Ranked by Future Scope
            </h1>
            <p className="text-sm sm:text-base text-[#63645F] leading-relaxed">
              Objective rankings from highest 10-year global demand to most saturated tracks—combining starting salary bands, labor market saturation, and AI-automation resistance. Click any field to explore universities offering it.
            </p>
          </div>

          {/* Scope Sorting Segmented Toggle */}
          <div className="neu-inset-sm p-1.5 flex items-center gap-1.5 self-start lg:self-end shrink-0">
            <button
              type="button"
              onClick={() => setSortOrder('highest')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap transition-all ${
                sortOrder === 'highest'
                  ? 'neu-raised-sm text-[#4A7C59]'
                  : 'text-[#63645F] hover:text-[#2B2D2A]'
              }`}
            >
              <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Highest Scope First</span>
            </button>
            <button
              type="button"
              onClick={() => setSortOrder('lowest')}
              className={`px-3.5 py-2 text-xs font-semibold rounded-xl inline-flex items-center gap-1.5 whitespace-nowrap transition-all ${
                sortOrder === 'lowest'
                  ? 'neu-raised-sm text-[#4A7C59]'
                  : 'text-[#63645F] hover:text-[#2B2D2A]'
              }`}
            >
              <ArrowUpDown className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Lowest Scope First</span>
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div
          role="tablist"
          aria-label="Filter academic fields by category"
          className="flex flex-wrap items-center gap-2.5"
        >
          {FIELD_CATEGORIES.map((category) => {
            const isActive = categoryFilter === category;
            const count = categoryCounts[category] ?? 0;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => {
                  setCategoryFilter(category);
                  setDiscoverNotice(null);
                  setDiscoverError(null);
                }}
                className={`px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all inline-flex items-center gap-2 min-h-[40px] whitespace-nowrap ${
                  isActive
                    ? 'bg-[#4A7C59] text-white shadow-[4px_4px_10px_#cfcbc0,-3px_-3px_8px_#ffffff]'
                    : 'neu-btn text-[#63645F] hover:text-[#2B2D2A]'
                }`}
              >
                <span>{category}</span>
                <span
                  className={`font-mono-tabular text-[11px] px-1.5 py-0.5 rounded-full ${
                    isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-[#dedbd2]/70 text-[#2B2D2A]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <form onSubmit={handleAnalyzeNicheField} className="space-y-3">
          <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center">
            <div className="relative flex-1 neu-inset flex items-center px-4 min-h-[50px]">
              <Search className="w-5 h-5 text-[#63645F] shrink-0 mr-3" aria-hidden="true" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (apiError) setApiError(null);
                }}
                placeholder="Filter fields or enter any niche degree worldwide (e.g., Computational Neuroscience, Petroleum Engineering)..."
                aria-label="Search or analyze any degree field"
                className="w-full bg-transparent text-sm sm:text-base text-[#2B2D2A] placeholder-[#63645F]/75 focus:outline-none py-3"
              />
            </div>

            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setDiscoverNotice(null);
                setDiscoverError(null);
              }}
              aria-label="Filter by discipline category"
              className="neu-inset-sm px-4 py-3 text-sm font-medium text-[#2B2D2A] bg-transparent min-h-[50px] focus:outline-2 focus:outline-[#4A7C59]"
            >
              {FIELD_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
              {extraCategories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>

            <button
              type="submit"
              disabled={isAnalyzing}
              className="neu-btn-primary px-5 py-3 text-sm font-semibold whitespace-nowrap shrink-0 min-h-[50px] inline-flex items-center justify-center gap-2 disabled:opacity-70"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Analyzing Scope...</span>
                </>
              ) : (
                <span>Analyze Degree with AI</span>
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
        </form>
      </div>

      {/* Ranked Editorial List */}
      <div className="space-y-6">
        {sortedAndFiltered.length === 0 ? (
          <div className="neu-raised p-8 sm:p-12 text-center space-y-4">
            <h2 className="text-lg font-bold text-[#2B2D2A]">
              No fields matched your current filter
            </h2>
            <p className="text-sm text-[#63645F] max-w-lg mx-auto">
              Clear your search text, click &ldquo;Analyze Degree with AI&rdquo; to evaluate a custom degree, or discover 8 more specialized sub-fields below.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCategoryFilter('All Fields');
              }}
              className="neu-btn px-4 py-2.5 text-xs font-semibold text-[#4A7C59]"
            >
              Show All {fields.length} Fields
            </button>
          </div>
        ) : (
          sortedAndFiltered.map((field, index) => {
            const saved = isFieldSaved(field.id);
            const isHighScope = field.scopeScore >= 82;
            const offeringsCount = field.universitiesOffering?.length ?? field.topUniversities.length;

            return (
              <article
                key={field.id}
                onClick={() => onSelectField(field)}
                className="neu-raised p-6 sm:p-8 space-y-5 cursor-pointer transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                  <div className="space-y-2 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#63645F]">
                      <span className="font-mono-tabular font-bold text-[#4A7C59]">
                        #{String(index + 1).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{field.category}</span>
                      {isHighScope && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-lg bg-[#D97757] text-[#2B2D2A] font-bold">
                            High Scope (2026–2035)
                          </span>
                        </>
                      )}
                      {!isHighScope && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#63645F]">{field.scopeTier}</span>
                        </>
                      )}
                      {field.isAiGenerated && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-semibold text-[#4A7C59]">AI-Evaluated Degree</span>
                        </>
                      )}
                    </div>

                    <h2 className="text-xl sm:text-2xl font-extrabold text-[#2B2D2A] tracking-tight">
                      {field.name}
                    </h2>

                    <p className="text-sm sm:text-[15px] leading-relaxed text-[#63645F]">
                      {field.editorialSummary}
                    </p>
                  </div>

                  {/* Scope Score & Save Action */}
                  <div className="flex sm:flex-row lg:flex-col items-start sm:items-center lg:items-end justify-between gap-4 shrink-0">
                    <div className="neu-inset-sm px-5 py-3.5 min-w-[170px]">
                      <div className="flex items-baseline justify-between gap-3">
                        <span className="text-[11px] font-semibold text-[#63645F]">Scope Score</span>
                        <span
                          className={`font-mono-tabular text-2xl font-extrabold ${
                            isHighScope ? 'text-[#B85738]' : 'text-[#4A7C59]'
                          }`}
                        >
                          {field.scopeScore}
                          <span className="text-xs font-medium text-[#63645F]">/100</span>
                        </span>
                      </div>
                      <div className="mt-2 h-2 w-full rounded-full neu-inset-sm overflow-hidden bg-[#e5e2d9]">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isHighScope ? 'bg-[#D97757]' : 'bg-[#4A7C59]'
                          }`}
                          style={{ width: `${field.scopeScore}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onToggleSaveField(field);
                        }}
                        className={`px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 min-h-[40px] whitespace-nowrap ${
                          saved ? 'neu-btn-active text-[#4A7C59]' : 'neu-btn text-[#2B2D2A]'
                        }`}
                      >
                        {saved ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Saved to My Assets</span>
                          </>
                        ) : (
                          <>
                            <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>+ Save Field</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* 4-Metric Quantitative Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 pt-2">
                  <div className="neu-inset-sm p-3.5">
                    <span className="block text-[11px] font-medium text-[#63645F]">
                      Starting Salary Range
                    </span>
                    <span className="block font-mono-tabular text-sm font-bold text-[#2B2D2A] mt-1">
                      {field.startingSalaryRange}
                    </span>
                  </div>

                  <div className="neu-inset-sm p-3.5">
                    <span className="block text-[11px] font-medium text-[#63645F]">
                      Job Market Saturation
                    </span>
                    <span
                      className={`block text-sm font-bold mt-1 ${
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

                  <div className="neu-inset-sm p-3.5">
                    <span className="text-[11px] font-medium text-[#63645F] flex items-center gap-1">
                      <Shield className="w-3 h-3 text-[#4A7C59]" aria-hidden="true" />
                      <span>AI-Automation Resistance</span>
                    </span>
                    <span className="block font-mono-tabular text-sm font-bold text-[#2B2D2A] mt-1">
                      {field.aiAutomationResistance} / 100
                    </span>
                  </div>

                  <div className="neu-inset-sm p-3.5">
                    <span className="block text-[11px] font-medium text-[#63645F]">
                      2035 Outlook
                    </span>
                    <span className="block text-xs font-medium text-[#2B2D2A] mt-1 line-clamp-2">
                      {field.growthProjection2035}
                    </span>
                  </div>
                </div>

                {/* Indexable Structured Details: Core Skills, Career Paths, Top Universities */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-3 border-t border-[#dedbd2]/70 text-xs">
                  <div>
                    <h3 className="font-bold text-[#2B2D2A] mb-1.5">Core Skills Required</h3>
                    <ul className="space-y-1 text-[#63645F]">
                      {field.coreSkills.map((skill, idx) => (
                        <li key={idx}>• {skill}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-bold text-[#2B2D2A] mb-1.5">Primary Career Paths</h3>
                    <ul className="space-y-1 text-[#63645F]">
                      {field.careerPaths.map((role, idx) => (
                        <li key={idx}>• {role}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h3 className="font-bold text-[#2B2D2A] mb-1.5">Top Global Universities</h3>
                    <ul className="space-y-1 text-[#63645F]">
                      {field.topUniversities.map((uniName, idx) => (
                        <li key={idx}>• {uniName}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#dedbd2]/50">
                  <span className="text-xs text-[#63645F]">
                    Includes {offeringsCount} Top Global, Scholarship / Tuition-Free &amp; Accessible university pathways
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectField(field);
                    }}
                    className="neu-btn px-4 py-2 text-xs font-semibold text-[#4A7C59] inline-flex items-center gap-1.5 min-h-[38px]"
                  >
                    <span>Universities Offering This Field</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                </div>

                {(field.groundingSources?.length ?? 0) > 0 && (
                  <div onClick={(e) => e.stopPropagation()}>
                    <GroundedSourcesList
                      sources={field.groundingSources}
                      verifiedAt={field.verifiedAt}
                    />
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>

      {/* Bottom Discovery Card: Discover More Fields in This Category */}
      <div className="neu-raised p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-bold tracking-wide text-[#4A7C59]">
            Endless Academic Discovery
          </p>
          <h2 className="text-lg sm:text-xl font-extrabold text-[#2B2D2A]">
            Uncover lesser-known &amp; specialized degrees in{' '}
            {categoryFilter === 'All Fields' ? 'every major category' : categoryFilter}
          </h2>
          <p className="text-xs sm:text-sm text-[#63645F]">
            Call Gemini AI with live Google Search Grounding to load 8 more specialized or niche sub-fields in{' '}
            {categoryFilter === 'All Fields' ? 'this directory' : categoryFilter}, automatically scored and sorted by future scope.
          </p>

          {discoverError && (
            <div
              role="alert"
              className="mt-2 neu-inset-sm px-4 py-2.5 flex items-start gap-2 text-xs sm:text-sm text-[#DC2626]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{discoverError}</span>
            </div>
          )}

          {discoverNotice && (
            <p className="mt-2 text-xs sm:text-sm font-semibold text-[#4A7C59]">
              {discoverNotice}
            </p>
          )}
        </div>

        <button
          type="button"
          disabled={isDiscovering}
          onClick={handleDiscoverMoreInCategory}
          className="neu-btn-primary px-6 py-3.5 text-sm font-semibold inline-flex items-center justify-center gap-2 min-h-[50px] whitespace-nowrap shrink-0 disabled:opacity-70"
        >
          {isDiscovering ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              <span>Discovering 8 Sub-Fields...</span>
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              <span>Discover More Fields in This Category</span>
            </>
          )}
        </button>
      </div>
    </section>
  );
};
