/**
 * Accessible modal displaying application UUID reference and downloadable JSON receipt.
 */
function SubmissionSuccessModal({
  referenceId,
  onDownloadSummary,
  onStartNew,
}) {
  if (!referenceId) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="submission-success-title"
      data-testid="submission-success-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-accentLight text-xl font-bold text-brand-accentDark">
          ✓
        </div>
        <h3
          id="submission-success-title"
          className="mt-3 text-center text-xl font-extrabold text-slate-900"
        >
          Application Submitted!
        </h3>
        <p className="mt-2 text-center text-sm text-slate-600">
          Your LendSwift loan application has been received. Save your reference number below:
        </p>
        <p
          data-testid="application-reference-id"
          className="mt-3 rounded-lg bg-slate-100 px-3 py-2 text-center font-mono text-sm font-bold text-brand-primary"
        >
          {referenceId}
        </p>
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onDownloadSummary}
            className="min-h-touch flex-1 rounded-lg bg-brand-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-primaryDark"
          >
            Download Summary
          </button>
          <button
            type="button"
            onClick={onStartNew}
            className="min-h-touch flex-1 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            New Application
          </button>
        </div>
      </div>
    </div>
  );
}

export default SubmissionSuccessModal;
