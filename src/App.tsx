/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useState } from 'react';
import Footer from './components/Footer';
import Header from './components/Header';
import HomePage from './components/HomePage';
import ServiceRequestPage from './components/ServiceRequestPage';
import type {
  HomeSectionId,
  PageView,
  ServiceCategory,
} from './types/currentcare';

export default function App() {
  const [activeView, setActiveView] = useState<PageView>('home');
  const [prefilledCategory, setPrefilledCategory] = useState<
    ServiceCategory | ''
  >('');
  const [prefillNonce, setPrefillNonce] = useState(0);

  const getScrollBehavior = (): ScrollBehavior => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return 'auto';
    }
    return 'smooth';
  };

  const handleNavigate = useCallback(
    (view: PageView, sectionId?: HomeSectionId) => {
      setActiveView(view);
      const behavior = getScrollBehavior();

      if (view === 'home' && sectionId) {
        window.requestAnimationFrame(() => {
          const target = document.getElementById(sectionId);
          if (target) {
            target.scrollIntoView({ behavior, block: 'start' });
          }
        });
        return;
      }

      window.scrollTo({ top: 0, behavior });
    },
    []
  );

  const handlePrefillRequest = useCallback((category: ServiceCategory) => {
    setPrefilledCategory(category);
    setPrefillNonce((prev) => prev + 1);
    setActiveView('service-request');
    const behavior = getScrollBehavior();

    window.requestAnimationFrame(() => {
      const formEl = document.getElementById('intake-form');
      if (formEl) {
        formEl.scrollIntoView({ behavior, block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior });
      }
    });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      <Header activeView={activeView} onNavigate={handleNavigate} />

      <main role="main" className="pt-20 flex-1">
        <HomePage
          isActive={activeView === 'home'}
          onNavigate={handleNavigate}
          onPrefillRequest={handlePrefillRequest}
        />
        <ServiceRequestPage
          isActive={activeView === 'service-request'}
          prefilledCategory={prefilledCategory}
          prefillNonce={prefillNonce}
          onNavigate={handleNavigate}
        />
      </main>

      <Footer onNavigate={handleNavigate} />
    </div>
  );
}
