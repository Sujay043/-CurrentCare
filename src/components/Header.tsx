import { Menu, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { HomeSectionId, PageView } from '../types/currentcare';

interface HeaderProps {
  activeView: PageView;
  onNavigate: (view: PageView, sectionId?: HomeSectionId) => void;
}

const SECTION_LINKS: { label: string; sectionId: HomeSectionId }[] = [
  { label: 'Services', sectionId: 'services' },
  { label: 'How It Works', sectionId: 'how-it-works' },
  { label: 'Service Area', sectionId: 'service-area' },
  { label: 'About', sectionId: 'about' },
  { label: 'FAQ', sectionId: 'faq' },
];

export default function Header({ activeView, onNavigate }: HeaderProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const toggleButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && mobileMenuOpen) {
        setMobileMenuOpen(false);
        toggleButtonRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [mobileMenuOpen]);

  const handleNavClick = (view: PageView, sectionId?: HomeSectionId) => {
    setMobileMenuOpen(false);
    onNavigate(view, sectionId);
  };

  const isHomeActive = activeView === 'home';
  const isServiceActive = activeView === 'service-request';

  return (
    <header
      role="banner"
      className="fixed top-0 left-0 right-0 z-50 bg-surface-container-lowest/95 backdrop-blur-md border-b border-surface-container shadow-[0_1px_4px_rgba(0,0,0,0.03)] transition-colors duration-150"
    >
      <div className="h-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-2 sm:gap-6">
        {/* Brand / Logo */}
        <button
          type="button"
          onClick={() => handleNavClick('home')}
          className="flex flex-col text-left select-none group focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 rounded-lg py-1 px-1 min-w-0 transition-transform duration-150 active:scale-[0.98]"
        >
          <span className="text-lg sm:text-xl font-bold tracking-tight text-on-surface group-hover:text-primary transition-colors duration-150 truncate">
            CurrentCare
          </span>
          <span className="text-[11px] sm:text-xs text-on-surface-variant font-medium tracking-normal truncate">
            Electrical &amp; Home Repairs
          </span>
        </button>

        {/* Center: Unified Navigation Links */}
        <nav
          aria-label="Primary Navigation"
          className="hidden lg:flex items-center gap-1.5"
        >
          <button
            id="nav-btn-home"
            type="button"
            onClick={() => handleNavClick('home')}
            className={`nav-tab text-sm px-3.5 py-2 rounded-lg transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:scale-[0.98] ${
              isHomeActive
                ? 'font-semibold text-primary bg-surface-container-low'
                : 'font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
            }`}
          >
            Home
          </button>

          {SECTION_LINKS.map((link) => (
            <button
              key={link.sectionId}
              type="button"
              onClick={() => handleNavClick('home', link.sectionId)}
              className="nav-tab text-sm font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container px-3.5 py-2 rounded-lg transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:scale-[0.98]"
            >
              {link.label}
            </button>
          ))}

          <button
            id="nav-btn-service-request"
            type="button"
            onClick={() => handleNavClick('service-request')}
            className={`nav-tab text-sm px-3.5 py-2 rounded-lg transition-all duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:scale-[0.98] ${
              isServiceActive
                ? 'font-semibold text-primary bg-surface-container-low'
                : 'font-medium text-on-surface-variant hover:text-on-surface hover:bg-surface-container'
            }`}
          >
            Service Request
          </button>
        </nav>

        {/* Right: Main Call to Action & Mobile Menu Toggle */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNavClick('service-request')}
            className="inline-flex items-center justify-center whitespace-nowrap text-xs sm:text-sm font-semibold bg-primary-container text-on-primary px-3 py-2 sm:px-5 sm:py-2.5 rounded-lg transition-all duration-150 hover:bg-primary shadow-sm hover:shadow focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 active:scale-[0.98]"
          >
            Request a Service
          </button>

          <button
            ref={toggleButtonRef}
            id="mobile-nav-toggle"
            type="button"
            aria-controls="mobile-nav-menu"
            aria-expanded={mobileMenuOpen}
            aria-label="Toggle Navigation Menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="lg:hidden inline-flex items-center justify-center p-2 rounded-lg text-on-surface hover:bg-surface-container focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors duration-150 active:scale-[0.98]"
          >
            {mobileMenuOpen ? (
              <X className="w-[24px] h-[24px] sm:w-[26px] sm:h-[26px]" aria-hidden="true" />
            ) : (
              <Menu className="w-[24px] h-[24px] sm:w-[26px] sm:h-[26px]" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      <div
        id="mobile-nav-menu"
        role="region"
        aria-label="Mobile Navigation"
        className={`mobile-drawer lg:hidden bg-surface-container-lowest border-t border-surface-container px-4 py-4 space-y-1 shadow-lg ${
          mobileMenuOpen ? 'drawer-visible' : 'drawer-hidden'
        }`}
      >
        <button
          id="mob-nav-home"
          type="button"
          onClick={() => handleNavClick('home')}
          className={`w-full text-left text-sm px-3.5 py-2.5 rounded-lg transition-colors duration-150 active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
            isHomeActive
              ? 'font-semibold text-primary bg-surface-container-low'
              : 'font-medium text-on-surface-variant hover:bg-surface-container'
          }`}
        >
          Home
        </button>

        {SECTION_LINKS.map((link) => (
          <button
            key={link.sectionId}
            type="button"
            onClick={() => handleNavClick('home', link.sectionId)}
            className="w-full text-left text-sm font-medium text-on-surface-variant hover:bg-surface-container px-3.5 py-2.5 rounded-lg transition-colors duration-150 active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {link.label}
          </button>
        ))}

        <button
          id="mob-nav-service"
          type="button"
          onClick={() => handleNavClick('service-request')}
          className={`w-full text-left text-sm px-3.5 py-2.5 rounded-lg transition-colors duration-150 active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
            isServiceActive
              ? 'font-semibold text-primary bg-surface-container-low'
              : 'font-medium text-on-surface-variant hover:bg-surface-container'
          }`}
        >
          Service Request
        </button>

        <div className="pt-3 border-t border-outline-variant/60">
          <button
            type="button"
            onClick={() => handleNavClick('service-request')}
            className="w-full flex items-center justify-center text-sm font-semibold bg-primary-container text-on-primary py-2.5 px-4 rounded-lg hover:bg-primary transition-all duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            Request a Service
          </button>
        </div>
      </div>
    </header>
  );
}
