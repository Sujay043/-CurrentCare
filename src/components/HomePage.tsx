import {
  AlertTriangle,
  BadgeCheck,
  Banknote,
  CalendarCheck,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Clock,
  Droplets,
  HelpCircle,
  Info,
  MapPin,
  PhoneCall,
  Send,
  Users,
  Wrench,
  Zap,
} from 'lucide-react';
import { useState } from 'react';
import {
  APPROVED_MUNICIPALITIES,
  FAQ_ITEMS,
  HERO_IMAGE_PATH,
  PROCESS_STEPS,
  SERVICE_CARDS,
  VALUE_PILLARS,
} from '../data/currentcareData';
import type {
  HomeSectionId,
  PageView,
  ServiceCategory,
  StepIconKey,
} from '../types/currentcare';

interface HomePageProps {
  isActive: boolean;
  onNavigate: (view: PageView, sectionId?: HomeSectionId) => void;
  onPrefillRequest: (category: ServiceCategory) => void;
}

function ServiceIcon({ category }: { category: ServiceCategory }) {
  switch (category) {
    case 'electrical':
      return <Zap className="w-[26px] h-[26px]" aria-hidden="true" />;
    case 'plumbing':
      return <Droplets className="w-[26px] h-[26px]" aria-hidden="true" />;
    case 'maintenance':
      return <Wrench className="w-[26px] h-[26px]" aria-hidden="true" />;
  }
}

function StepIcon({ icon }: { icon: StepIconKey }) {
  const cls = 'w-5 h-5 text-on-surface-variant';
  switch (icon) {
    case 'send':
      return <Send className={cls} aria-hidden="true" />;
    case 'fact_check':
      return <ClipboardCheck className={cls} aria-hidden="true" />;
    case 'phone_in_talk':
      return <PhoneCall className={cls} aria-hidden="true" />;
    case 'event_available':
      return <CalendarCheck className={cls} aria-hidden="true" />;
    case 'task_alt':
      return <CheckCircle2 className={cls} aria-hidden="true" />;
  }
}

export default function HomePage({
  isActive,
  onNavigate,
  onPrefillRequest,
}: HomePageProps) {
  const [openFaqId, setOpenFaqId] = useState<string | null>(null);
  const [heroImageFailed, setHeroImageFailed] = useState(false);

  const toggleFaq = (id: string) => {
    setOpenFaqId((prev) => (prev === id ? null : id));
  };

  const showHeroImage = Boolean(HERO_IMAGE_PATH) && !heroImageFailed;

  return (
    <div
      id="page-home"
      aria-hidden={!isActive}
      className={`page-view ${isActive ? 'block' : 'hidden'}`}
    >
      {/* Hero Section */}
      <section className="w-full py-16 md:py-20 lg:py-24 bg-surface border-b border-outline-variant/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
            {/* Hero Copy */}
            <div className="lg:col-span-7 flex flex-col items-start">
              <div className="inline-flex items-center gap-2 bg-surface-container-high px-3.5 py-1.5 rounded-full mb-6 border border-surface-variant/60">
                <span className="w-2 h-2 rounded-full bg-primary-container" />
                <span className="text-xs text-on-surface-variant font-semibold tracking-wide">
                  Dallas–Fort Worth Local Trade Support
                </span>
              </div>

              <h1 className="font-bold text-3xl sm:text-4xl lg:text-5xl text-on-surface tracking-tight mb-5 leading-tight">
                Dependable Electrical, Plumbing &amp; Minor Home Repairs
              </h1>

              <p className="text-base sm:text-lg text-on-surface-variant mb-8 max-w-2xl leading-relaxed font-normal">
                Reliable trade repair support for homeowners, renters, and residential properties across Dallas–Fort Worth. Clear communication, focused scoping, and dependable execution on every visit.
              </p>

              <div className="flex flex-wrap items-center gap-4 w-full sm:w-auto mb-10">
                <button
                  type="button"
                  onClick={() => onNavigate('service-request')}
                  className="inline-flex items-center justify-center text-sm font-semibold bg-primary-container text-on-primary px-7 py-3.5 rounded-lg shadow-sm hover:bg-primary transition-all duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  Request a Service or Quote
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('home', 'services')}
                  className="inline-flex items-center justify-center text-sm font-semibold bg-surface-container text-on-surface hover:bg-surface-container-high px-6 py-3.5 rounded-lg transition-all duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  View Services Scope
                </button>
              </div>

              {/* Value Pillars */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 pt-6 border-t border-surface-container-high w-full">
                {VALUE_PILLARS.map((pillar) => (
                  <div
                    key={pillar.title}
                    className="bg-surface-container-low/60 rounded-xl p-4 border border-outline-variant/40 transition-colors duration-150 hover:bg-surface-container-low"
                  >
                    <span className="text-sm font-bold text-primary block mb-1">
                      {pillar.title}
                    </span>
                    <span className="text-xs text-on-surface-variant leading-relaxed">
                      {pillar.description}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Hero Image Container with Documented Fallback */}
            <div className="lg:col-span-5 w-full">
              <div className="relative rounded-2xl overflow-hidden border border-outline-variant/70 shadow-sm bg-surface-container-low aspect-[16/10]">
                {showHeroImage && HERO_IMAGE_PATH ? (
                  <img
                    src={HERO_IMAGE_PATH}
                    alt="Modern bright interior living room and kitchen in Dallas residential home"
                    loading="eager"
                    onError={() => setHeroImageFailed(true)}
                    className="w-full h-full object-cover hero-img-enter select-none"
                  />
                ) : (
                  <div
                    role="img"
                    aria-label="CurrentCare Dallas–Fort Worth residential repair operations"
                    className="w-full h-full bg-gradient-to-br from-surface-container-high via-surface-container to-secondary-container flex items-center justify-center p-6"
                  >
                    <div className="text-center space-y-2 max-w-xs">
                      <Wrench
                        className="w-9 h-9 text-primary mx-auto"
                        aria-hidden="true"
                      />
                      <p className="text-xs font-semibold text-on-surface-variant">
                        Residential Electrical, Plumbing &amp; Minor Repairs
                      </p>
                    </div>
                  </div>
                )}

                <div className="absolute inset-0 bg-gradient-to-t from-on-surface/40 via-transparent to-transparent pointer-events-none" />

                <div className="absolute top-4 left-4 flex items-center gap-2 bg-surface-container-lowest/95 backdrop-blur-sm px-3 py-1.5 rounded-lg border border-outline-variant/60 shadow-xs">
                  <BadgeCheck
                    className="w-[18px] h-[18px] text-primary"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-semibold text-on-surface">
                    DFW Trade Operations
                  </span>
                </div>

                <div className="absolute bottom-4 left-4 right-4 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs text-white bg-on-surface/80 backdrop-blur-sm px-3.5 py-2 rounded-xl">
                  <span className="font-medium">Active Coverage: 7 Municipalities</span>
                  <span className="font-medium">Mon–Sat 8:00 AM – 6:00 PM</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section
        id="services"
        className="w-full py-16 md:py-20 bg-surface-container-low scroll-mt-24 border-b border-outline-variant/40"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mb-12">
            <span className="text-xs font-semibold text-primary uppercase tracking-wider mb-2 block">
              Scope of Practice
            </span>
            <h2 className="font-bold text-2xl sm:text-3xl text-on-surface tracking-tight mb-3">
              Approved Home Repair Services
            </h2>
            <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
              CurrentCare specializes strictly in three foundational repair disciplines across the Dallas–Fort Worth area.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-stretch">
            {SERVICE_CARDS.map((card) => (
              <div
                key={card.id}
                className="bg-surface-container-lowest rounded-2xl p-7 shadow-sm border border-outline-variant/60 flex flex-col justify-between hover:shadow-md hover:border-primary/40 transition-all duration-150"
              >
                <div>
                  <div className="w-12 h-12 rounded-xl bg-surface-container flex items-center justify-center text-primary mb-5">
                    <ServiceIcon category={card.id} />
                  </div>
                  <h3 className="font-bold text-lg text-on-surface mb-2">
                    {card.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-on-surface-variant mb-6 leading-relaxed">
                    {card.description}
                  </p>
                  <ul className="flex flex-col gap-2.5 mb-8 text-on-surface text-xs sm:text-sm">
                    {card.items.map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <CheckCircle2
                          className="w-[18px] h-[18px] text-primary shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={() => onPrefillRequest(card.id)}
                  className="w-full inline-flex items-center justify-center text-sm font-semibold bg-surface-container hover:bg-primary-container hover:text-on-primary text-on-surface py-2.5 px-4 rounded-lg transition-all duration-150 active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
                >
                  {card.ctaLabel}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section
        id="how-it-works"
        className="w-full py-16 md:py-20 bg-surface scroll-mt-24 border-b border-outline-variant/40"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <span className="text-xs font-semibold text-primary uppercase tracking-wider mb-2 block">
              Simple &amp; Predictable Process
            </span>
            <h2 className="font-bold text-2xl sm:text-3xl text-on-surface tracking-tight mb-3">
              From Inquiry to Completed Repair
            </h2>
            <p className="text-sm sm:text-base text-on-surface-variant">
              Here is how every repair engagement proceeds through our 5-step service process.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-5 mb-10">
            {PROCESS_STEPS.map((step) => (
              <div
                key={step.number}
                className="bg-surface-container-lowest p-6 rounded-xl shadow-xs border border-outline-variant/60 flex flex-col transition-transform duration-150 hover:-translate-y-0.5"
              >
                <div className="flex items-center justify-between mb-4">
                  <span className="text-sm font-mono font-bold text-primary">
                    {step.number}
                  </span>
                  <StepIcon icon={step.icon} />
                </div>
                <h3 className="font-semibold text-on-surface text-sm sm:text-base mb-2">
                  {step.title}
                </h3>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  {step.description}
                </p>
              </div>
            ))}
          </div>

          <div className="bg-surface-container-low border border-outline-variant/60 p-5 rounded-xl flex items-start gap-3.5">
            <Info
              className="w-[22px] h-[22px] text-primary shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              <strong className="text-on-surface font-semibold">
                Important Scheduling Notice:
              </strong>{' '}
              Submitting a request or indicating a preferred date/time does not confirm an appointment. All service appointments are finalized through direct personal follow-up by phone or email after our team reviews your scope.
            </p>
          </div>
        </div>
      </section>

      {/* Service Area & Availability Section */}
      <section
        id="service-area"
        className="w-full py-16 md:py-20 bg-surface-container-low scroll-mt-24 border-b border-outline-variant/40"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            <div className="lg:col-span-6 flex flex-col">
              <span className="text-xs font-semibold text-primary uppercase tracking-wider mb-2">
                Coverage Perimeter
              </span>
              <h2 className="font-bold text-2xl sm:text-3xl text-on-surface tracking-tight mb-3">
                Serving 7 DFW Municipalities
              </h2>
              <p className="text-sm sm:text-base text-on-surface-variant mb-6 leading-relaxed">
                Our active service territory is strictly concentrated within seven core Dallas–Fort Worth municipalities:
              </p>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
                {APPROVED_MUNICIPALITIES.map((city, idx) => (
                  <div
                    key={city}
                    className={`bg-surface-container-lowest p-3.5 rounded-xl border border-outline-variant/60 shadow-xs flex items-center gap-2 hover:border-primary/40 transition-colors duration-150 ${
                      idx === APPROVED_MUNICIPALITIES.length - 1
                        ? 'col-span-2 sm:col-span-1'
                        : ''
                    }`}
                  >
                    <MapPin
                      className="w-[18px] h-[18px] text-primary shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-sm font-semibold text-on-surface">
                      {city}
                    </span>
                  </div>
                ))}
              </div>

              <div className="bg-surface-container-lowest p-4 rounded-xl border border-outline-variant/60 shadow-xs flex items-center gap-3">
                <HelpCircle
                  className="w-5 h-5 text-primary shrink-0"
                  aria-hidden="true"
                />
                <span className="text-xs text-on-surface-variant">
                  Service requests must fall within these seven approved Texas municipalities.
                </span>
              </div>
            </div>

            <div className="lg:col-span-6 flex flex-col gap-4">
              <div className="bg-surface-container-lowest p-5 rounded-xl shadow-xs border border-outline-variant/60 flex items-start gap-4">
                <Clock
                  className="w-6 h-6 text-primary shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="flex flex-col">
                  <h3 className="text-sm font-bold text-on-surface mb-1">
                    Standard Operating Hours
                  </h3>
                  <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                    <strong className="text-on-surface font-semibold">
                      Monday through Saturday: 8:00 AM – 6:00 PM
                    </strong>
                    <br />
                    All standard repair inquiries and scheduled service visits are conducted during these hours.
                  </p>
                </div>
              </div>

              <div className="bg-surface-container-lowest p-5 rounded-xl shadow-xs border border-outline-variant/60 flex items-start gap-4">
                <AlertTriangle
                  className="w-6 h-6 text-tertiary shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="flex flex-col">
                  <h3 className="text-sm font-bold text-on-surface mb-1">
                    After-Hours Emergency Policy
                  </h3>
                  <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                    After-hours emergency requests are accepted subject to technician availability. Additional dispatch charges apply. We do not provide guaranteed 24/7 or Sunday coverage.
                  </p>
                </div>
              </div>

              <div className="bg-surface-container-lowest p-5 rounded-xl shadow-xs border border-outline-variant/60 flex items-start gap-4">
                <Banknote
                  className="w-6 h-6 text-primary shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <div className="flex flex-col">
                  <h3 className="text-sm font-bold text-on-surface mb-1">
                    Cash-Only Settlement
                  </h3>
                  <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                    All completed repair jobs are settled in{' '}
                    <strong className="text-on-surface font-semibold">
                      cash only
                    </strong>{' '}
                    immediately upon job completion with the technician.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* About Section & Team Section */}
      <section
        id="about"
        className="w-full py-16 md:py-20 bg-surface scroll-mt-24 border-b border-outline-variant/40"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 flex flex-col">
              <span className="text-xs font-semibold text-primary uppercase tracking-wider mb-2">
                Our Operating Philosophy
              </span>
              <h2 className="font-bold text-2xl sm:text-3xl text-on-surface tracking-tight mb-4">
                Practical Craftsmanship Grounded in Integrity
              </h2>
              <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed mb-4">
                CurrentCare was established to provide residents in our Dallas–Fort Worth service cities with a dependable, transparent trade repair resource. We center our business on realistic expectations, precise scoping, and straightforward communication.
              </p>
              <p className="text-sm sm:text-base text-on-surface-variant leading-relaxed">
                By focusing on core electrical, plumbing, and minor household repairs, we maintain dedicated attention to each project we accept.
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="bg-surface-container-low p-6 sm:p-7 rounded-2xl border border-outline-variant/60 flex flex-col gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-surface-container flex items-center justify-center text-primary">
                    <Users className="w-[22px] h-[22px]" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-on-surface">
                      Our Local Trades Crew
                    </h3>
                    <span className="text-xs text-on-surface-variant font-medium">
                      Dallas–Fort Worth Metroplex
                    </span>
                  </div>
                </div>
                <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                  CurrentCare is powered by a cohesive, dedicated local trade crew committed to honest communication, practical problem-solving, and dependable trade work. Every technician on our team works under direct trade guidelines to ensure consistent repair standards.
                </p>
                <div className="pt-2 border-t border-outline-variant/40 flex items-center gap-2 text-xs font-semibold text-primary">
                  <BadgeCheck
                    className="w-4 h-4 shrink-0"
                    aria-hidden="true"
                  />
                  <span>
                    Serving Dallas, Fort Worth, Arlington, Plano, Irving, Frisco &amp; Richardson, TX
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FAQ Section with Non-glitch Grid Transitions */}
      <section
        id="faq"
        className="w-full py-16 md:py-20 bg-surface-container-low scroll-mt-24 border-b border-outline-variant/40"
      >
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <span className="text-xs font-semibold text-primary uppercase tracking-wider mb-2 block">
              Clear Answers
            </span>
            <h2 className="font-bold text-2xl sm:text-3xl text-on-surface tracking-tight mb-3">
              Frequently Asked Questions
            </h2>
            <p className="text-sm sm:text-base text-on-surface-variant">
              Essential information regarding our service boundaries, appointment confirmation, and policies.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {FAQ_ITEMS.map((faq) => {
              const isOpen = openFaqId === faq.id;
              return (
                <div
                  key={faq.id}
                  className="bg-surface-container-lowest rounded-xl overflow-hidden shadow-xs border border-outline-variant/60"
                >
                  <button
                    type="button"
                    aria-controls={faq.id}
                    aria-expanded={isOpen}
                    onClick={() => toggleFaq(faq.id)}
                    className="faq-btn w-full p-5 text-left flex items-center justify-between gap-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 transition-colors duration-150 hover:bg-surface-container-low/40 active:scale-[0.99]"
                  >
                    <span className="text-sm sm:text-base font-semibold text-on-surface">
                      {faq.question}
                    </span>
                    <ChevronDown
                      className={`w-[22px] h-[22px] text-primary transition-transform duration-200 shrink-0 ${
                        isOpen ? 'rotate-180' : 'rotate-0'
                      }`}
                      aria-hidden="true"
                    />
                  </button>
                  <div
                    id={faq.id}
                    aria-hidden={!isOpen}
                    className={`accordion-grid-row border-t ${
                      isOpen ? 'open border-outline-variant/40' : 'border-transparent'
                    }`}
                  >
                    <div className="accordion-content-inner p-5">
                      <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
                        {faq.answer}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom Direct Intake Banner on Homepage */}
      <section className="w-full py-16 bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-primary-container text-on-primary rounded-3xl p-8 sm:p-12 relative overflow-hidden shadow-md">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-8 flex flex-col">
                <span className="inline-flex items-center gap-1.5 text-xs text-primary-fixed uppercase font-bold tracking-wider mb-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary-fixed" />
                  Service Intake Channel
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold tracking-tight mb-3">
                  Ready to Discuss Your Home Repair?
                </h2>
                <p className="text-sm sm:text-base text-primary-fixed leading-relaxed max-w-xl">
                  Our online Service Request page is the primary inquiry channel for scheduling and quote discussions across our 7 DFW cities.
                </p>
              </div>
              <div className="lg:col-span-4 flex justify-start lg:justify-end">
                <button
                  type="button"
                  onClick={() => onNavigate('service-request')}
                  className="inline-flex items-center justify-center text-sm font-semibold bg-surface-container-lowest text-primary px-8 py-3.5 rounded-xl hover:bg-surface-container transition-all duration-150 shadow-md active:scale-[0.98] focus:outline-none focus-visible:ring-2 focus-visible:ring-on-primary focus-visible:ring-offset-2"
                >
                  Open Service Request Form
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
