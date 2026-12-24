import { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, X, ArrowRight } from 'lucide-react';
import { INITIAL_FIELDS } from './data/fields';
import { INITIAL_UNIVERSITIES } from './data/universities';
import { GLOBAL_DIRECTORY_UNIVERSITIES } from './data/globalDirectory';
import { useAssetsStorage } from './hooks/useAssetsStorage';
import { Navbar } from './components/Navbar';
import { UniversityExplorer } from './components/UniversityExplorer';
import { FieldsExplorer } from './components/FieldsExplorer';
import { FieldFinderQuiz } from './components/FieldFinderQuiz';
import { AiCoachWorkspace } from './components/AiCoachWorkspace';
import { MyAssetsHub } from './components/MyAssetsHub';
import { Footer, LegalModal } from './components/FooterAndLegalModal';
import {
  extractDeadlinesForUniversity,
  formatDeadlineCountdown,
  formatFriendlyDate,
  getAllSavedDeadlineAlerts,
  type ResolvedDeadlineAlert,
} from './utils/deadlines';
import {
  isJsonResponse,
  isServerSearchApiAvailable,
  markServerSearchApiUnavailable,
  searchClientWorldDirectory,
} from './utils/clientWorldDirectory';
import type {
  AcademicField,
  ActiveTab,
  LegalPageKey,
  UniversityProfile,
} from './types/universe';

const MERGED_INITIAL_UNIVERSITIES: UniversityProfile[] = (() => {
  const seen = new Set(INITIAL_UNIVERSITIES.map((u) => u.name.toLowerCase()));
  const extras = GLOBAL_DIRECTORY_UNIVERSITIES.filter((u) => !seen.has(u.name.toLowerCase()));
  return [...INITIAL_UNIVERSITIES, ...extras];
})();

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('universities');
  const [universities, setUniversities] = useState<UniversityProfile[]>(MERGED_INITIAL_UNIVERSITIES);
  const [fields, setFields] = useState<AcademicField[]>(INITIAL_FIELDS);
  const [selectedUniversity, setSelectedUniversity] = useState<UniversityProfile | null>(null);
  const [selectedFieldId, setSelectedFieldId] = useState<string | null>(null);
  const [coachPrefillPrompt, setCoachPrefillPrompt] = useState<string | null>(null);
  const [legalModalPage, setLegalModalPage] = useState<LegalPageKey | null>(null);
  const [toastAlert, setToastAlert] = useState<ResolvedDeadlineAlert | null>(null);

  const uniSearchInputRef = useRef<HTMLInputElement | null>(null);

  const selectedField = fields.find((f) => f.id === selectedFieldId) ?? null;

  const {
    savedUniversities,
    savedFields,
    totalAssetsCount,
    alertWindowDays,
    setAlertWindowDays,
    dismissedAlertKeys,
    dismissAlert,
    clearDismissedAlerts,
    isUniversitySaved,
    toggleUniversity,
    updateSavedUniversity,
    toggleChecklistItem,
    addCustomDeadline,
    removeCustomDeadline,
    isFieldSaved,
    toggleField,
    updateSavedField,
  } = useAssetsStorage();

  const allDeadlineAlerts = useMemo(
    () => getAllSavedDeadlineAlerts(savedUniversities, alertWindowDays),
    [savedUniversities, alertWindowDays]
  );

  const activeDeadlineAlerts = useMemo(() => {
    const dismissedSet = new Set(dismissedAlertKeys);
    return allDeadlineAlerts.filter((a) => !dismissedSet.has(a.alertKey));
  }, [allDeadlineAlerts, dismissedAlertKeys]);

  const dismissedInWindowCount = allDeadlineAlerts.length - activeDeadlineAlerts.length;

  useEffect(() => {
    if (!toastAlert) return;
    const timer = setTimeout(() => setToastAlert(null), 7000);
    return () => clearTimeout(timer);
  }, [toastAlert]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const sharedId = params.get('uni')?.trim();
    const sharedName = params.get('name')?.trim();
    if (!sharedId && !sharedName) return;

    const localMatch =
      (sharedId && MERGED_INITIAL_UNIVERSITIES.find((u) => u.id === sharedId)) ||
      (sharedName &&
        MERGED_INITIAL_UNIVERSITIES.find(
          (u) => u.name.toLowerCase() === sharedName.toLowerCase()
        ));

    if (localMatch) {
      setSelectedUniversity(localMatch);
      setActiveTab('universities');
      return;
    }

    const queryTerm = sharedName || sharedId || '';
    if (!queryTerm) return;

    const resolveSharedUniversity = async () => {
      try {
        let data: { universities?: UniversityProfile[] } | null = null;
        if (isServerSearchApiAvailable()) {
          try {
            const res = await fetch(
              `/api/universities/search?q=${encodeURIComponent(queryTerm)}&limit=10`
            );
            if (res.ok && isJsonResponse(res)) {
              data = await res.json();
            } else {
              markServerSearchApiUnavailable();
            }
          } catch {
            markServerSearchApiUnavailable();
          }
        }
        if (!data || !Array.isArray(data.universities)) {
          data = await searchClientWorldDirectory({ q: queryTerm, limit: 10 });
        }
        if (!data || !Array.isArray(data.universities) || data.universities.length === 0) return;
        const found =
          (sharedId &&
            data.universities.find((u: UniversityProfile) => u.id === sharedId)) ||
          data.universities[0];
        if (found) {
          setSelectedUniversity(found);
          setActiveTab('universities');
        }
      } catch {
        // ignore network error on deep link lookup
      }
    };

    void resolveSharedUniversity();
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const url = new URL(window.location.href);
    if (activeTab === 'universities' && selectedUniversity) {
      url.searchParams.set('uni', selectedUniversity.id);
      url.searchParams.set('name', selectedUniversity.name);
    } else {
      url.searchParams.delete('uni');
      url.searchParams.delete('name');
    }
    window.history.replaceState({}, '', url.toString());
  }, [activeTab, selectedUniversity]);

  const handleToggleSaveUniversity = (uni: UniversityProfile) => {
    const wasAlreadySaved = isUniversitySaved(uni.id);
    toggleUniversity(uni);

    if (!wasAlreadySaved) {
      const uniAlerts = extractDeadlinesForUniversity(uni).filter(
        (d) => d.daysRemaining <= alertWindowDays
      );
      if (uniAlerts.length > 0) {
        const soonest = uniAlerts[0];
        setToastAlert(soonest);

        if (
          typeof window !== 'undefined' &&
          'Notification' in window &&
          window.Notification.permission === 'granted' &&
          soonest.daysRemaining <= 14
        ) {
          try {
            new window.Notification(`Closing Soon: ${soonest.universityShortName}`, {
              body: `${soonest.label} — ${formatDeadlineCountdown(soonest.daysRemaining)} (${formatFriendlyDate(soonest.deadlineIso)})`,
            });
          } catch {
            // Ignore notification errors
          }
        }
      }
    }
  };

  const handleSelectTab = (tab: ActiveTab) => {
    setActiveTab(tab);
    if (tab !== 'universities') {
      setSelectedUniversity(null);
    }
    if (tab !== 'fields') {
      setSelectedFieldId(null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickReportClick = () => {
    setActiveTab('universities');
    setSelectedUniversity(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      uniSearchInputRef.current?.focus();
    }, 180);
  };

  const handleAddAiUniversity = (uni: UniversityProfile) => {
    setUniversities((prev) => {
      const exists = prev.some((item) => item.name.toLowerCase() === uni.name.toLowerCase());
      if (exists) {
        return prev.map((item) =>
          item.name.toLowerCase() === uni.name.toLowerCase() ? uni : item
        );
      }
      return [uni, ...prev];
    });
  };

  const handleUpdateUniversity = (updated: UniversityProfile) => {
    setUniversities((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
    setSelectedUniversity((prev) => (prev?.id === updated.id ? updated : prev));
    updateSavedUniversity(updated);
  };

  const handleAddAiField = (field: AcademicField) => {
    setFields((prev) => {
      const exists = prev.some((item) => item.name.toLowerCase() === field.name.toLowerCase());
      if (exists) {
        return prev.map((item) =>
          item.name.toLowerCase() === field.name.toLowerCase() ? field : item
        );
      }
      return [field, ...prev];
    });
  };

  const handleAddAiFields = (newFields: AcademicField[]) => {
    setFields((prev) => {
      const existingNames = new Set(prev.map((item) => item.name.toLowerCase()));
      const uniqueNew = newFields.filter(
        (item) => item.name && !existingNames.has(item.name.toLowerCase())
      );
      return [...prev, ...uniqueNew];
    });
  };

  const handleUpdateField = (updated: AcademicField) => {
    setFields((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
    updateSavedField(updated);
  };

  const handleAskCoachForUniversity = (uni: UniversityProfile) => {
    setCoachPrefillPrompt(
      `Draft a compelling Statement of Purpose (SOP) outline and admissions pitch tailored specifically to ${uni.name} (${uni.country}), accounting for its entry benchmark (${uni.howToGetIn.gpaExpectation}) and campus culture.`
    );
    setActiveTab('coach');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenCoachCompare = () => {
    setCoachPrefillPrompt(
      'Compare my saved universities across real admission odds, total annual tuition + living costs, scholarship access, campus pressure, and post-graduation work visa rules. Suggest my strongest Reach/Target/Safety plan.'
    );
    setActiveTab('coach');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenUniversityFromAssets = (uni: UniversityProfile) => {
    handleAddAiUniversity(uni);
    setSelectedUniversity(uni);
    setActiveTab('universities');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewFieldFromQuiz = (field: AcademicField) => {
    handleAddAiField(field);
    setSelectedFieldId(field.id);
    setActiveTab('fields');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F2F0EA] text-[#2B2D2A]">
      <Navbar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        assetsCount={totalAssetsCount}
        onQuickReportClick={handleQuickReportClick}
        deadlineAlerts={activeDeadlineAlerts}
        onOpenAlertUniversity={handleOpenUniversityFromAssets}
        onDismissAlert={dismissAlert}
      />

      <main className="flex-1">
        {activeTab === 'universities' && (
          <UniversityExplorer
            universities={universities}
            onAddAiUniversity={handleAddAiUniversity}
            onUpdateUniversity={handleUpdateUniversity}
            selectedUniversity={selectedUniversity}
            onSelectUniversity={(uni) => {
              setSelectedUniversity(uni);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            isUniversitySaved={isUniversitySaved}
            onToggleSaveUniversity={handleToggleSaveUniversity}
            onAskCoachForUniversity={handleAskCoachForUniversity}
            searchInputRef={uniSearchInputRef}
          />
        )}

        {activeTab === 'fields' && (
          <FieldsExplorer
            fields={fields}
            selectedField={selectedField}
            onSelectField={(field) => {
              setSelectedFieldId(field ? field.id : null);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onAddAiField={handleAddAiField}
            onAddAiFields={handleAddAiFields}
            onUpdateField={handleUpdateField}
            isFieldSaved={isFieldSaved}
            onToggleSaveField={toggleField}
          />
        )}

        {activeTab === 'quiz' && (
          <FieldFinderQuiz
            onViewField={handleViewFieldFromQuiz}
            isFieldSaved={isFieldSaved}
            onToggleSaveField={toggleField}
          />
        )}

        {activeTab === 'coach' && (
          <AiCoachWorkspace
            savedUniversities={savedUniversities}
            savedFields={savedFields}
            prefillPrompt={coachPrefillPrompt}
            onClearPrefill={() => setCoachPrefillPrompt(null)}
            onNavigateToExplore={() => handleSelectTab('universities')}
          />
        )}

        {activeTab === 'assets' && (
          <MyAssetsHub
            savedUniversities={savedUniversities}
            savedFields={savedFields}
            alertWindowDays={alertWindowDays}
            onChangeAlertWindowDays={setAlertWindowDays}
            deadlineAlerts={activeDeadlineAlerts}
            dismissedCount={dismissedInWindowCount}
            onDismissAlert={dismissAlert}
            onRestoreAlerts={clearDismissedAlerts}
            onToggleChecklist={toggleChecklistItem}
            onAddCustomDeadline={addCustomDeadline}
            onRemoveCustomDeadline={removeCustomDeadline}
            onUpdateUniversity={handleUpdateUniversity}
            onRemoveUniversity={toggleUniversity}
            onRemoveField={(fieldId) => {
              const found = savedFields.find((f) => f.field.id === fieldId);
              if (found) toggleField(found.field);
            }}
            onOpenUniversityDetail={handleOpenUniversityFromAssets}
            onOpenCoachCompare={handleOpenCoachCompare}
            onNavigateExplore={() => handleSelectTab('universities')}
            onNavigateFields={() => handleSelectTab('fields')}
          />
        )}
      </main>

      {/* Non-blocking Deadline Toast when saving a university with an upcoming deadline */}
      {toastAlert && (
        <aside
          role="status"
          aria-live="polite"
          className="fixed bottom-5 right-5 z-50 w-80 sm:w-96 neu-raised p-4 space-y-2 border border-[#D97757]/40"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-[#D97757] shrink-0" aria-hidden="true" />
              <span className="text-xs font-bold text-[#2B2D2A]">
                Deadline Reminder Added
              </span>
            </div>
            <button
              type="button"
              onClick={() => setToastAlert(null)}
              aria-label="Close reminder"
              className="text-[#63645F] hover:text-[#2B2D2A]"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          <p className="text-xs text-[#2B2D2A] leading-relaxed">
            <strong>{toastAlert.universityShortName}</strong> · {toastAlert.label} —{' '}
            <span className="font-bold text-[#B85738]">
              {formatDeadlineCountdown(toastAlert.daysRemaining)}
            </span>{' '}
            ({formatFriendlyDate(toastAlert.deadlineIso)}).
          </p>
          <div className="flex items-center justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={() => {
                setToastAlert(null);
                handleSelectTab('assets');
              }}
              className="text-xs font-semibold text-[#4A7C59] hover:underline inline-flex items-center gap-1"
            >
              <span>View in My Assets</span>
              <ArrowRight className="w-3 h-3" aria-hidden="true" />
            </button>
          </div>
        </aside>
      )}

      <Footer
        onOpenLegal={(page) => setLegalModalPage(page)}
        onNavigateTab={handleSelectTab}
      />

      <LegalModal
        page={legalModalPage}
        onClose={() => setLegalModalPage(null)}
      />
    </div>
  );
}
