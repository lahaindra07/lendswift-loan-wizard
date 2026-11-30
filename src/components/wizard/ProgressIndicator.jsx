import { useWizard } from './WizardContext';

/**
 * WCAG 2.1 AA responsive progress indicator supporting 320px mobile and desktop viewports.
 */
function ProgressIndicator() {
  const {
    activeSteps,
    currentStepId,
    currentStepIndex,
    completedStepIds,
    goToStep,
    isSubmitted,
  } = useWizard();

  const totalSteps = activeSteps.length;
  const currentPosition = currentStepIndex + 1;
  const progressPercent = Math.round((currentPosition / totalSteps) * 100);
  const currentStep = activeSteps[currentStepIndex];

  return (
    <nav aria-label="Loan application progress" className="mb-6">
      {/* Mobile-first compact progress bar (320px+) */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:hidden">
        <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
          <span>
            Step
            {' '}
            {currentPosition}
            {' '}
            of
            {' '}
            {totalSteps}
          </span>
          <span className="text-brand-primary">
            {progressPercent}
            %
          </span>
        </div>
        <p className="mt-1 text-sm font-bold text-slate-900">
          {currentStep?.title}
        </p>
        <div
          role="progressbar"
          aria-valuenow={progressPercent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label={`Application progress: ${progressPercent}%`}
          className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-200"
        >
          <div
            className="h-full rounded-full bg-brand-primary transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Desktop horizontal stepper */}
      <ol className="hidden items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:flex">
        {activeSteps.map((step, index) => {
          const isCurrent = step.id === currentStepId;
          const isCompleted = completedStepIds.includes(step.id);
          const canNavigate = !isSubmitted && (isCompleted || index < currentStepIndex);

          return (
            <li
              key={step.id}
              className="flex flex-1 flex-col items-center text-center"
            >
              <button
                type="button"
                disabled={!canNavigate}
                onClick={() => {
                  if (canNavigate) {
                    goToStep(step.id);
                  }
                }}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={`Step ${index + 1}: ${step.title}${
                  isCompleted ? ' (Completed)' : ''
                }`}
                className={`min-h-touch min-w-touch flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm font-bold transition-colors focus:outline-none focus:ring-2 focus:ring-brand-primary ${
                  isCurrent
                    ? 'border-brand-primary bg-brand-primary text-white'
                    : ''
                } ${
                  !isCurrent && isCompleted
                    ? 'border-brand-accent bg-brand-accent text-white hover:bg-brand-accentDark'
                    : ''
                } ${
                  !isCurrent && !isCompleted
                    ? 'border-slate-300 bg-slate-50 text-slate-500'
                    : ''
                } ${!canNavigate && !isCurrent ? 'cursor-default' : 'cursor-pointer'}`}
              >
                {isCompleted && !isCurrent ? (
                  <svg
                    aria-hidden="true"
                    className="h-5 w-5"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                      clipRule="evenodd"
                    />
                  </svg>
                ) : (
                  index + 1
                )}
              </button>
              <span
                className={`mt-1.5 text-xs font-medium ${
                  isCurrent ? 'font-bold text-brand-primary' : 'text-slate-600'
                }`}
              >
                {step.shortTitle}
              </span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

export default ProgressIndicator;
