import { formatIndianCurrency } from '../../utils/emiCalculator';

/**
 * Displays LendSwift pre-approval EMI breakdown, processing fee, and affordability alert.
 */
function PreApprovalSummaryCard({ summary }) {
  return (
    <div
      data-testid="pre-approval-card"
      className="rounded-xl border-2 border-brand-primary bg-brand-primaryLight/40 p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-brand-primary/20 pb-3">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand-primary">
            Indicative Pre-Approval Offer
          </span>
          <h3 className="text-lg font-extrabold text-slate-900">
            {summary.loanType}
            {' '}
            Loan Summary
          </h3>
        </div>
        <span className="rounded-full bg-brand-primary px-3 py-1 text-xs font-bold text-white">
          {summary.annualInterestRate}
          % p.a.
        </span>
      </div>

      <dl className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-lg bg-white p-3 shadow-sm">
          <dt className="text-xs font-medium text-slate-500">Loan Amount</dt>
          <dd className="mt-1 text-base font-bold text-slate-900">
            {formatIndianCurrency(summary.loanAmount)}
          </dd>
        </div>

        <div className="rounded-lg bg-white p-3 shadow-sm">
          <dt className="text-xs font-medium text-slate-500">Estimated Monthly EMI</dt>
          <dd
            data-testid="summary-monthly-emi"
            className="mt-1 text-base font-extrabold text-brand-primary"
          >
            {formatIndianCurrency(summary.monthlyEmi)}
            /mo
          </dd>
        </div>

        <div className="rounded-lg bg-white p-3 shadow-sm">
          <dt className="text-xs font-medium text-slate-500">Loan Tenure</dt>
          <dd className="mt-1 text-base font-bold text-slate-900">
            {summary.tenureMonths}
            {' '}
            months
          </dd>
        </div>

        <div className="rounded-lg bg-white p-3 shadow-sm">
          <dt className="text-xs font-medium text-slate-500">Total Cost of Borrowing (Interest)</dt>
          <dd className="mt-1 text-base font-bold text-slate-900">
            {formatIndianCurrency(summary.totalInterestCost)}
          </dd>
        </div>

        <div className="rounded-lg bg-white p-3 shadow-sm">
          <dt className="text-xs font-medium text-slate-500">Processing Fee (1% clamped)</dt>
          <dd className="mt-1 text-base font-bold text-slate-900">
            {formatIndianCurrency(summary.processingFee)}
          </dd>
        </div>

        <div className="rounded-lg bg-white p-3 shadow-sm">
          <dt className="text-xs font-medium text-slate-500">Total Repayment Amount</dt>
          <dd className="mt-1 text-base font-bold text-slate-900">
            {formatIndianCurrency(summary.totalPayable)}
          </dd>
        </div>
      </dl>

      {summary.isHighEmiRatio ? (
        <div
          role="alert"
          data-testid="high-emi-warning"
          className="mt-4 rounded-lg border border-brand-warning bg-brand-warningLight p-3.5 text-sm text-slate-900"
        >
          <strong>Affordability Notice:</strong>
          {' '}
          Your estimated monthly EMI (
          {formatIndianCurrency(summary.monthlyEmi)}
          ) exceeds 50% of combined monthly income (
          {formatIndianCurrency(summary.combinedMonthlyIncome)}
          ). Please confirm you are comfortable with this obligation below.
        </div>
      ) : null}
    </div>
  );
}

export default PreApprovalSummaryCard;
