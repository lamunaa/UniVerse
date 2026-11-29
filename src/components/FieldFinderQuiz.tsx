import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Sparkles,
  Loader2,
  AlertCircle,
  RotateCcw,
  GraduationCap,
  Shield,
  FlaskConical,
  Wrench,
  HeartPulse,
  Briefcase,
  Palette,
  Wallet,
} from 'lucide-react';
import type {
  AcademicField,
  GroundingSource,
  QuizRecommendation,
} from '../types/universe';
import { GroundedSourcesList } from './GroundedSourcesList';

interface FieldFinderQuizProps {
  onViewField: (field: AcademicField) => void;
  isFieldSaved: (id: string) => boolean;
  onToggleSaveField: (field: AcademicField) => void;
}

const SUBJECT_OPTIONS = [
  'Mathematics & Statistics',
  'Computer Science & Coding',
  'Biology & Genetics',
  'Physics & Mechanics',
  'Chemistry & Materials',
  'Economics & Finance',
  'Psychology & Neuroscience',
  'Design, Art & Media',
  'Environmental & Earth Science',
  'History, Law & Writing',
];

const BUDGET_OPTIONS: Array<{
  value: 'Tuition-Free / Scholarship Only' | 'Moderate' | 'Any';
  label: string;
  description: string;
  badge: string;
}> = [
  {
    value: 'Tuition-Free / Scholarship Only',
    label: 'Tuition-Free / Scholarship Only',
    description:
      'Prioritize public zero/low-tuition hubs (Germany, Nordics, Switzerland) and full-ride international scholarships.',
    badge: 'Highest Financial ROI',
  },
  {
    value: 'Moderate',
    label: 'Moderate Budget',
    description:
      'Target ~$10,000–$30,000/yr tuition with automatic merit bursaries, state flagships, or paid co-op programs.',
    badge: 'Balanced Aid + Co-op',
  },
  {
    value: 'Any',
    label: 'Any Global Budget',
    description:
      'Include all top global research universities alongside high-value European, UK, Asian, and North American options.',
    badge: 'Full Global Scope',
  },
];

const CAREER_STYLE_OPTIONS: Array<{
  value: 'Research' | 'Tech/Building' | 'Healthcare' | 'Business' | 'Creative';
  label: string;
  description: string;
  icon: React.ReactNode;
}> = [
  {
    value: 'Research',
    label: 'Research & Discovery',
    description: 'Deep scientific investigation, lab R&D, genomics, physics, and frontier modeling.',
    icon: <FlaskConical className="w-5 h-5 text-[#4A7C59]" aria-hidden="true" />,
  },
  {
    value: 'Tech/Building',
    label: 'Tech & Building Systems',
    description: 'Engineering hardware, AI infrastructure, robotics, energy grids, and silicon.',
    icon: <Wrench className="w-5 h-5 text-[#4A7C59]" aria-hidden="true" />,
  },
  {
    value: 'Healthcare',
    label: 'Healthcare & Biotech',
    description: 'Clinical care, digital health informatics, neural devices, and targeted therapeutics.',
    icon: <HeartPulse className="w-5 h-5 text-[#4A7C59]" aria-hidden="true" />,
  },
  {
    value: 'Business',
    label: 'Business & Quantitative Strategy',
    description: 'Actuarial risk, quantitative finance, global supply chains, and venture strategy.',
    icon: <Briefcase className="w-5 h-5 text-[#4A7C59]" aria-hidden="true" />,
  },
  {
    value: 'Creative',
    label: 'Creative & Spatial Innovation',
    description: 'Interactive UX systems, spatial simulation, sustainable architecture, and media tech.',
    icon: <Palette className="w-5 h-5 text-[#4A7C59]" aria-hidden="true" />,
  },
];

export const FieldFinderQuiz: React.FC<FieldFinderQuizProps> = ({
  onViewField,
  isFieldSaved,
  onToggleSaveField,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedSubjects, setSelectedSubjects] = useState<string[]>([]);
  const [budgetPreference, setBudgetPreference] = useState<
    'Tuition-Free / Scholarship Only' | 'Moderate' | 'Any' | ''
  >('');
  const [careerStyle, setCareerStyle] = useState<
    'Research' | 'Tech/Building' | 'Healthcare' | 'Business' | 'Creative' | ''
  >('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [recommendations, setRecommendations] = useState<QuizRecommendation[] | null>(null);
  const [groundingSources, setGroundingSources] = useState<GroundingSource[]>([]);
  const [verifiedAt, setVerifiedAt] = useState<string | undefined>(undefined);

  const toggleSubject = (subject: string) => {
    setError(null);
    setSelectedSubjects((prev) =>
      prev.includes(subject) ? prev.filter((s) => s !== subject) : [...prev, subject]
    );
  };

  const handleNext = () => {
    setError(null);
    if (step === 1) {
      if (selectedSubjects.length === 0) {
        setError('Select at least 1 favorite school subject to continue.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      if (!budgetPreference) {
        setError('Choose a budget preference to continue.');
        return;
      }
      setStep(3);
    }
  };

  const handleSubmitQuiz = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSubjects.length === 0 || !budgetPreference || !careerStyle) {
      setError('Please complete all 3 quiz steps before submitting.');
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/field/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          subjects: selectedSubjects,
          budgetPreference,
          careerStyle,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Could not generate field recommendations right now.');
        return;
      }

      const recs = Array.isArray(data?.recommendations)
        ? (data.recommendations as QuizRecommendation[])
        : [];
      if (recs.length === 0) {
        setError('No field recommendations were returned. Please try again.');
        return;
      }

      setRecommendations(recs);
      setGroundingSources(Array.isArray(data?.groundingSources) ? data.groundingSources : []);
      setVerifiedAt(data?.verifiedAt);
    } catch {
      setError('Network error while contacting Gemini Field Finder.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRetake = () => {
    setRecommendations(null);
    setError(null);
    setStep(1);
  };

  const progressPct = Math.round((step / 3) * 100);

  if (recommendations) {
    return (
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 space-y-8">
        {/* Results Header */}
        <div className="neu-raised p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2.5 max-w-3xl">
            <p className="text-xs font-bold tracking-wide text-[#4A7C59]">
              Personalized Field Finder Results
            </p>
            <h1 className="text-2xl sm:text-4xl font-extrabold text-[#2B2D2A] tracking-tight">
              5 High-Scope Degrees &amp; Universities Matched to You
            </h1>
            <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[#63645F]">
              <span className="neu-inset-sm px-3 py-1.5 font-semibold text-[#2B2D2A]">
                Subjects: {selectedSubjects.join(', ')}
              </span>
              <span className="neu-inset-sm px-3 py-1.5 font-semibold text-[#B85738]">
                Budget: {budgetPreference}
              </span>
              <span className="neu-inset-sm px-3 py-1.5 font-semibold text-[#4A7C59]">
                Style: {careerStyle}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRetake}
            className="neu-btn px-5 py-3 text-xs sm:text-sm font-semibold text-[#2B2D2A] inline-flex items-center justify-center gap-2 min-h-[44px] self-start lg:self-center shrink-0"
          >
            <RotateCcw className="w-4 h-4 text-[#4A7C59]" aria-hidden="true" />
            <span>Retake Quiz</span>
          </button>
        </div>

        {/* 5 Recommended Fields */}
        <div className="space-y-6">
          {recommendations.map((rec, idx) => {
            const { field, fitReason, budgetMatchNote } = rec;
            const saved = isFieldSaved(field.id);
            const isHighScope = field.scopeScore >= 82;
            const matchedUnis = field.universitiesOffering ?? [];

            return (
              <article key={field.id} className="neu-raised p-6 sm:p-8 space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-5">
                  <div className="space-y-2.5 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#63645F]">
                      <span className="font-mono-tabular font-bold text-[#4A7C59]">
                        Match #{idx + 1}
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
                    </div>

                    <h2 className="text-xl sm:text-2xl font-extrabold text-[#2B2D2A] tracking-tight">
                      {field.name}
                    </h2>

                    <p className="text-sm sm:text-[15px] leading-relaxed text-[#63645F]">
                      {field.editorialSummary}
                    </p>
                  </div>

                  {/* Scope Score + One-Click Actions */}
                  <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
                    <div className="neu-inset-sm px-5 py-3.5 min-w-[180px]">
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
                          className={`h-full rounded-full ${
                            isHighScope ? 'bg-[#D97757]' : 'bg-[#4A7C59]'
                          }`}
                          style={{ width: `${field.scopeScore}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        onClick={() => onViewField(field)}
                        className="neu-btn-primary px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 min-h-[42px] whitespace-nowrap"
                      >
                        <span>View Field Details</span>
                        <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleSaveField(field)}
                        className={`px-4 py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 min-h-[42px] whitespace-nowrap ${
                          saved ? 'neu-btn-active text-[#4A7C59]' : 'neu-btn text-[#2B2D2A]'
                        }`}
                      >
                        {saved ? (
                          <>
                            <Check className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Saved in My Assets</span>
                          </>
                        ) : (
                          <>
                            <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>+ Save to My Assets</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Fit & Budget Reasoning */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="neu-inset-sm p-4 space-y-1">
                    <h3 className="text-xs font-bold text-[#4A7C59]">Why This Fits Your Profile</h3>
                    <p className="text-xs sm:text-sm text-[#2B2D2A] leading-relaxed">{fitReason}</p>
                  </div>
                  <div className="neu-inset-sm p-4 space-y-1">
                    <h3 className="text-xs font-bold text-[#B85738] flex items-center gap-1.5">
                      <Wallet className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Budget Alignment ({budgetPreference})</span>
                    </h3>
                    <p className="text-xs sm:text-sm text-[#2B2D2A] leading-relaxed">
                      {budgetMatchNote}
                    </p>
                  </div>
                </div>

                {/* Key Metrics Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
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
                      Market Saturation
                    </span>
                    <span
                      className={`block text-sm font-bold mt-1 ${
                        field.saturationLevel === 'Low' ? 'text-[#4A7C59]' : 'text-[#2B2D2A]'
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
                </div>

                {/* Matching Universities */}
                {matchedUnis.length > 0 && (
                  <div className="space-y-3 pt-2 border-t border-[#dedbd2]/70">
                    <h3 className="text-sm font-bold text-[#2B2D2A] flex items-center gap-2">
                      <GraduationCap className="w-4 h-4 text-[#4A7C59]" aria-hidden="true" />
                      <span>Matching Universities for {field.name}</span>
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                      {matchedUnis.map((uni, uIdx) => (
                        <div key={`${uni.name}-${uIdx}`} className="neu-inset-sm p-4 space-y-1.5">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-sm font-bold text-[#2B2D2A]">{uni.name}</p>
                              <p className="text-[11px] text-[#63645F]">{uni.country}</p>
                            </div>
                            <span
                              className={`px-2 py-0.5 rounded-lg text-[10px] font-bold shrink-0 ${
                                uni.tier === 'Scholarship / Tuition-Free'
                                  ? 'bg-[#D97757] text-[#2B2D2A]'
                                  : uni.tier === 'Top Global'
                                  ? 'bg-[#4A7C59] text-white'
                                  : 'neu-raised-sm text-[#4A7C59]'
                              }`}
                            >
                              {uni.tier}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-[#4A7C59]">{uni.programTitle}</p>
                          <p className="text-[11px] text-[#63645F] leading-relaxed">
                            {uni.tuitionOrAidNote}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>

        {groundingSources.length > 0 && (
          <div className="neu-raised p-6">
            <GroundedSourcesList sources={groundingSources} verifiedAt={verifiedAt} />
          </div>
        )}
      </section>
    );
  }

  return (
    <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-12 space-y-6">
      {/* Quiz Intro & Step Progress Card */}
      <div className="neu-raised p-6 sm:p-10 space-y-6">
        <div className="space-y-2.5">
          <p className="text-xs font-bold tracking-wide text-[#4A7C59]">
            3-Step Academic Discovery Quiz
          </p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#2B2D2A] tracking-tight leading-[1.15]">
            Discover High-Scope Fields You Didn&apos;t Know Existed
          </h1>
          <p className="text-sm sm:text-base text-[#63645F] leading-relaxed">
            Tell us what subjects you enjoy, your tuition budget, and how you want to work. Gemini AI will match you with 5 high-scope degrees (especially overlooked niche majors) and verified universities.
          </p>
        </div>

        {/* Soft UI Progress Bar & Step Indicators */}
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="text-[#4A7C59]">Step {step} of 3</span>
            <span className="text-[#63645F]">
              {step === 1
                ? 'Favorite School Subjects'
                : step === 2
                ? 'Budget Preference'
                : 'Preferred Career Style'}
            </span>
          </div>

          <div className="h-3 w-full rounded-full neu-inset-sm p-0.5 overflow-hidden bg-[#e5e2d9]">
            <div
              className="h-full rounded-full bg-[#4A7C59] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="grid grid-cols-3 gap-2.5 pt-1">
            {[
              { num: 1 as const, title: '1. Subjects' },
              { num: 2 as const, title: '2. Budget' },
              { num: 3 as const, title: '3. Career Style' },
            ].map((item) => {
              const isCurrent = step === item.num;
              const isPast = step > item.num;
              return (
                <button
                  key={item.num}
                  type="button"
                  disabled={!isPast && !isCurrent}
                  onClick={() => {
                    if (isPast) setStep(item.num);
                  }}
                  className={`py-2 px-3 rounded-xl text-xs font-semibold transition-all text-center ${
                    isCurrent
                      ? 'neu-btn-active text-[#4A7C59]'
                      : isPast
                      ? 'neu-btn text-[#2B2D2A]'
                      : 'neu-inset-sm text-[#63645F]/70 cursor-default'
                  }`}
                >
                  {item.title}
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSubmitQuiz} className="space-y-6 pt-2">
          {/* Step 1: Favorite School Subjects */}
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#2B2D2A]">
                  Which school subjects do you enjoy most?
                </h2>
                <p className="text-xs sm:text-sm text-[#63645F] mt-1">
                  Select one or more subjects that genuinely spark your curiosity.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {SUBJECT_OPTIONS.map((subject) => {
                  const selected = selectedSubjects.includes(subject);
                  return (
                    <button
                      key={subject}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleSubject(subject)}
                      className={`p-4 rounded-2xl text-left flex items-center justify-between gap-3 transition-all min-h-[54px] ${
                        selected
                          ? 'neu-inset-sm border-2 border-[#4A7C59]/60 text-[#2B2D2A]'
                          : 'neu-raised-sm text-[#2B2D2A] hover:-translate-y-0.5'
                      }`}
                    >
                      <span className="text-sm font-semibold">{subject}</span>
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
                          selected
                            ? 'bg-[#4A7C59] text-white'
                            : 'neu-inset-sm text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 2: Budget Preference */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#2B2D2A]">
                  What is your annual tuition budget preference?
                </h2>
                <p className="text-xs sm:text-sm text-[#63645F] mt-1">
                  We will match universities whose real international tuition and scholarship tiers fit your budget.
                </p>
              </div>

              <div className="space-y-3.5">
                {BUDGET_OPTIONS.map((option) => {
                  const selected = budgetPreference === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setBudgetPreference(option.value);
                        setError(null);
                      }}
                      className={`w-full p-5 rounded-2xl text-left flex items-start justify-between gap-4 transition-all ${
                        selected
                          ? 'neu-inset-sm border-2 border-[#4A7C59]/60'
                          : 'neu-raised-sm hover:-translate-y-0.5'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-base font-bold text-[#2B2D2A]">
                            {option.label}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-lg text-[11px] font-bold ${
                              option.value === 'Tuition-Free / Scholarship Only'
                                ? 'bg-[#D97757] text-[#2B2D2A]'
                                : 'bg-[#4A7C59]/15 text-[#4A7C59]'
                            }`}
                          >
                            {option.badge}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#63645F] leading-relaxed">
                          {option.description}
                        </p>
                      </div>

                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-1 ${
                          selected
                            ? 'bg-[#4A7C59] text-white'
                            : 'neu-inset-sm text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Step 3: Preferred Career Style */}
          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg sm:text-xl font-bold text-[#2B2D2A]">
                  What career style fits how you like to work?
                </h2>
                <p className="text-xs sm:text-sm text-[#63645F] mt-1">
                  Choose the work environment where you see yourself thriving over the next decade.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {CAREER_STYLE_OPTIONS.map((option) => {
                  const selected = careerStyle === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => {
                        setCareerStyle(option.value);
                        setError(null);
                      }}
                      className={`p-5 rounded-2xl text-left flex items-start justify-between gap-3 transition-all ${
                        selected
                          ? 'neu-inset-sm border-2 border-[#4A7C59]/60'
                          : 'neu-raised-sm hover:-translate-y-0.5'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2">
                          {option.icon}
                          <span className="text-sm sm:text-base font-bold text-[#2B2D2A]">
                            {option.label}
                          </span>
                        </div>
                        <p className="text-xs text-[#63645F] leading-relaxed">
                          {option.description}
                        </p>
                      </div>

                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          selected
                            ? 'bg-[#4A7C59] text-white'
                            : 'neu-inset-sm text-transparent'
                        }`}
                      >
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="neu-inset-sm px-4 py-3 flex items-start gap-2.5 text-sm text-[#DC2626]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          {/* Step Navigation Controls */}
          <div className="flex items-center justify-between gap-4 pt-4 border-t border-[#dedbd2]/70">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep((prev) => (prev === 3 ? 2 : 1));
                }}
                className="neu-btn px-5 py-3 text-xs sm:text-sm font-semibold text-[#2B2D2A] inline-flex items-center gap-2 min-h-[46px]"
              >
                <ArrowLeft className="w-4 h-4 text-[#4A7C59]" aria-hidden="true" />
                <span>Previous Step</span>
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button
                type="button"
                onClick={handleNext}
                className="neu-btn-primary px-6 py-3 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 min-h-[46px]"
              >
                <span>Continue to Step {step + 1}</span>
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : (
              <button
                type="submit"
                disabled={isSubmitting}
                className="neu-btn-primary px-6 py-3.5 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 min-h-[48px] disabled:opacity-70"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Matching 5 High-Scope Fields...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" aria-hidden="true" />
                    <span>Find My 5 Best-Fit Fields</span>
                  </>
                )}
              </button>
            )}
          </div>
        </form>
      </div>
    </section>
  );
};
