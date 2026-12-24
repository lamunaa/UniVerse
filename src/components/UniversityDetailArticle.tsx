import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  GraduationCap,
  MessageSquare,
  Building2,
  MapPin,
  RefreshCw,
  Loader2,
  AlertCircle,
  ExternalLink,
  Clock,
  CheckCircle2,
  Globe,
  Award,
  Share2,
  Copy,
  Camera,
} from 'lucide-react';
import type { UniversityProfile } from '../types/universe';
import { resolveCampusImageUrl } from '../utils/campusImage';
import {
  extractDeadlinesForUniversity,
  formatDeadlineCountdown,
  formatFriendlyDate,
  getDaysRemaining,
  inferUpcomingDeadlineIso,
} from '../utils/deadlines';
import {
  resolveNationalScholarshipPortal,
  resolveOfficialScholarshipPageUrl,
  resolveOfficialWebsiteUrl,
  resolveSingleScholarshipUrl,
} from '../utils/officialLinks';
import {
  isJsonResponse,
  isServerPhotoApiAvailable,
  markServerPhotoApiUnavailable,
} from '../utils/clientWorldDirectory';
import { AdSlot } from './AdSlot';
import { GroundedSourcesList } from './GroundedSourcesList';

interface UniversityDetailArticleProps {
  university: UniversityProfile;
  isSaved: boolean;
  onToggleSave: (university: UniversityProfile) => void;
  onUpdateUniversity: (university: UniversityProfile) => void;
  onBack: () => void;
  onAskCoach: (university: UniversityProfile) => void;
}

const CLIENT_PHOTO_CACHE = new Map<string, string | null>();

export const UniversityVisualHeader: React.FC<{
  university: UniversityProfile;
  className?: string;
}> = ({ university, className = 'h-52' }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [realPhotoUrl, setRealPhotoUrl] = useState<string | null>(
    () => CLIENT_PHOTO_CACHE.get(university.id) ?? null
  );
  const [realPhotoFailed, setRealPhotoFailed] = useState(false);
  const [fallbackImgFailed, setFallbackImgFailed] = useState(false);

  const fallbackImageUrl = resolveCampusImageUrl(university);

  useEffect(() => {
    setRealPhotoFailed(false);
    setFallbackImgFailed(false);
    setRealPhotoUrl(CLIENT_PHOTO_CACHE.get(university.id) ?? null);
  }, [university.id]);

  useEffect(() => {
    if (CLIENT_PHOTO_CACHE.has(university.id)) {
      setRealPhotoUrl(CLIENT_PHOTO_CACHE.get(university.id) ?? null);
      return;
    }

    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '220px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [university.id]);

  useEffect(() => {
    if (!isVisible) return;
    if (CLIENT_PHOTO_CACHE.has(university.id)) return;
    if (!isServerPhotoApiAvailable()) return;

    const controller = new AbortController();
    const params = new URLSearchParams({
      id: university.id,
      name: university.name,
      country: university.country,
    });
    if (university.websiteUrl) {
      params.set('websiteUrl', university.websiteUrl);
    }

    fetch(`/api/university/photo?${params.toString()}`, { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok || !isJsonResponse(res)) {
          markServerPhotoApiUnavailable();
          return null;
        }
        return res.json();
      })
      .then((data) => {
        if (controller.signal.aborted || !data) return;
        const resolved = typeof data.imageUrl === 'string' && data.imageUrl.trim() ? data.imageUrl : null;
        CLIENT_PHOTO_CACHE.set(university.id, resolved);
        if (resolved) {
          setRealPhotoUrl(resolved);
        }
      })
      .catch(() => {
        // Keep regional fallback image cleanly on abort/network issue
      });

    return () => controller.abort();
  }, [isVisible, university.id, university.name, university.country, university.websiteUrl]);

  const activeImageUrl =
    realPhotoUrl && !realPhotoFailed ? realPhotoUrl : !fallbackImgFailed ? fallbackImageUrl : '';

  if (activeImageUrl) {
    return (
      <div
        ref={containerRef}
        className={`relative overflow-hidden rounded-[16px] bg-[#e5e2d9] ${className}`}
      >
        <img
          key={activeImageUrl}
          src={activeImageUrl}
          alt={`${university.name} campus architecture`}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => {
            if (realPhotoUrl && !realPhotoFailed && activeImageUrl === realPhotoUrl) {
              setRealPhotoFailed(true);
            } else {
              setFallbackImgFailed(true);
            }
          }}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#2B2D2A]/75 via-[#2B2D2A]/20 to-transparent" />
        <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between gap-2 text-white">
          <div className="min-w-0">
            <p className="text-xs font-medium text-white/85 flex items-center gap-1.5 truncate">
              <MapPin className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>
                {university.city && university.city !== university.country
                  ? `${university.city}, ${university.country}`
                  : university.country}
              </span>
            </p>
          </div>
          <span className="font-mono-tabular text-xs font-semibold bg-black/45 backdrop-blur-sm px-2.5 py-1 rounded-lg whitespace-nowrap shrink-0 max-w-[140px] truncate">
            {university.id.startsWith('world-')
              ? university.shortName
              : `Est. ${university.establishedYear}`}
          </span>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden rounded-[16px] neu-inset flex flex-col items-center justify-center p-6 text-center ${className}`}
    >
      <div className="w-12 h-12 rounded-2xl neu-raised-sm flex items-center justify-center text-[#4A7C59] mb-3">
        <Building2 className="w-6 h-6" aria-hidden="true" />
      </div>
      <span className="text-lg font-extrabold tracking-tight text-[#2B2D2A]">
        {university.shortName}
      </span>
      <p className="text-xs text-[#63645F] mt-1">
        {university.city}, {university.country} · Est. {university.establishedYear}
      </p>
    </div>
  );
};

const STALE_MS = 24 * 60 * 60 * 1000;

export const UniversityDetailArticle: React.FC<UniversityDetailArticleProps> = ({
  university,
  isSaved,
  onToggleSave,
  onUpdateUniversity,
  onBack,
  onAskCoach,
}) => {
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const autoVerifiedIdsRef = useRef<Set<string>>(new Set());

  const isRecentlyVerified = useMemo(() => {
    if (!university.verifiedAt) return false;
    const verifiedMs = Date.parse(university.verifiedAt);
    if (!Number.isFinite(verifiedMs)) return false;
    return Date.now() - verifiedMs < STALE_MS;
  }, [university.verifiedAt]);

  const runLiveVerification = async (isAuto: boolean) => {
    if (isVerifying) return;
    setIsVerifying(true);
    if (!isAuto) setVerifyError(null);

    try {
      const res = await fetch('/api/university/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          universityName: university.name,
          preserveId: university.id,
          imageUrl: university.imageUrl,
          websiteUrl: university.websiteUrl,
          scholarshipPageUrl: university.scholarshipPageUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setVerifyError(data?.error || 'Could not verify latest live university data.');
        return;
      }
      if (data?.university) {
        setVerifyError(null);
        onUpdateUniversity(data.university);
      }
    } catch {
      setVerifyError('Network error while contacting Google Search grounding service.');
    } finally {
      setIsVerifying(false);
    }
  };

  // Automatically sync live real-time Google Search info & scholarship deadlines when viewing unverified/stale report
  useEffect(() => {
    if (isRecentlyVerified) return;
    if (autoVerifiedIdsRef.current.has(university.id)) return;
    autoVerifiedIdsRef.current.add(university.id);
    void runLiveVerification(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [university.id, isRecentlyVerified]);

  const upcomingDeadlines = useMemo(
    () => extractDeadlinesForUniversity(university),
    [university]
  );

  const officialWebsiteUrl = useMemo(
    () => resolveOfficialWebsiteUrl(university),
    [university]
  );
  const officialScholarship = useMemo(
    () => resolveOfficialScholarshipPageUrl(university),
    [university]
  );
  const nationalPortal = useMemo(
    () => resolveNationalScholarshipPortal(university.country),
    [university.country]
  );

  const shareUrl = useMemo(() => {
    if (typeof window !== 'undefined' && window.location) {
      const url = new URL(window.location.href);
      url.searchParams.set('uni', university.id);
      url.searchParams.set('name', university.name);
      return url.toString();
    }
    return officialWebsiteUrl;
  }, [university.id, university.name, officialWebsiteUrl]);

  const shareLinks = useMemo(() => {
    const summaryText = `Explore ${university.name} (${university.country}) — Tuition: ${university.annualTuitionDisplay} | Scholarship Access: ${university.scholarshipAvailability}. Official info & deadlines:`;
    const twitterHref = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      summaryText
    )}&url=${encodeURIComponent(shareUrl)}`;
    const linkedInHref = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
      shareUrl
    )}`;
    const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
      `${summaryText} ${shareUrl}`
    )}`;
    return { twitterHref, linkedInHref, whatsappHref };
  }, [university.name, university.country, university.annualTuitionDisplay, university.scholarshipAvailability, shareUrl]);

  const handleCopyShareLink = async () => {
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
        setCopiedShareLink(true);
        setTimeout(() => setCopiedShareLink(false), 2500);
      }
    } catch {
      // Clipboard unavailable in restricted context
    }
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 pb-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="neu-btn px-4 py-2.5 text-sm font-semibold inline-flex items-center gap-2 min-h-[40px]"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to University Explorer</span>
        </button>

        <div className="flex items-center gap-2 text-xs">
          {isVerifying ? (
            <span className="neu-inset-sm px-3.5 py-2 inline-flex items-center gap-2 text-[#4A7C59] font-semibold">
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
              <span>Syncing real-time fees &amp; deadlines via Google Search...</span>
            </span>
          ) : isRecentlyVerified && university.verifiedAt ? (
            <span className="neu-inset-sm px-3.5 py-2 inline-flex items-center gap-1.5 text-[#4A7C59] font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>
                Real-Time Verified · {new Date(university.verifiedAt).toLocaleDateString()}
              </span>
            </span>
          ) : null}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Editorial Article (Indexable Semantic HTML) */}
        <article className="lg:col-span-8 neu-raised p-6 sm:p-8 lg:p-10 space-y-8">
          <header className="space-y-5">
            <UniversityVisualHeader university={university} className="h-60 sm:h-72" />

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#63645F]">
                <span>{university.region}</span>
                <span aria-hidden="true">·</span>
                <span>{university.worldRankRange}</span>
                <span aria-hidden="true">·</span>
                <span>Acceptance {university.acceptanceRate}</span>
                {(university.groundingSources?.length ?? 0) > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#4A7C59] font-semibold">
                      Verified via Google Search
                    </span>
                  </>
                )}
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-[#2B2D2A] tracking-tight text-balance">
                {university.name}
              </h1>

              {/* Quick Official Page & Scholarship Page Links */}
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                <a
                  href={officialWebsiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="neu-btn px-3.5 py-2 text-xs font-semibold text-[#4A7C59] inline-flex items-center gap-1.5 min-h-[36px]"
                >
                  <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Official University Page</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>

                <a
                  href={officialScholarship.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="neu-btn px-3.5 py-2 text-xs font-semibold text-[#B85738] inline-flex items-center gap-1.5 min-h-[36px]"
                >
                  <Award className="w-3.5 h-3.5 text-[#D97757]" aria-hidden="true" />
                  <span>{officialScholarship.label}</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>

                {nationalPortal && (
                  <a
                    href={nationalPortal.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="neu-inset-sm px-3 py-1.5 text-xs font-medium text-[#63645F] hover:text-[#2B2D2A] inline-flex items-center gap-1.5 min-h-[36px]"
                  >
                    <span>{nationalPortal.name}</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}

                <a
                  href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(
                    `${university.name} campus`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="neu-inset-sm px-3 py-1.5 text-xs font-medium text-[#63645F] hover:text-[#2B2D2A] inline-flex items-center gap-1.5 min-h-[36px]"
                >
                  <Camera className="w-3.5 h-3.5 text-[#4A7C59]" aria-hidden="true" />
                  <span>Google Campus Photos</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>
            </div>

            {/* Key Quantitative Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
              <div className="neu-inset-sm p-3.5">
                <span className="block text-[11px] font-medium text-[#63645F]">Annual Tuition</span>
                <span className="block font-mono-tabular text-sm font-bold text-[#2B2D2A] mt-1">
                  {university.annualTuitionDisplay}
                </span>
              </div>
              <div className="neu-inset-sm p-3.5">
                <span className="block text-[11px] font-medium text-[#63645F]">Monthly Living</span>
                <span className="block font-mono-tabular text-sm font-bold text-[#2B2D2A] mt-1">
                  ~${university.monthlyLivingUsd.toLocaleString()} / mo
                </span>
              </div>
              <div className="neu-inset-sm p-3.5">
                <span className="block text-[11px] font-medium text-[#63645F]">Student Body</span>
                <span className="block font-mono-tabular text-sm font-bold text-[#2B2D2A] mt-1">
                  {university.studentBodySize}
                </span>
              </div>
              <div className="neu-inset-sm p-3.5">
                <span className="block text-[11px] font-medium text-[#63645F]">Scholarship Access</span>
                <span
                  className={`inline-block px-2.5 py-0.5 rounded-lg text-xs font-bold mt-1.5 ${
                    university.scholarshipAvailability === 'High'
                      ? 'bg-[#D97757] text-[#2B2D2A]'
                      : 'bg-[#D97757]/20 text-[#2B2D2A]'
                  }`}
                >
                  {university.scholarshipAvailability}
                </span>
              </div>
            </div>
          </header>

          {/* Editorial Overview */}
          <section className="space-y-3 pt-2 border-t border-[#dedbd2]/70">
            <h2 className="text-xl font-bold text-[#2B2D2A]">Institutional Overview</h2>
            {university.overviewEditorial.map((para, idx) => (
              <p key={idx} className="text-[15px] leading-[1.7] text-[#2B2D2A]/90">
                {para}
              </p>
            ))}
          </section>

          {/* How to Get In */}
          <section className="space-y-4 pt-4 border-t border-[#dedbd2]/70">
            <h2 className="text-xl font-bold text-[#2B2D2A]">How to Get In: Admissions Playbook</h2>
            <div className="space-y-3">
              <div>
                <h3 className="text-sm font-bold text-[#2B2D2A]">GPA &amp; Academic Benchmark</h3>
                <p className="text-sm leading-relaxed text-[#63645F] mt-1">
                  {university.howToGetIn.gpaExpectation}
                </p>
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#2B2D2A]">Required Tests &amp; Prerequisites</h3>
                <ul className="mt-1.5 space-y-1.5 list-disc pl-5 text-sm text-[#63645F]">
                  {university.howToGetIn.requiredTests.map((test, idx) => (
                    <li key={idx}>{test}</li>
                  ))}
                </ul>
              </div>
              <div>
                <h3 className="text-sm font-bold text-[#2B2D2A]">Step-by-Step Application Timeline</h3>
                <ul className="mt-1.5 space-y-1.5 list-disc pl-5 text-sm text-[#63645F]">
                  {university.howToGetIn.applicationTimeline.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ul>
              </div>
              <div className="neu-inset p-4">
                <h3 className="text-xs font-bold text-[#4A7C59]">Strategic Admissions Edge</h3>
                <p className="text-sm leading-relaxed text-[#2B2D2A] mt-1">
                  {university.howToGetIn.admissionsStrategy}
                </p>
              </div>
            </div>
          </section>

          {/* The "Real Conditions" (Unfiltered Truth) */}
          <section className="space-y-4 pt-4 border-t border-[#dedbd2]/70">
            <div>
              <h2 className="text-xl font-bold text-[#2B2D2A]">
                The &ldquo;Real Conditions&rdquo; (Unfiltered Truth)
              </h2>
              <p className="text-xs text-[#63645F] mt-1">
                What brochures leave out about daily pressure, housing, work rules, and post-study visas.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4">
              <div className="neu-inset-sm p-4 space-y-1">
                <h3 className="text-sm font-bold text-[#2B2D2A]">Campus Culture</h3>
                <p className="text-sm leading-relaxed text-[#63645F]">
                  {university.realConditions.campusCulture}
                </p>
              </div>
              <div className="neu-inset-sm p-4 space-y-1">
                <h3 className="text-sm font-bold text-[#2B2D2A]">Academic Pressure &amp; Grading</h3>
                <p className="text-sm leading-relaxed text-[#63645F]">
                  {university.realConditions.academicPressure}
                </p>
              </div>
              <div className="neu-inset-sm p-4 space-y-1">
                <h3 className="text-sm font-bold text-[#2B2D2A]">Housing Reality</h3>
                <p className="text-sm leading-relaxed text-[#63645F]">
                  {university.realConditions.housingReality}
                </p>
              </div>
              <div className="neu-inset-sm p-4 space-y-1">
                <h3 className="text-sm font-bold text-[#2B2D2A]">
                  Part-Time Work Opportunities (International)
                </h3>
                <p className="text-sm leading-relaxed text-[#63645F]">
                  {university.realConditions.partTimeWorkOpportunities}
                </p>
              </div>
              <div className="neu-inset-sm p-4 space-y-1">
                <h3 className="text-sm font-bold text-[#2B2D2A]">Post-Graduation Work Visa Rules</h3>
                <p className="text-sm leading-relaxed text-[#63645F]">
                  {university.realConditions.postGradWorkVisa}
                </p>
              </div>
            </div>
          </section>

          {/* True Cost Breakdown */}
          <section className="space-y-4 pt-4 border-t border-[#dedbd2]/70">
            <h2 className="text-xl font-bold text-[#2B2D2A]">True Cost Breakdown</h2>
            <div className="neu-inset p-5">
              <dl className="divide-y divide-[#dedbd2]/70 text-sm">
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-[#63645F]">Annual Tuition</dt>
                  <dd className="font-mono-tabular font-semibold text-[#2B2D2A]">
                    {university.costBreakdown.tuitionPerYear}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-[#63645F]">Monthly Rent (Student Reality)</dt>
                  <dd className="font-mono-tabular font-semibold text-[#2B2D2A]">
                    {university.costBreakdown.rentPerMonth}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-[#63645F]">Monthly Food &amp; Groceries</dt>
                  <dd className="font-mono-tabular font-semibold text-[#2B2D2A]">
                    {university.costBreakdown.foodPerMonth}
                  </dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-4">
                  <dt className="text-[#63645F]">Transport, Insurance &amp; Misc</dt>
                  <dd className="font-mono-tabular font-semibold text-[#2B2D2A]">
                    {university.costBreakdown.transportAndMiscPerMonth}
                  </dd>
                </div>
                <div className="pt-3 flex items-center justify-between gap-4">
                  <dt className="font-bold text-[#2B2D2A]">Estimated Total Annual Cost</dt>
                  <dd className="font-mono-tabular text-base font-extrabold text-[#4A7C59]">
                    {university.costBreakdown.totalAnnualEstimate}
                  </dd>
                </div>
              </dl>
            </div>
          </section>

          {/* Scholarships & Real-Time Deadlines */}
          <section className="space-y-4 pt-4 border-t border-[#dedbd2]/70">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-xl font-bold text-[#2B2D2A]">Scholarships &amp; Funding Available</h2>
              {upcomingDeadlines.length > 0 && (
                <span className="text-xs font-semibold text-[#4A7C59] inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{upcomingDeadlines.length} tracked upcoming dates</span>
                </span>
              )}
            </div>
            <p className="text-sm text-[#63645F]">{university.scholarshipSummary}</p>
            <ul className="space-y-3">
              {university.scholarships.map((sch, idx) => {
                const resolvedIso =
                  sch.deadlineIso || inferUpcomingDeadlineIso(sch.deadlineNote);
                const daysLeft = resolvedIso ? getDaysRemaining(resolvedIso) : null;
                const schOfficialUrl = resolveSingleScholarshipUrl(
                  university,
                  sch.name,
                  sch.officialUrl
                );
                return (
                  <li key={idx} className="neu-inset-sm p-4 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#2B2D2A]">{sch.name}</h3>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono-tabular text-xs font-medium text-[#4A7C59]">
                          {resolvedIso ? `${formatFriendlyDate(resolvedIso)} · ` : ''}
                          {sch.deadlineNote}
                        </span>
                        {daysLeft !== null && daysLeft >= 0 && (
                          <span
                            className={`font-mono-tabular text-[11px] font-bold px-2 py-0.5 rounded-md ${
                              daysLeft <= 14
                                ? 'bg-[#D97757] text-[#2B2D2A]'
                                : daysLeft <= 45
                                ? 'bg-[#D97757]/25 text-[#2B2D2A]'
                                : 'bg-[#4A7C59]/15 text-[#4A7C59]'
                            }`}
                          >
                            {formatDeadlineCountdown(daysLeft)}
                          </span>
                        )}
                      </div>
                    </div>
                    <p className="text-xs font-bold text-[#B85738]">Coverage: {sch.coverage}</p>
                    <p className="text-xs text-[#63645F] leading-relaxed">{sch.eligibility}</p>
                    <div className="pt-1">
                      <a
                        href={schOfficialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#4A7C59] hover:underline"
                      >
                        <span>Official Scholarship Page</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>

          {/* Google Search Grounding Verified Web Sources */}
          {(university.groundingSources?.length ?? 0) > 0 && (
            <section className="pt-4 border-t border-[#dedbd2]/70">
              <GroundedSourcesList
                sources={university.groundingSources}
                verifiedAt={university.verifiedAt}
              />
            </section>
          )}
        </article>

        {/* Sticky Editorial Sidebar with >= 24px AdSense spacing */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 space-y-6">
          <div className="neu-raised p-6 space-y-4">
            <div className="space-y-1">
              <h2 className="text-base font-bold text-[#2B2D2A]">Student Action Center</h2>
              <p className="text-xs text-[#63645F]">
                Shortlist {university.shortName} to enable automatic deadline reminders, track checklists, and unlock tailored essays.
              </p>
            </div>

            <div className="space-y-3 pt-1">
              <button
                type="button"
                onClick={() => onToggleSave(university)}
                className={`w-full px-4 py-3 text-sm font-semibold inline-flex items-center justify-center gap-2 min-h-[44px] ${
                  isSaved ? 'neu-btn-active text-[#4A7C59]' : 'neu-btn-primary'
                }`}
              >
                {isSaved ? (
                  <>
                    <Check className="w-4 h-4" aria-hidden="true" />
                    <span>Saved in My Assets</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="w-4 h-4" aria-hidden="true" />
                    <span>+ Save to My Assets</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onAskCoach(university)}
                className="w-full neu-btn px-4 py-3 text-sm font-semibold inline-flex items-center justify-center gap-2 min-h-[44px]"
              >
                <MessageSquare className="w-4 h-4 text-[#4A7C59]" aria-hidden="true" />
                <span>Draft SOP for {university.shortName}</span>
              </button>

              <button
                type="button"
                disabled={isVerifying}
                onClick={() => runLiveVerification(false)}
                className="w-full neu-btn px-4 py-3 text-xs font-semibold inline-flex items-center justify-center gap-2 min-h-[42px] text-[#2B2D2A] disabled:opacity-60"
              >
                {isVerifying ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#4A7C59]" aria-hidden="true" />
                    <span>Verifying via Google Search...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 text-[#4A7C59]" aria-hidden="true" />
                    <span>Refresh Real-Time Info &amp; Deadlines</span>
                  </>
                )}
              </button>

              <a
                href={officialWebsiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full neu-btn px-4 py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-2 min-h-[40px] text-[#4A7C59]"
              >
                <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Official University Page</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>

              <a
                href={officialScholarship.url}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full neu-btn px-4 py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-2 min-h-[40px] text-[#B85738]"
              >
                <Award className="w-3.5 h-3.5 text-[#D97757]" aria-hidden="true" />
                <span>{officialScholarship.label}</span>
                <ExternalLink className="w-3 h-3" aria-hidden="true" />
              </a>

              {nationalPortal && (
                <a
                  href={nationalPortal.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full neu-inset-sm px-4 py-2 text-xs font-medium inline-flex items-center justify-center gap-1.5 min-h-[36px] text-[#63645F] hover:text-[#2B2D2A]"
                >
                  <span className="truncate">{nationalPortal.name}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                </a>
              )}

              {verifyError && (
                <div
                  role="alert"
                  className="neu-inset-sm p-3 flex items-start gap-2 text-xs text-[#63645F]"
                >
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-[#D97757]" aria-hidden="true" />
                  <span>{verifyError}</span>
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-[#dedbd2]/70 space-y-2">
              <h3 className="text-xs font-bold text-[#2B2D2A] flex items-center gap-1.5">
                <GraduationCap className="w-4 h-4 text-[#4A7C59]" aria-hidden="true" />
                <span>Strongest Disciplines</span>
              </h3>
              <ul className="space-y-1 text-xs text-[#63645F]">
                {university.topFields.map((field, idx) => (
                  <li key={idx}>• {field}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Share this university */}
          <section
            aria-labelledby="share-university-heading"
            className="neu-raised p-6 space-y-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2
                id="share-university-heading"
                className="text-base font-bold text-[#2B2D2A] flex items-center gap-2"
              >
                <Share2 className="w-4 h-4 text-[#4A7C59]" aria-hidden="true" />
                <span>Share this university</span>
              </h2>
              <button
                type="button"
                onClick={handleCopyShareLink}
                aria-label={`Copy link for ${university.name}`}
                className="neu-inset-sm px-2.5 py-1 text-[11px] font-semibold text-[#4A7C59] hover:text-[#2B2D2A] inline-flex items-center gap-1"
              >
                {copiedShareLink ? (
                  <>
                    <Check className="w-3 h-3" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" aria-hidden="true" />
                    <span>Copy Link</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-xs text-[#63645F] leading-relaxed">
              Share {university.shortName}&rsquo;s admission reality, tuition, and scholarship opportunities with classmates or mentors.
            </p>

            <div className="grid grid-cols-3 gap-2.5 pt-0.5">
              <a
                href={shareLinks.twitterHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Share ${university.name} on Twitter`}
                className="neu-btn px-3 py-2.5 text-xs font-semibold text-[#2B2D2A] hover:text-[#4A7C59] inline-flex items-center justify-center gap-1.5 min-h-[40px]"
              >
                <svg
                  className="w-3.5 h-3.5 shrink-0 fill-current"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
                <span>Twitter</span>
              </a>

              <a
                href={shareLinks.linkedInHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Share ${university.name} on LinkedIn`}
                className="neu-btn px-3 py-2.5 text-xs font-semibold text-[#2B2D2A] hover:text-[#4A7C59] inline-flex items-center justify-center gap-1.5 min-h-[40px]"
              >
                <svg
                  className="w-3.5 h-3.5 shrink-0 fill-current text-[#4A7C59]"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
                </svg>
                <span>LinkedIn</span>
              </a>

              <a
                href={shareLinks.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Share ${university.name} on WhatsApp`}
                className="neu-btn px-3 py-2.5 text-xs font-semibold text-[#2B2D2A] hover:text-[#4A7C59] inline-flex items-center justify-center gap-1.5 min-h-[40px]"
              >
                <svg
                  className="w-3.5 h-3.5 shrink-0 fill-current text-[#4A7C59]"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0 0 12.04 2m5.81 14.13c-.25.7-1.43 1.34-1.99 1.42-.51.08-1.15.11-1.86-.12-.43-.14-.98-.32-1.68-.62-2.96-1.28-4.89-4.26-5.04-4.46-.15-.2-1.2-1.6-1.2-3.05 0-1.45.76-2.16 1.03-2.46.27-.3.59-.37.79-.37.2 0 .39 0 .56.01.18.01.42-.07.66.5.25.59.84 2.05.91 2.2.07.15.12.33.02.53-.1.2-.15.33-.3.51-.15.18-.32.4-.45.54-.15.15-.3.32-.13.62.17.3.77 1.27 1.65 2.06 1.14 1.01 2.1 1.33 2.4 1.48.3.15.47.12.64-.08.18-.2.74-.86.94-1.16.2-.3.4-.25.67-.15.27.1 1.73.82 2.02.97.3.15.5.22.57.34.08.12.08.7-.17 1.4z" />
                </svg>
                <span>WhatsApp</span>
              </a>
            </div>
          </section>

          {/* 300x250 AdSense Container — spaced >= 24px (space-y-6 / mt-8) from action buttons */}
          <div className="pt-2">
            <AdSlot variant="rectangle" />
          </div>
        </aside>
      </div>
    </section>
  );
};
