import { Suspense, useEffect, useRef } from 'react';
import ProgressIndicator from './ProgressIndicator';
import { getStepComponent } from './stepRegistry';
import { useWizard } from './WizardContext';

function StepLoadingFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[260px] flex-col items-center justify-center gap-3 p-8"
    >
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-brand-primary border-t-transparent" />
      <p className="text-sm font-medium text-slate-600">
        Loading application step...
      </p>
    </div>
  );
}

/**
 * Main LendSwift Wizard shell with Step Registry rendering, draft recovery prompt,
 * auto-save toast, and automatic step focus management.
 */
function WizardContainer() {
  const {
    currentStep,
    currentStepId,
    toastMessage,
    pendingDraft,
    persistenceNotice,
    dismissNotice,
    resumeDraftApplication,
    discardDraftApplication,
    returnToReview,
  } = useWizard();

  const stepSectionRef = useRef(null);
  const previousStepIdRef = useRef(null);

  useEffect(() => {
    if (previousStepIdRef.current === null) {
      previousStepIdRef.current = currentStepId;
      return undefined;
    }

    if (previousStepIdRef.current === currentStepId) {
      return undefined;
    }
    previousStepIdRef.current = currentStepId;

    const timer = setTimeout(() => {
      const container = stepSectionRef.current;
      if (!container) {
        return;
      }

      const firstInput = container.querySelector(
        'input:not([type="hidden"]):not(:disabled), select:not(:disabled), textarea:not(:disabled)',
      );
      if (firstInput && typeof firstInput.focus === 'function') {
        firstInput.focus();
        return;
      }

      const heading = container.querySelector('h2, h1');
      if (heading && typeof heading.focus === 'function') {
        heading.focus();
      }
    }, 50);

    return () => clearTimeout(timer);
  }, [currentStepId]);

  const ActiveStepComponent = getStepComponent(currentStepId);

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-brand-primary text-white shadow-sm">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xl font-extrabold tracking-tight">LendSwift</span>
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs font-semibold">
                RBI-Regulated NBFC
              </span>
            </div>
            <p className="mt-0.5 text-xs text-blue-100">
              Fast, transparent digital lending with 256-bit encrypted drafts
            </p>
          </div>

          <div aria-live="polite" className="min-h-[28px]">
            {toastMessage ? (
              <span
                data-testid="autosave-toast"
                className="inline-flex items-center gap-1.5 rounded-full bg-brand-accent px-3 py-1 text-xs font-semibold text-white shadow"
              >
                {toastMessage}
              </span>
            ) : null}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-3 py-6 sm:px-6">
        {persistenceNotice ? (
          <div
            role="status"
            aria-live="polite"
            className="mb-4 flex items-center justify-between gap-3 rounded-lg border border-brand-warning bg-brand-warningLight px-4 py-3 text-sm text-slate-900"
          >
            <span>{persistenceNotice}</span>
            <button
              type="button"
              onClick={dismissNotice}
              className="min-h-touch min-w-touch shrink-0 rounded-md px-3 text-xs font-semibold text-brand-primary underline"
            >
              Dismiss
            </button>
          </div>
        ) : null}

        {pendingDraft ? (
          <div
            data-testid="draft-resume-banner"
            role="region"
            aria-label="Saved application draft"
            className="mb-6 rounded-xl border-2 border-brand-primary bg-brand-primaryLight p-4 shadow-sm"
          >
            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div>
                <h2 className="text-base font-bold text-brand-primary">
                  Saved Application Found
                </h2>
                <p className="mt-0.5 text-sm text-slate-700">
                  You have a saved application for
                  {' '}
                  <strong>
                    {pendingDraft.loanType}
                    {' '}
                    Loan
                  </strong>
                  . Resume or Start Fresh?
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={resumeDraftApplication}
                  className="min-h-touch rounded-lg bg-brand-primary px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-brand-primaryDark focus:outline-none focus:ring-2 focus:ring-brand-primary"
                >
                  Resume
                </button>
                <button
                  type="button"
                  onClick={discardDraftApplication}
                  className="min-h-touch rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-primary"
                >
                  Start Fresh
                </button>
              </div>
            </div>
          </div>
        ) : null}

        {returnToReview ? (
          <div className="mb-4 rounded-lg border border-brand-primary/30 bg-brand-primaryLight px-4 py-2.5 text-xs font-medium text-brand-primary">
            Editing section from Review. Save changes to return directly to the Review summary.
          </div>
        ) : null}

        <ProgressIndicator />

        <section
          ref={stepSectionRef}
          aria-label={currentStep?.title || 'Application step'}
          className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6"
        >
          <Suspense fallback={<StepLoadingFallback />}>
            {ActiveStepComponent ? <ActiveStepComponent /> : null}
          </Suspense>
        </section>
      </main>
    </div>
  );
}

export default WizardContainer;
