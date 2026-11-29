import { useState, useEffect, useCallback } from 'react';
import type {
  AcademicField,
  ApplicationChecklist,
  ChecklistKey,
  DeadlineItem,
  SavedFieldAsset,
  SavedUniversityAsset,
  UniversityProfile,
} from '../types/universe';

const STORAGE_KEY_UNIS = 'universe_saved_universities_v1';
const STORAGE_KEY_FIELDS = 'universe_saved_fields_v1';
const STORAGE_KEY_ALERT_WINDOW = 'universe_deadline_window_days_v1';
const STORAGE_KEY_DISMISSED_ALERTS = 'universe_dismissed_deadline_alerts_v1';

const DEFAULT_CHECKLIST: ApplicationChecklist = {
  transcripts: false,
  englishTest: false,
  sopDrafted: false,
  recommendations: false,
  financialProof: false,
  visaApplied: false,
};

export const CHECKLIST_LABELS: Array<{ key: ChecklistKey; label: string }> = [
  { key: 'transcripts', label: 'Official Transcripts Verified' },
  { key: 'englishTest', label: 'English Proficiency Test (IELTS/TOEFL)' },
  { key: 'sopDrafted', label: 'Statement of Purpose / Essays Drafted' },
  { key: 'recommendations', label: 'Recommendation Letters Secured' },
  { key: 'financialProof', label: 'Financial Proof / Aid Docs Ready' },
  { key: 'visaApplied', label: 'Student Visa Application Submitted' },
];

function safeReadStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return parsed as T;
  } catch {
    return fallback;
  }
}

export function useAssetsStorage() {
  const [savedUniversities, setSavedUniversities] = useState<SavedUniversityAsset[]>(() =>
    safeReadStorage<SavedUniversityAsset[]>(STORAGE_KEY_UNIS, [])
  );
  const [savedFields, setSavedFields] = useState<SavedFieldAsset[]>(() =>
    safeReadStorage<SavedFieldAsset[]>(STORAGE_KEY_FIELDS, [])
  );
  const [alertWindowDays, setAlertWindowDays] = useState<number>(() => {
    const saved = safeReadStorage<number>(STORAGE_KEY_ALERT_WINDOW, 45);
    return Number.isFinite(saved) && saved >= 7 ? saved : 45;
  });
  const [dismissedAlertKeys, setDismissedAlertKeys] = useState<string[]>(() =>
    safeReadStorage<string[]>(STORAGE_KEY_DISMISSED_ALERTS, [])
  );

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_UNIS, JSON.stringify(savedUniversities));
    } catch {
      // Ignore storage quota issues silently
    }
  }, [savedUniversities]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_FIELDS, JSON.stringify(savedFields));
    } catch {
      // Ignore storage quota issues silently
    }
  }, [savedFields]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_ALERT_WINDOW, JSON.stringify(alertWindowDays));
    } catch {
      // Ignore storage quota issues silently
    }
  }, [alertWindowDays]);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY_DISMISSED_ALERTS, JSON.stringify(dismissedAlertKeys));
    } catch {
      // Ignore storage quota issues silently
    }
  }, [dismissedAlertKeys]);

  const isUniversitySaved = useCallback(
    (universityId: string) => savedUniversities.some((item) => item.university.id === universityId),
    [savedUniversities]
  );

  const toggleUniversity = useCallback((university: UniversityProfile) => {
    setSavedUniversities((prev) => {
      const exists = prev.some((item) => item.university.id === university.id);
      if (exists) {
        return prev.filter((item) => item.university.id !== university.id);
      }
      return [
        {
          university,
          savedAt: new Date().toISOString(),
          checklist: { ...DEFAULT_CHECKLIST },
          customDeadlines: [],
        },
        ...prev,
      ];
    });
  }, []);

  const updateSavedUniversity = useCallback((university: UniversityProfile) => {
    setSavedUniversities((prev) =>
      prev.map((item) =>
        item.university.id === university.id ? { ...item, university } : item
      )
    );
  }, []);

  const toggleChecklistItem = useCallback((universityId: string, key: ChecklistKey) => {
    setSavedUniversities((prev) =>
      prev.map((item) => {
        if (item.university.id !== universityId) return item;
        return {
          ...item,
          checklist: {
            ...item.checklist,
            [key]: !item.checklist[key],
          },
        };
      })
    );
  }, []);

  const addCustomDeadline = useCallback((universityId: string, deadline: Omit<DeadlineItem, 'id'>) => {
    const itemToAdd: DeadlineItem = {
      ...deadline,
      id: `custom-dl-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    };
    setSavedUniversities((prev) =>
      prev.map((item) =>
        item.university.id === universityId
          ? { ...item, customDeadlines: [...(item.customDeadlines ?? []), itemToAdd] }
          : item
      )
    );
  }, []);

  const removeCustomDeadline = useCallback((universityId: string, deadlineId: string) => {
    setSavedUniversities((prev) =>
      prev.map((item) =>
        item.university.id === universityId
          ? {
              ...item,
              customDeadlines: (item.customDeadlines ?? []).filter((d) => d.id !== deadlineId),
            }
          : item
      )
    );
  }, []);

  const dismissAlert = useCallback((alertKey: string) => {
    setDismissedAlertKeys((prev) => (prev.includes(alertKey) ? prev : [...prev, alertKey]));
  }, []);

  const clearDismissedAlerts = useCallback(() => {
    setDismissedAlertKeys([]);
  }, []);

  const isFieldSaved = useCallback(
    (fieldId: string) => savedFields.some((item) => item.field.id === fieldId),
    [savedFields]
  );

  const toggleField = useCallback((field: AcademicField) => {
    setSavedFields((prev) => {
      const exists = prev.some((item) => item.field.id === field.id);
      if (exists) {
        return prev.filter((item) => item.field.id !== field.id);
      }
      return [
        {
          field,
          savedAt: new Date().toISOString(),
        },
        ...prev,
      ];
    });
  }, []);

  const updateSavedField = useCallback((field: AcademicField) => {
    setSavedFields((prev) =>
      prev.map((item) => (item.field.id === field.id ? { ...item, field } : item))
    );
  }, []);

  const totalAssetsCount = savedUniversities.length + savedFields.length;

  return {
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
  };
}
