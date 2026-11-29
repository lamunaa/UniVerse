import React, { useState } from 'react';
import { X, CheckCircle2, Mail, ShieldCheck, BookOpen, FileText } from 'lucide-react';
import type { ActiveTab, LegalPageKey } from '../types/universe';

interface FooterProps {
  onOpenLegal: (page: LegalPageKey) => void;
  onNavigateTab: (tab: ActiveTab) => void;
}

export const Footer: React.FC<FooterProps> = ({ onOpenLegal, onNavigateTab }) => {
  return (
    <footer className="mt-20 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto neu-raised px-6 sm:px-10 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 pb-8 border-b border-[#dedbd2]/80">
          <div className="space-y-3">
            <h2 className="text-lg font-extrabold text-[#2B2D2A] tracking-tight">UniVerse</h2>
            <p className="text-sm text-[#63645F] leading-relaxed max-w-sm">
              Independent global university intelligence, 2026–2035 field scope rankings, and personalized admissions guidance built for transparent student decision-making.
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#2B2D2A]">Platform Modules</h3>
            <ul className="space-y-2 text-sm text-[#63645F]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateTab('universities')}
                  className="hover:text-[#4A7C59] transition-colors"
                >
                  Global University Reality Explorer
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateTab('fields')}
                  className="hover:text-[#4A7C59] transition-colors"
                >
                  Fields of Study Ranked by Scope
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateTab('quiz')}
                  className="hover:text-[#4A7C59] transition-colors"
                >
                  Field Finder Quiz
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateTab('coach')}
                  className="hover:text-[#4A7C59] transition-colors"
                >
                  AI Application &amp; Essay Coach
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigateTab('assets')}
                  className="hover:text-[#4A7C59] transition-colors"
                >
                  My Assets &amp; Comparison Center
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="text-sm font-bold text-[#2B2D2A]">Editorial &amp; Compliance</h3>
            <ul className="space-y-2 text-sm text-[#63645F]">
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('about')}
                  className="hover:text-[#4A7C59] transition-colors"
                >
                  About Us &amp; Methodology
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('privacy')}
                  className="hover:text-[#4A7C59] transition-colors"
                >
                  Privacy Policy &amp; Ad Disclosure
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('terms')}
                  className="hover:text-[#4A7C59] transition-colors"
                >
                  Terms of Service
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onOpenLegal('contact')}
                  className="hover:text-[#4A7C59] transition-colors"
                >
                  Contact Us
                </button>
              </li>
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#63645F]">
          <p>© {new Date().getFullYear()} UniVerse Educational Intelligence. All rights reserved.</p>
          <p>
            Admissions, tuition, and visa policies update annually — always confirm final deadlines on official university portals.
          </p>
        </div>
      </div>
    </footer>
  );
};

interface LegalModalProps {
  page: LegalPageKey | null;
  onClose: () => void;
}

export const LegalModal: React.FC<LegalModalProps> = ({ page, onClose }) => {
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactTopic, setContactTopic] = useState('Editorial Correction');
  const [contactMessage, setContactMessage] = useState('');
  const [submitted, setSubmitted] = useState(false);

  if (!page) return null;

  const handleSubmitContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim() || !contactMessage.trim()) return;
    setSubmitted(true);
  };

  const resetAndClose = () => {
    setSubmitted(false);
    setContactName('');
    setContactEmail('');
    setContactMessage('');
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-modal-title"
      className="fixed inset-0 z-50 bg-[#2B2D2A]/40 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
    >
      <div className="w-full max-w-2xl neu-raised p-6 sm:p-8 max-h-[88vh] overflow-y-auto">
        <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#dedbd2]/80">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl neu-inset-sm flex items-center justify-center text-[#4A7C59]">
              {page === 'about' && <BookOpen className="w-5 h-5" />}
              {page === 'privacy' && <ShieldCheck className="w-5 h-5" />}
              {page === 'terms' && <FileText className="w-5 h-5" />}
              {page === 'contact' && <Mail className="w-5 h-5" />}
            </span>
            <div>
              <h2 id="legal-modal-title" className="text-xl font-bold text-[#2B2D2A]">
                {page === 'about' && 'About UniVerse'}
                {page === 'privacy' && 'Privacy Policy & Cookie Disclosure'}
                {page === 'terms' && 'Terms of Service'}
                {page === 'contact' && 'Contact UniVerse Editorial Team'}
              </h2>
              <p className="text-xs text-[#63645F] mt-0.5">Last updated: November 2026</p>
            </div>
          </div>
          <button
            type="button"
            onClick={resetAndClose}
            aria-label="Close modal"
            className="neu-btn w-10 h-10 flex items-center justify-center text-[#2B2D2A] shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <article className="pt-6 space-y-4 text-sm leading-relaxed text-[#2B2D2A]">
          {page === 'about' && (
            <>
              <p>
                <strong>UniVerse</strong> was created to close the gap between glossy university marketing brochures and the lived reality international and domestic students face on campus.
              </p>
              <h3 className="text-base font-bold pt-2">Our "Real Conditions" Methodology</h3>
              <p className="text-[#63645F]">
                Every university report evaluates five practical dimensions often omitted from rankings: genuine grading pressure, housing competition and rental costs, legal part-time work caps on student visas, realistic scholarship availability, and post-graduation work-permit pathways.
              </p>
              <h3 className="text-base font-bold pt-2">2026–2035 Field Scope Framework</h3>
              <p className="text-[#63645F]">
                Our academic field rankings weigh projected 10-year labor demand, entry-level market saturation, compensation trajectories, and resistance to automation—helping students avoid high-debt, oversaturated tracks while surfacing high-leverage specializations.
              </p>
            </>
          )}

          {page === 'privacy' && (
            <>
              <p>
                UniVerse respects student privacy. Your personal shortlist, application checklists, and saved fields of study in <strong>My Assets</strong> are stored exclusively inside your own browser via <code>localStorage</code> and are never sold or uploaded to third-party data brokers.
              </p>
              <h3 className="text-base font-bold pt-2">Cookies &amp; Google AdSense Disclosure</h3>
              <p className="text-[#63645F]">
                This platform is structured to support Google AdSense and partner advertising networks. Third-party vendors, including Google, use cookies to serve ads based on a user’s prior visits to this website or other websites on the internet.
              </p>
              <ul className="list-disc pl-5 space-y-1.5 text-[#63645F]">
                <li>
                  Google’s use of advertising cookies enables it and its partners to serve ads to users based on their visit to UniVerse and/or other sites on the Internet.
                </li>
                <li>
                  Users may opt out of personalized advertising by visiting Google’s Ads Settings or visiting <code>aboutads.info</code>.
                </li>
                <li>
                  AI Coach messages and dynamic lookup queries are transmitted securely to our backend server solely to generate your requested admissions report or coaching response.
                </li>
              </ul>
            </>
          )}

          {page === 'terms' && (
            <>
              <p>
                By accessing UniVerse, you agree that all university profiles, tuition estimates, visa summaries, career scope scores, and AI-drafted essay suggestions are provided for educational and informational planning purposes.
              </p>
              <h3 className="text-base font-bold pt-2">Verification &amp; Admissions Integrity</h3>
              <ul className="list-disc pl-5 space-y-1.5 text-[#63645F]">
                <li>
                  Tuition fees, test policies, and immigration visa laws change frequently. You are responsible for confirming final deadlines and requirements directly with official university admissions portals and government immigration agencies.
                </li>
                <li>
                  Essays, Statements of Purpose, and emails drafted in the AI Application Coach should be edited to reflect your authentic experiences, voice, and academic integrity policies.
                </li>
              </ul>
            </>
          )}

          {page === 'contact' && (
            <>
              {submitted ? (
                <div className="neu-inset p-6 text-center space-y-3">
                  <CheckCircle2 className="w-10 h-10 text-[#4A7C59] mx-auto" />
                  <h3 className="text-base font-bold text-[#2B2D2A]">Message Received</h3>
                  <p className="text-sm text-[#63645F]">
                    Thank you, {contactName}. Our editorial team will review your {contactTopic.toLowerCase()} note and reply to {contactEmail} within 2 business days.
                  </p>
                  <button
                    type="button"
                    onClick={resetAndClose}
                    className="neu-btn-primary px-5 py-2.5 text-sm font-semibold mt-2"
                  >
                    Return to UniVerse
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmitContact} className="space-y-4">
                  <p className="text-[#63645F]">
                    Spotted a tuition update, scholarship change, or want to partner with UniVerse? Send a message to our editorial desk.
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold text-[#2B2D2A] mb-1.5">
                        Full Name
                      </label>
                      <input
                        type="text"
                        required
                        value={contactName}
                        onChange={(e) => setContactName(e.target.value)}
                        placeholder="Ayesha Khan"
                        className="w-full neu-inset-sm px-4 py-2.5 text-sm text-[#2B2D2A] bg-transparent focus:outline-2 focus:outline-[#4A7C59]"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#2B2D2A] mb-1.5">
                        Email Address
                      </label>
                      <input
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        placeholder="student@example.edu"
                        className="w-full neu-inset-sm px-4 py-2.5 text-sm text-[#2B2D2A] bg-transparent focus:outline-2 focus:outline-[#4A7C59]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#2B2D2A] mb-1.5">
                      Topic
                    </label>
                    <select
                      value={contactTopic}
                      onChange={(e) => setContactTopic(e.target.value)}
                      className="w-full neu-inset-sm px-4 py-2.5 text-sm text-[#2B2D2A] bg-transparent focus:outline-2 focus:outline-[#4A7C59]"
                    >
                      <option>Editorial Correction</option>
                      <option>Scholarship / Visa Update</option>
                      <option>Advertising &amp; Partnerships</option>
                      <option>Privacy Inquiry</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#2B2D2A] mb-1.5">
                      Message
                    </label>
                    <textarea
                      required
                      rows={4}
                      value={contactMessage}
                      onChange={(e) => setContactMessage(e.target.value)}
                      placeholder="Share details or university update..."
                      className="w-full neu-inset-sm px-4 py-2.5 text-sm text-[#2B2D2A] bg-transparent focus:outline-2 focus:outline-[#4A7C59]"
                    />
                  </div>
                  <div className="flex justify-end gap-3 pt-2">
                    <button
                      type="button"
                      onClick={resetAndClose}
                      className="neu-btn px-4 py-2.5 text-sm font-semibold"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="neu-btn-primary px-5 py-2.5 text-sm font-semibold"
                    >
                      Send Message
                    </button>
                  </div>
                </form>
              )}
            </>
          )}
        </article>
      </div>
    </div>
  );
};
