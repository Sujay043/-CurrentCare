import type { HomeSectionId, PageView } from '../types/currentcare';

interface FooterProps {
  onNavigate: (view: PageView, sectionId?: HomeSectionId) => void;
}

export default function Footer({ onNavigate }: FooterProps) {
  return (
    <footer className="w-full bg-surface-container-low border-t border-outline-variant/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-10 items-start">
          {/* Column 1: Brand & Summary */}
          <div className="flex flex-col">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="text-left group focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded p-0.5 active:scale-[0.99] transition-transform duration-150"
            >
              <span className="text-xl font-bold tracking-tight text-on-surface group-hover:text-primary transition-colors duration-150">
                CurrentCare
              </span>
              <span className="text-xs text-on-surface-variant font-medium block mt-0.5 mb-4">
                Electrical &amp; Home Repairs
              </span>
            </button>
            <p className="text-sm text-on-surface-variant leading-relaxed">
              Reliable electrical, plumbing, and minor household repairs for homes and properties across the Dallas–Fort Worth Metroplex.
            </p>
          </div>

          {/* Column 2: Navigation */}
          <div>
            <h3 className="text-sm font-bold uppercase tracking-wider text-on-surface mb-4">
              Navigation
            </h3>
            <ul className="flex flex-col gap-2.5 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="text-on-surface-variant hover:text-on-surface transition-colors duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                >
                  Home
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'services')}
                  className="text-on-surface-variant hover:text-on-surface transition-colors duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                >
                  Services
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'how-it-works')}
                  className="text-on-surface-variant hover:text-on-surface transition-colors duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                >
                  How It Works
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'service-area')}
                  className="text-on-surface-variant hover:text-on-surface transition-colors duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                >
                  Service Area
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'about')}
                  className="text-on-surface-variant hover:text-on-surface transition-colors duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                >
                  About
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'faq')}
                  className="text-on-surface-variant hover:text-on-surface transition-colors duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                >
                  FAQ
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('service-request')}
                  className="text-primary font-semibold hover:underline active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded transition-all duration-150"
                >
                  Service Request
                </button>
              </li>
            </ul>
          </div>

          {/* Column 3: Operations & Settlement Policy */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-on-surface">
              Operations &amp; Inquiries
            </h3>
            <div>
              <span className="text-xs font-semibold text-on-surface uppercase tracking-wider block mb-0.5">
                Operating Hours
              </span>
              <p className="text-sm text-on-surface-variant leading-relaxed">
                Monday–Saturday: 8:00 AM – 6:00 PM
                <br />
                <span className="text-secondary text-xs">
                  After-hours emergency requests subject to availability
                </span>
              </p>
            </div>
            <div>
              <span className="text-xs font-semibold text-on-surface uppercase tracking-wider block mb-0.5">
                Payment Terms
              </span>
              <p className="text-sm text-on-surface-variant">
                Cash-only settlement upon job completion
              </p>
            </div>
            <div>
              <span className="text-xs font-semibold text-on-surface uppercase tracking-wider block mb-0.5">
                Inquiry Channel
              </span>
              <p className="text-sm text-on-surface-variant">
                Submit all repair and quote inquiries through our online Service Request form.
              </p>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-12 pt-6 border-t border-outline-variant/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-on-surface-variant">
          <p>© CurrentCare Electrical &amp; Home Repairs. All rights reserved.</p>
          <p className="font-medium">
            Serving Dallas, Fort Worth, Arlington, Plano, Irving, Frisco, and Richardson, Texas
          </p>
        </div>
      </div>
    </footer>
  );
}
