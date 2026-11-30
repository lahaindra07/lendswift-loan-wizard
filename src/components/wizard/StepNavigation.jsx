import { useWizard } from './WizardContext';

/**
 * Shared accessible navigation footer for wizard steps.
 */
function StepNavigation({
  onBack,
  nextLabel,
  isNextDisabled = false,
  isSubmitting = false,
}) {
  const {
    currentStepIndex,
    goToPrevStep,
    returnToReview,
  } = useWizard();

  const showBack = currentStepIndex > 0 || returnToReview;
  const resolvedNextLabel = nextLabel
    || (returnToReview ? 'Save & Return to Review' : 'Save & Continue');

  const handleBack = () => {
    if (onBack) {
      onBack();
      return;
    }
    goToPrevStep();
  };

  return (
    <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        {showBack ? (
          <button
            type="button"
            onClick={handleBack}
            disabled={isSubmitting}
            className="min-h-touch w-full rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-primary disabled:opacity-50 sm:w-auto"
          >
            {returnToReview ? 'Cancel Edit' : 'Previous'}
          </button>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={isNextDisabled || isSubmitting}
        className="min-h-touch w-full rounded-lg bg-brand-primary px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-primaryDark focus:outline-none focus:ring-2 focus:ring-brand-primary focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
      >
        {resolvedNextLabel}
      </button>
    </div>
  );
}

export default StepNavigation;
