import React, { useMemo, useState } from 'react';
import {
  CheckSquare,
  Square,
  Trash2,
  ArrowRight,
  Bookmark,
  GraduationCap,
  MessageSquare,
  Bell,
  Clock,
  RefreshCw,
  Loader2,
  Plus,
  X,
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  Globe,
  Award,
} from 'lucide-react';
import { CHECKLIST_LABELS } from '../hooks/useAssetsStorage';
import type {
  ChecklistKey,
  DeadlineItem,
  SavedFieldAsset,
  SavedUniversityAsset,
  UniversityProfile,
} from '../types/universe';
import {
  extractDeadlinesForUniversity,
  formatDeadlineCountdown,
  formatFriendlyDate,
  type ResolvedDeadlineAlert,
} from '../utils/deadlines';
import {
  resolveOfficialScholarshipPageUrl,
  resolveOfficialWebsiteUrl,
} from '../utils/officialLinks';

interface MyAssetsHubProps {
  savedUniversities: SavedUniversityAsset[];
  savedFields: SavedFieldAsset[];
  alertWindowDays: number;
  onChangeAlertWindowDays: (days: number) => void;
  deadlineAlerts: ResolvedDeadlineAlert[];
  dismissedCount: number;
  onDismissAlert: (alertKey: string) => void;
  onRestoreAlerts: () => void;
  onToggleChecklist: (universityId: string, key: ChecklistKey) => void;
  onAddCustomDeadline: (universityId: string, deadline: Omit<DeadlineItem, 'id'>) => void;
  onRemoveCustomDeadline: (universityId: string, deadlineId: string) => void;
  onUpdateUniversity: (university: UniversityProfile) => void;
  onRemoveUniversity: (university: UniversityProfile) => void;
  onRemoveField: (fieldId: string) => void;
  onOpenUniversityDetail: (university: UniversityProfile) => void;
  onOpenCoachCompare: () => void;
  onNavigateExplore: () => void;
  onNavigateFields: () => void;
}

export const MyAssetsHub: React.FC<MyAssetsHubProps> = ({
  savedUniversities,
  savedFields,
  alertWindowDays,
  onChangeAlertWindowDays,
  deadlineAlerts,
  dismissedCount,
  onDismissAlert,
  onRestoreAlerts,
  onToggleChecklist,
  onAddCustomDeadline,
  onRemoveCustomDeadline,
  onUpdateUniversity,
  onRemoveUniversity,
  onRemoveField,
  onOpenUniversityDetail,
  onOpenCoachCompare,
  onNavigateExplore,
  onNavigateFields,
}) => {
  const [selectedCompareIds, setSelectedCompareIds] = useState<string[]>([]);
  const [isSyncingAll, setIsSyncingAll] = useState(false);
  const [syncMessage, setSyncMessage] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [openAddDeadlineForId, setOpenAddDeadlineForId] = useState<string | null>(null);
  const [newDeadlineLabel, setNewDeadlineLabel] = useState('');
  const [newDeadlineDate, setNewDeadlineDate] = useState('');
  const [newDeadlineCategory, setNewDeadlineCategory] = useState<'Scholarship' | 'Admission'>('Scholarship');
  const [browserNotifyStatus, setBrowserNotifyStatus] = useState<string>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return window.Notification.permission;
  });

  const compareTargets = useMemo(() => {
    if (selectedCompareIds.length >= 2) {
      const picked = savedUniversities
        .filter((s) => selectedCompareIds.includes(s.university.id))
        .map((s) => s.university);
      if (picked.length >= 2) return picked;
    }
    return savedUniversities.slice(0, 4).map((s) => s.university);
  }, [savedUniversities, selectedCompareIds]);

  const toggleCompareSelection = (id: string) => {
    setSelectedCompareIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleEnableBrowserAlerts = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const permission = await window.Notification.requestPermission();
      setBrowserNotifyStatus(permission);
      if (permission === 'granted' && deadlineAlerts.length > 0) {
        const soonest = deadlineAlerts[0];
        new window.Notification(`UniVerse Deadline Alert: ${soonest.universityShortName}`, {
          body: `${soonest.label} — ${formatDeadlineCountdown(soonest.daysRemaining)} (${formatFriendlyDate(soonest.deadlineIso)})`,
        });
      }
    } catch {
      // Ignore notification API errors
    }
  };

  const handleSyncAllLiveDeadlines = async () => {
    if (isSyncingAll || savedUniversities.length === 0) return;
    setIsSyncingAll(true);
    setSyncMessage(null);
    setSyncError(null);

    let updatedCount = 0;
    let lastError: string | null = null;

    for (const asset of savedUniversities) {
      try {
        const res = await fetch('/api/university/report', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            universityName: asset.university.name,
            preserveId: asset.university.id,
            imageUrl: asset.university.imageUrl,
            websiteUrl: asset.university.websiteUrl,
            scholarshipPageUrl: asset.university.scholarshipPageUrl,
          }),
        });
        const data = await res.json();
        if (!res.ok) {
          lastError = data?.error || 'Could not refresh live deadlines.';
          if (res.status === 503 || res.status === 403) break;
          continue;
        }
        if (data?.university) {
          onUpdateUniversity(data.university);
          updatedCount++;
        }
      } catch {
        lastError = 'Network error while syncing real-time deadlines.';
      }
    }

    if (updatedCount > 0) {
      setSyncMessage(
        `Synced real-time admission info & scholarship deadlines for ${updatedCount} ${
          updatedCount === 1 ? 'university' : 'universities'
        } via Google Search.`
      );
    }
    if (lastError && updatedCount === 0) {
      setSyncError(lastError);
    }
    setIsSyncingAll(false);
  };

  const handleCreateCustomDeadline = (e: React.FormEvent, universityId: string) => {
    e.preventDefault();
    const label = newDeadlineLabel.trim();
    const dateIso = newDeadlineDate.trim();
    if (!label || !dateIso) return;

    onAddCustomDeadline(universityId, {
      label,
      deadlineIso: dateIso,
      category: newDeadlineCategory,
      note: 'Custom tracked deadline',
    });
    setNewDeadlineLabel('');
    setNewDeadlineDate('');
    setOpenAddDeadlineForId(null);
  };

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 space-y-10">
      {/* Header Summary */}
      <div className="neu-raised p-6 sm:p-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-bold text-[#4A7C59]">Student Command Center</p>
          <h1 className="text-3xl sm:text-4xl font-extrabold text-[#2B2D2A] tracking-tight text-balance">
            My Assets &amp; Application Readiness
          </h1>
          <p className="text-sm sm:text-base text-[#63645F] leading-relaxed">
            Your saved target universities, real-time scholarship deadline notifications, application checklists, and side-by-side comparison matrix—saved automatically in your browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="neu-inset-sm px-5 py-3 text-center">
            <span className="block text-[11px] font-medium text-[#63645F]">Target Universities</span>
            <span className="font-mono-tabular text-2xl font-extrabold text-[#4A7C59]">
              {savedUniversities.length}
            </span>
          </div>
          <div className="neu-inset-sm px-5 py-3 text-center">
            <span className="block text-[11px] font-medium text-[#63645F]">Closing Alerts</span>
            <span className="font-mono-tabular text-2xl font-extrabold text-[#D97757]">
              {deadlineAlerts.length}
            </span>
          </div>
          {savedUniversities.length > 0 && (
            <button
              type="button"
              onClick={onOpenCoachCompare}
              className="neu-btn-primary px-5 py-3.5 text-xs sm:text-sm font-semibold inline-flex items-center gap-2 min-h-[48px]"
            >
              <MessageSquare className="w-4 h-4" aria-hidden="true" />
              <span>AI Compare Shortlist</span>
            </button>
          )}
        </div>
      </div>

      {/* Deadline Notification & Real-Time Sync Center */}
      {savedUniversities.length > 0 && (
        <div className="neu-raised p-6 sm:p-8 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#D97757]" aria-hidden="true" />
                <h2 className="text-lg sm:text-xl font-bold text-[#2B2D2A]">
                  Deadline Notifications &amp; Real-Time Scholarship Alerts
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-[#63645F]">
                Automatically monitors scholarship and admission dates across your saved universities so you never miss a cutoff.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <label htmlFor="alert-window-select" className="text-xs font-semibold text-[#63645F]">
                Notify within:
              </label>
              <select
                id="alert-window-select"
                value={alertWindowDays}
                onChange={(e) => onChangeAlertWindowDays(Number(e.target.value))}
                className="neu-inset-sm px-3 py-2 text-xs font-semibold text-[#2B2D2A] bg-transparent min-h-[38px]"
              >
                <option value={14}>14 days</option>
                <option value={30}>30 days</option>
                <option value={45}>45 days</option>
                <option value={90}>90 days</option>
                <option value={365}>Full cycle (1 yr)</option>
              </select>

              <button
                type="button"
                disabled={isSyncingAll}
                onClick={handleSyncAllLiveDeadlines}
                className="neu-btn px-3.5 py-2 text-xs font-semibold text-[#4A7C59] inline-flex items-center gap-1.5 min-h-[38px] disabled:opacity-60"
              >
                {isSyncingAll ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    <span>Syncing Live Dates...</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Sync Real-Time Deadlines</span>
                  </>
                )}
              </button>

              {browserNotifyStatus !== 'unsupported' && browserNotifyStatus !== 'granted' && (
                <button
                  type="button"
                  onClick={handleEnableBrowserAlerts}
                  className="neu-btn px-3.5 py-2 text-xs font-semibold text-[#2B2D2A] inline-flex items-center gap-1.5 min-h-[38px]"
                >
                  <Bell className="w-3.5 h-3.5 text-[#D97757]" aria-hidden="true" />
                  <span>Enable Browser Alerts</span>
                </button>
              )}
            </div>
          </div>

          {syncMessage && (
            <div className="neu-inset-sm px-4 py-3 flex items-center gap-2 text-xs font-semibold text-[#4A7C59]">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{syncMessage}</span>
            </div>
          )}

          {syncError && (
            <div role="alert" className="neu-inset-sm px-4 py-3 flex items-start gap-2 text-xs text-[#63645F]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#D97757]" aria-hidden="true" />
              <span>{syncError}</span>
            </div>
          )}

          {deadlineAlerts.length === 0 ? (
            <div className="neu-inset-sm p-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#63645F]">
              <span>
                No saved deadlines closing within the next {alertWindowDays} days. Expand the window above or pin a custom deadline on any university card below.
              </span>
              {dismissedCount > 0 && (
                <button
                  type="button"
                  onClick={onRestoreAlerts}
                  className="font-semibold text-[#4A7C59] hover:underline"
                >
                  Restore {dismissedCount} dismissed {dismissedCount === 1 ? 'alert' : 'alerts'}
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {deadlineAlerts.map((alert) => (
                <div
                  key={alert.alertKey}
                  className="neu-inset-sm p-4 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={`font-mono-tabular text-[11px] font-bold px-2.5 py-0.5 rounded-lg ${
                          alert.urgency === 'urgent'
                            ? 'bg-[#D97757] text-[#2B2D2A]'
                            : alert.urgency === 'soon'
                            ? 'bg-[#D97757]/25 text-[#2B2D2A]'
                            : 'bg-[#4A7C59]/15 text-[#4A7C59]'
                        }`}
                      >
                        {formatDeadlineCountdown(alert.daysRemaining)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDismissAlert(alert.alertKey)}
                        aria-label={`Dismiss ${alert.label}`}
                        className="text-[#63645F] hover:text-[#2B2D2A] p-0.5"
                      >
                        <X className="w-3.5 h-3.5" aria-hidden="true" />
                      </button>
                    </div>

                    <p className="text-xs font-bold text-[#4A7C59] truncate">
                      {alert.universityName}
                    </p>
                    <h3 className="text-sm font-bold text-[#2B2D2A] leading-snug">
                      {alert.label}
                    </h3>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#dedbd2]/60 text-xs">
                    <span className="font-mono-tabular font-semibold text-[#63645F]">
                      {formatFriendlyDate(alert.deadlineIso)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpenUniversityDetail(alert.university)}
                      className="font-semibold text-[#4A7C59] hover:underline inline-flex items-center gap-1"
                    >
                      <span>Open Report</span>
                      <ArrowRight className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Saved Universities + Readiness Checklists */}
      <div className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#2B2D2A]">
              Saved Target Universities
            </h2>
            <p className="text-sm text-[#63645F]">
              Track transcripts, test scores, SOPs, live scholarship deadlines, and visa readiness per school.
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateExplore}
            className="neu-btn px-4 py-2 text-xs font-semibold text-[#4A7C59]"
          >
            + Add Universities
          </button>
        </div>

        {savedUniversities.length === 0 ? (
          <div className="neu-raised p-8 sm:p-12 text-center space-y-4">
            <div className="w-12 h-12 mx-auto rounded-2xl neu-inset-sm flex items-center justify-center text-[#4A7C59]">
              <Bookmark className="w-5 h-5" aria-hidden="true" />
            </div>
            <h3 className="text-lg font-bold text-[#2B2D2A]">No universities saved yet</h3>
            <p className="text-sm text-[#63645F] max-w-md mx-auto">
              Explore global university profiles and click &ldquo;Save&rdquo; to activate automatic scholarship deadline alerts, readiness checklists, and side-by-side comparisons.
            </p>
            <button
              type="button"
              onClick={onNavigateExplore}
              className="neu-btn-primary px-5 py-3 text-sm font-semibold inline-flex items-center gap-2"
            >
              <span>Explore Universities</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-7">
            {savedUniversities.map(({ university, checklist, customDeadlines }) => {
              const completedCount = CHECKLIST_LABELS.filter((c) => checklist[c.key]).length;
              const progressPct = Math.round((completedCount / CHECKLIST_LABELS.length) * 100);
              const isSelectedForCompare = selectedCompareIds.includes(university.id);
              const uniDeadlines = extractDeadlinesForUniversity(
                university,
                customDeadlines ?? []
              );
              const isAddingCustom = openAddDeadlineForId === university.id;
              const officialWebsiteUrl = resolveOfficialWebsiteUrl(university);
              const officialScholarship = resolveOfficialScholarshipPageUrl(university);

              return (
                <article key={university.id} className="neu-raised p-6 space-y-5">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-[#63645F]">
                          <span>{university.country}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-tabular">{university.annualTuitionDisplay}</span>
                          {university.verifiedAt && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#4A7C59] font-semibold">Live Verified</span>
                            </>
                          )}
                        </div>
                        <h3 className="text-lg font-bold text-[#2B2D2A]">{university.name}</h3>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => onOpenUniversityDetail(university)}
                          className="neu-btn px-3 py-2 text-xs font-semibold text-[#4A7C59]"
                        >
                          Report
                        </button>
                        <button
                          type="button"
                          onClick={() => onRemoveUniversity(university)}
                          aria-label={`Remove ${university.shortName}`}
                          className="neu-btn w-9 h-9 flex items-center justify-center text-[#63645F] hover:text-[#DC2626]"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <a
                        href={officialWebsiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="neu-inset-sm px-3 py-1.5 text-[11px] font-semibold text-[#4A7C59] hover:text-[#2B2D2A] inline-flex items-center gap-1.5"
                      >
                        <Globe className="w-3 h-3" aria-hidden="true" />
                        <span>Official Page</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                      <a
                        href={officialScholarship.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="neu-inset-sm px-3 py-1.5 text-[11px] font-semibold text-[#B85738] hover:text-[#2B2D2A] inline-flex items-center gap-1.5"
                      >
                        <Award className="w-3 h-3 text-[#D97757]" aria-hidden="true" />
                        <span>{officialScholarship.label}</span>
                        <ExternalLink className="w-3 h-3" aria-hidden="true" />
                      </a>
                    </div>
                  </div>

                  {/* Per-University Scholarship & Admission Deadlines */}
                  <div className="neu-inset-sm p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-[#2B2D2A] inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#D97757]" aria-hidden="true" />
                        <span>Tracked Deadlines</span>
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenAddDeadlineForId(isAddingCustom ? null : university.id)
                        }
                        className="text-[11px] font-semibold text-[#4A7C59] hover:underline inline-flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" aria-hidden="true" />
                        <span>{isAddingCustom ? 'Cancel' : 'Pin Deadline'}</span>
                      </button>
                    </div>

                    {isAddingCustom && (
                      <form
                        onSubmit={(e) => handleCreateCustomDeadline(e, university.id)}
                        className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1"
                      >
                        <input
                          type="text"
                          required
                          value={newDeadlineLabel}
                          onChange={(e) => setNewDeadlineLabel(e.target.value)}
                          placeholder="Scholarship / Intake name"
                          className="sm:col-span-2 neu-raised-sm px-2.5 py-1.5 text-xs text-[#2B2D2A] bg-[#F2F0EA] focus:outline-none"
                        />
                        <select
                          value={newDeadlineCategory}
                          onChange={(e) =>
                            setNewDeadlineCategory(e.target.value as 'Scholarship' | 'Admission')
                          }
                          className="neu-raised-sm px-2 py-1.5 text-xs text-[#2B2D2A] bg-[#F2F0EA]"
                        >
                          <option value="Scholarship">Scholarship</option>
                          <option value="Admission">Admission</option>
                        </select>
                        <input
                          type="date"
                          required
                          value={newDeadlineDate}
                          onChange={(e) => setNewDeadlineDate(e.target.value)}
                          className="sm:col-span-2 neu-raised-sm px-2.5 py-1.5 text-xs text-[#2B2D2A] bg-[#F2F0EA] focus:outline-none"
                        />
                        <button
                          type="submit"
                          className="neu-btn-primary px-3 py-1.5 text-xs font-semibold"
                        >
                          Save Date
                        </button>
                      </form>
                    )}

                    {uniDeadlines.length === 0 ? (
                      <p className="text-[11px] text-[#63645F]">
                        No fixed upcoming date yet—open &ldquo;Report&rdquo; to sync live dates via Google Search or pin a custom date.
                      </p>
                    ) : (
                      <ul className="space-y-1.5">
                        {uniDeadlines.slice(0, 4).map((dl) => {
                          const matchingCustom = (customDeadlines ?? []).find(
                            (c) => c.label === dl.label && c.deadlineIso === dl.deadlineIso
                          );
                          return (
                            <li
                              key={dl.alertKey}
                              className="flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="min-w-0 flex items-center gap-1.5">
                                <span className="truncate font-medium text-[#2B2D2A]">
                                  {dl.label}
                                </span>
                                {matchingCustom && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      onRemoveCustomDeadline(university.id, matchingCustom.id)
                                    }
                                    aria-label={`Delete custom deadline ${dl.label}`}
                                    className="text-[#63645F] hover:text-[#DC2626] shrink-0"
                                  >
                                    <X className="w-3 h-3" aria-hidden="true" />
                                  </button>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="font-mono-tabular text-[11px] text-[#63645F]">
                                  {formatFriendlyDate(dl.deadlineIso)}
                                </span>
                                <span
                                  className={`font-mono-tabular text-[10px] font-bold px-2 py-0.5 rounded-md ${
                                    dl.daysRemaining <= 14
                                      ? 'bg-[#D97757] text-[#2B2D2A]'
                                      : dl.daysRemaining <= 45
                                      ? 'bg-[#D97757]/25 text-[#2B2D2A]'
                                      : 'bg-[#4A7C59]/15 text-[#4A7C59]'
                                  }`}
                                >
                                  {formatDeadlineCountdown(dl.daysRemaining)}
                                </span>
                              </div>
                            </li>
                          );
                        })}
                      </ul>
                    )}
                  </div>

                  {/* Soft UI Progress Bar */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-[#2B2D2A]">
                        Application Readiness
                      </span>
                      <span className="font-mono-tabular font-bold text-[#4A7C59]">
                        {completedCount}/{CHECKLIST_LABELS.length} ({progressPct}%)
                      </span>
                    </div>
                    <div className="h-3 w-full rounded-full neu-inset-sm p-0.5 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300 bg-[#4A7C59]"
                        style={{ width: `${progressPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Interactive Readiness Checklist */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {CHECKLIST_LABELS.map((item) => {
                      const checked = checklist[item.key];
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => onToggleChecklist(university.id, item.key)}
                          aria-pressed={checked}
                          className={`p-2.5 rounded-xl text-left text-xs font-medium flex items-start gap-2 transition-all min-h-[42px] ${
                            checked
                              ? 'neu-inset-sm text-[#2B2D2A]'
                              : 'neu-raised-sm text-[#63645F] hover:text-[#2B2D2A]'
                          }`}
                        >
                          {checked ? (
                            <CheckSquare
                              className="w-4 h-4 text-[#4A7C59] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                          ) : (
                            <Square
                              className="w-4 h-4 text-[#63645F] shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                          )}
                          <span className={checked ? 'line-through text-[#63645F]' : ''}>
                            {item.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {savedUniversities.length >= 2 && (
                    <div className="pt-2 border-t border-[#dedbd2]/70 flex items-center justify-between">
                      <span className="text-xs text-[#63645F]">
                        Include in side-by-side matrix
                      </span>
                      <button
                        type="button"
                        onClick={() => toggleCompareSelection(university.id)}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-xl ${
                          isSelectedForCompare
                            ? 'neu-btn-active text-[#4A7C59]'
                            : 'neu-btn text-[#63645F]'
                        }`}
                      >
                        {isSelectedForCompare ? 'Selected for Compare' : 'Select to Compare'}
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Side-by-Side University Comparison Tool */}
      {savedUniversities.length >= 2 && (
        <div className="space-y-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#2B2D2A]">
              Side-by-Side University Comparison Tool
            </h2>
            <p className="text-sm text-[#63645F]">
              Comparing {compareTargets.length} saved institutions across tuition, acceptance odds, living expenses, and post-study work rules.
            </p>
          </div>

          <div className="neu-raised p-4 sm:p-6 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#dedbd2]">
                  <th className="py-3 pr-4 text-xs font-bold text-[#63645F] w-48">Dimension</th>
                  {compareTargets.map((uni) => (
                    <th key={uni.id} className="py-3 px-4 font-bold text-[#2B2D2A]">
                      <div>{uni.shortName}</div>
                      <div className="text-xs font-normal text-[#63645F]">{uni.country}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dedbd2]/60 text-xs sm:text-sm">
                <tr>
                  <td className="py-3.5 pr-4 font-semibold text-[#2B2D2A]">Annual Tuition</td>
                  {compareTargets.map((uni) => (
                    <td key={uni.id} className="py-3.5 px-4 font-mono-tabular font-semibold text-[#2B2D2A]">
                      {uni.annualTuitionDisplay}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-semibold text-[#2B2D2A]">Monthly Living Cost</td>
                  {compareTargets.map((uni) => (
                    <td key={uni.id} className="py-3.5 px-4 font-mono-tabular text-[#63645F]">
                      ~${uni.monthlyLivingUsd.toLocaleString()} / mo
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-semibold text-[#2B2D2A]">Acceptance Odds</td>
                  {compareTargets.map((uni) => (
                    <td key={uni.id} className="py-3.5 px-4 font-mono-tabular text-[#2B2D2A]">
                      {uni.acceptanceRate}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-semibold text-[#2B2D2A]">Scholarship Access</td>
                  {compareTargets.map((uni) => (
                    <td key={uni.id} className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-lg text-xs font-bold ${
                          uni.scholarshipAvailability === 'High'
                            ? 'bg-[#D97757] text-[#2B2D2A]'
                            : 'bg-[#D97757]/20 text-[#2B2D2A]'
                        }`}
                      >
                        {uni.scholarshipAvailability}
                      </span>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-semibold text-[#2B2D2A]">Academic Pressure</td>
                  {compareTargets.map((uni) => (
                    <td key={uni.id} className="py-3.5 px-4 text-xs leading-relaxed text-[#63645F] align-top">
                      {uni.realConditions.academicPressure}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="py-3.5 pr-4 font-semibold text-[#2B2D2A]">Post-Study Work Visa</td>
                  {compareTargets.map((uni) => (
                    <td key={uni.id} className="py-3.5 px-4 text-xs leading-relaxed text-[#2B2D2A] align-top">
                      {uni.realConditions.postGradWorkVisa}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Saved Fields of Study */}
      <div className="space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <h2 className="text-xl sm:text-2xl font-bold text-[#2B2D2A]">
              Chosen Fields of Study
            </h2>
            <p className="text-sm text-[#63645F]">
              Disciplines saved from the 2026–2035 Scope Ranking directory.
            </p>
          </div>
          <button
            type="button"
            onClick={onNavigateFields}
            className="neu-btn px-4 py-2 text-xs font-semibold text-[#4A7C59]"
          >
            + Explore Fields
          </button>
        </div>

        {savedFields.length === 0 ? (
          <div className="neu-raised p-7 text-center space-y-3">
            <GraduationCap className="w-8 h-8 text-[#4A7C59] mx-auto" aria-hidden="true" />
            <p className="text-sm text-[#63645F]">
              No academic fields saved yet. Save high-scope degrees in &ldquo;Fields by Future Scope&rdquo; to guide your SOP drafts.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {savedFields.map(({ field }) => (
              <article key={field.id} className="neu-raised p-5 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="text-[#63645F]">{field.category}</span>
                    <span className="font-mono-tabular font-bold px-2 py-0.5 rounded-lg bg-[#D97757] text-[#2B2D2A]">
                      Scope {field.scopeScore}/100
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-[#2B2D2A]">{field.name}</h3>
                  <p className="text-xs text-[#63645F] line-clamp-2">{field.editorialSummary}</p>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-[#dedbd2]/70 text-xs">
                  <span className="font-mono-tabular font-semibold text-[#2B2D2A]">
                    {field.startingSalaryRange}
                  </span>
                  <button
                    type="button"
                    onClick={() => onRemoveField(field.id)}
                    aria-label={`Remove ${field.name}`}
                    className="text-[#63645F] hover:text-[#DC2626] font-semibold inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
