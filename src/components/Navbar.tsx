import React, { useEffect, useRef, useState } from 'react';
import { Bell, Compass, Clock, X, ArrowRight } from 'lucide-react';
import type { ActiveTab, UniversityProfile } from '../types/universe';
import {
  formatDeadlineCountdown,
  formatFriendlyDate,
  type ResolvedDeadlineAlert,
} from '../utils/deadlines';

interface NavbarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  assetsCount: number;
  onQuickReportClick: () => void;
  deadlineAlerts: ResolvedDeadlineAlert[];
  onOpenAlertUniversity: (university: UniversityProfile) => void;
  onDismissAlert: (alertKey: string) => void;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: 'universities', label: 'Explore Universities' },
  { id: 'fields', label: 'Fields by Future Scope' },
  { id: 'quiz', label: 'Field Finder Quiz' },
  { id: 'coach', label: 'AI Application Coach' },
  { id: 'assets', label: 'My Assets' },
];

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  onSelectTab,
  assetsCount,
  onQuickReportClick,
  deadlineAlerts,
  onOpenAlertUniversity,
  onDismissAlert,
}) => {
  const [alertsOpen, setAlertsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!alertsOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        setAlertsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [alertsOpen]);

  const urgentCount = deadlineAlerts.filter((a) => a.daysRemaining <= 14).length;

  return (
    <header className="sticky top-0 z-40 px-4 sm:px-6 lg:px-8 pt-3 pb-2 bg-[#F2F0EA]/90 backdrop-blur-md">
      <div className="max-w-7xl mx-auto neu-raised-sm px-4 sm:px-6 py-2.5 flex items-center justify-between gap-3 md:gap-6">
        {/* Zone 1: Brand Wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab('universities')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#4A7C59] rounded-lg"
        >
          <span className="w-8 h-8 rounded-xl neu-btn-primary flex items-center justify-center shrink-0">
            <Compass className="w-4 h-4 text-white" aria-hidden="true" />
          </span>
          <span className="text-lg font-extrabold tracking-tight text-[#2B2D2A] whitespace-nowrap shrink-0">
            UniVerse
          </span>
        </button>

        {/* Zone 2: Navigation Tabs (Single-Line) */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-1 xl:gap-2"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`px-3 py-2 text-[13px] xl:text-sm font-semibold rounded-xl transition-all whitespace-nowrap shrink-0 flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A7C59] ${
                  isActive
                    ? 'neu-btn-active text-[#4A7C59]'
                    : 'text-[#63645F] hover:text-[#2B2D2A]'
                }`}
              >
                <span>{item.label}</span>
                {item.id === 'assets' && (
                  <span
                    className={`font-mono-tabular text-xs px-2 py-0.5 rounded-full ${
                      assetsCount > 0
                        ? 'bg-[#4A7C59] text-white'
                        : 'neu-inset-sm text-[#63645F]'
                    }`}
                    aria-label={`${assetsCount} saved items`}
                  >
                    {assetsCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Deadline Notification Bell + Primary Action */}
        <div className="flex items-center gap-2.5 shrink-0 relative" ref={popoverRef}>
          <button
            type="button"
            onClick={() => setAlertsOpen((prev) => !prev)}
            aria-label={`Deadline alerts (${deadlineAlerts.length})`}
            aria-expanded={alertsOpen}
            className={`relative w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
              alertsOpen ? 'neu-btn-active text-[#4A7C59]' : 'neu-btn text-[#2B2D2A]'
            }`}
          >
            <Bell className="w-4 h-4" aria-hidden="true" />
            {deadlineAlerts.length > 0 && (
              <span
                className={`absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full font-mono-tabular text-[10px] font-bold flex items-center justify-center ${
                  urgentCount > 0
                    ? 'bg-[#D97757] text-[#2B2D2A]'
                    : 'bg-[#4A7C59] text-white'
                }`}
              >
                {deadlineAlerts.length}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onQuickReportClick}
            className="neu-btn-primary px-4 py-2 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 min-h-[40px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4A7C59]"
          >
            Reality Report
          </button>

          {/* Deadline Alerts Dropdown */}
          {alertsOpen && (
            <div className="absolute right-0 top-12 w-80 sm:w-96 neu-raised p-4 space-y-3 z-50">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#dedbd2]/70">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#D97757]" aria-hidden="true" />
                  <h3 className="text-sm font-bold text-[#2B2D2A]">
                    Closing Deadline Alerts
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setAlertsOpen(false)}
                  aria-label="Close deadline alerts"
                  className="text-[#63645F] hover:text-[#2B2D2A] p-1"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {deadlineAlerts.length === 0 ? (
                <p className="text-xs text-[#63645F] py-3 leading-relaxed">
                  No scholarship or admission deadlines closing soon across your saved universities. Save universities to &ldquo;My Assets&rdquo; to track upcoming deadlines automatically.
                </p>
              ) : (
                <ul className="space-y-2 max-h-80 overflow-y-auto pr-0.5">
                  {deadlineAlerts.slice(0, 8).map((alert) => (
                    <li key={alert.alertKey} className="neu-inset-sm p-3 space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-[11px] font-bold text-[#4A7C59] block truncate">
                            {alert.universityShortName} · {alert.category}
                          </span>
                          <p className="text-xs font-bold text-[#2B2D2A] leading-snug">
                            {alert.label}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDismissAlert(alert.alertKey)}
                          aria-label={`Dismiss alert for ${alert.label}`}
                          className="text-[#63645F] hover:text-[#2B2D2A] shrink-0 p-0.5"
                        >
                          <X className="w-3.5 h-3.5" aria-hidden="true" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        <span
                          className={`font-mono-tabular text-[11px] font-bold px-2 py-0.5 rounded-md ${
                            alert.urgency === 'urgent'
                              ? 'bg-[#D97757] text-[#2B2D2A]'
                              : 'bg-[#D97757]/20 text-[#2B2D2A]'
                          }`}
                        >
                          {formatDeadlineCountdown(alert.daysRemaining)} · {formatFriendlyDate(alert.deadlineIso)}
                        </span>

                        <button
                          type="button"
                          onClick={() => {
                            setAlertsOpen(false);
                            onOpenAlertUniversity(alert.university);
                          }}
                          className="text-[11px] font-semibold text-[#4A7C59] hover:underline inline-flex items-center gap-1"
                        >
                          <span>View</span>
                          <ArrowRight className="w-3 h-3" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div className="pt-2 border-t border-[#dedbd2]/70 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setAlertsOpen(false);
                    onSelectTab('assets');
                  }}
                  className="w-full neu-btn px-3 py-2 text-xs font-semibold text-[#4A7C59]"
                >
                  Manage All Deadlines in My Assets
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Compact Mobile/Tablet Tab Row */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden max-w-7xl mx-auto mt-2 flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-xl whitespace-nowrap shrink-0 flex items-center gap-1.5 min-h-[36px] ${
                isActive
                  ? 'neu-btn-active text-[#4A7C59]'
                  : 'neu-raised-sm text-[#63645F]'
              }`}
            >
              <span>{item.label}</span>
              {item.id === 'assets' && (
                <span className="font-mono-tabular text-[11px] font-bold text-[#4A7C59]">
                  ({assetsCount})
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
