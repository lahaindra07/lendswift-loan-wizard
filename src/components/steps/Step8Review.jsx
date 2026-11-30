import { useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Checkbox } from '../common';
import { useWizard } from '../wizard/WizardContext';
import { createStepSchema } from '../../schemas/schemaFactory';
import { isCoApplicantStepActive } from '../../schemas/step6Schema';
import { getRequiredDocuments, hasUploadedDocument } from '../../schemas/step7Schema';
import { getCombinedIncomeMetrics } from '../../schemas/step8Schema';
import { calculateLoanSummary, formatIndianCurrency } from '../../utils/emiCalculator';
import PreApprovalSummaryCard from './PreApprovalSummaryCard';
import SubmissionSuccessModal from './SubmissionSuccessModal';

function generateApplicationUuid() {
  if (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function') {
    return globalThis.crypto.randomUUID();
  }
  return `LS-${Date.now()}-${Math.random().toString(36).slice(2, 10).toUpperCase()}`;
}

function ReviewSection({
  title,
  stepId,
  onEdit,
  items,
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4">
      <div className="mb-3 flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
        <h3 className="text-sm font-bold text-slate-900">{title}</h3>
        <button
          type="button"
          onClick={() => onEdit(stepId)}
          className="min-h-touch rounded-md px-3 text-xs font-semibold text-brand-primary hover:bg-brand-primaryLight focus:outline-none focus:ring-2 focus:ring-brand-primary"
        >
          Edit
        </button>
      </div>
      <dl className="grid grid-cols-1 gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        {items.map(([label, val]) => (
          <div key={label} className="flex flex-col">
            <dt className="text-xs text-slate-500">{label}</dt>
            <dd className="font-medium text-slate-900">{val || '—'}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function maskEnding(str) {
  const val = String(str || '');
  return val.length > 4 ? `${'•'.repeat(val.length - 4)}${val.slice(-4)}` : val;
}

function Step8Review() {
  const {
    formData,
    goToStep,
    goToPrevStep,
    completeSubmission,
    resetWizard,
  } = useWizard();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [referenceId, setReferenceId] = useState('');
  const submitLockRef = useRef(false);

  const { primaryMonthlyIncome, coApplicantMonthlyIncome } = useMemo(
    () => getCombinedIncomeMetrics(formData),
    [formData],
  );

  const summary = useMemo(
    () => calculateLoanSummary({
      loanType: formData.loanType,
      loanAmount: formData.loanAmount,
      tenureMonths: formData.loanTenure,
      monthlyIncome: primaryMonthlyIncome,
      coApplicantIncome: coApplicantMonthlyIncome,
    }),
    [formData, primaryMonthlyIncome, coApplicantMonthlyIncome],
  );

  const checklist = useMemo(() => getRequiredDocuments(formData), [formData]);
  const allMandatoryDocsReady = checklist.every(
    (doc) => !doc.required || hasUploadedDocument(formData.documents?.[doc.id]),
  );
  const hasSignature = Boolean(formData.applicantSignature);

  const schema = useMemo(() => createStepSchema('review', formData), [formData]);
  const {
    register,
    watch,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      consentAccuracy: Boolean(formData.consentAccuracy),
      consentCreditCheck: Boolean(formData.consentCreditCheck),
      consentTerms: Boolean(formData.consentTerms),
      consentCommunication: Boolean(formData.consentCommunication),
      consentHighEmi: Boolean(formData.consentHighEmi),
    },
  });

  const consentsComplete = watch('consentAccuracy')
    && watch('consentCreditCheck')
    && watch('consentTerms')
    && watch('consentCommunication')
    && (!summary.isHighEmiRatio || watch('consentHighEmi'));

  const handleEditJump = (stepId) => {
    goToStep(stepId, { fromReview: true });
  };

  const handleDownloadSummary = () => {
    const content = JSON.stringify({
      applicationReferenceId: referenceId,
      submittedAt: new Date().toISOString(),
      applicant: formData.fullName,
      loanSummary: summary,
    }, null, 2);
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `LendSwift-Application-${referenceId}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const onSubmit = () => {
    if (submitLockRef.current || !allMandatoryDocsReady || !hasSignature) {
      return;
    }
    submitLockRef.current = true;
    setIsSubmitting(true);
    const generatedId = generateApplicationUuid();
    setReferenceId(generatedId);
    completeSubmission();
    setIsSubmitting(false);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="mb-6">
        <h2 tabIndex={-1} className="text-xl font-bold text-slate-900 focus:outline-none">
          Step 8: Review, Consent &amp; Pre-Approval Summary
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Review your details, Key Fact Statement, and RBI disclosures before submitting.
        </p>
      </div>

      <div className="space-y-5">
        <PreApprovalSummaryCard summary={summary} />

        <ReviewSection
          title="1. Loan Details"
          stepId="loanType"
          onEdit={handleEditJump}
          items={[
            ['Loan Type', `${formData.loanType} Loan`],
            ['Loan Amount', formatIndianCurrency(formData.loanAmount)],
            ['Tenure', `${formData.loanTenure} months`],
            ['Purpose', formData.loanPurpose],
          ]}
        />

        <ReviewSection
          title="2. Personal Information"
          stepId="personal"
          onEdit={handleEditJump}
          items={[
            ['Full Name', formData.fullName],
            ['Date of Birth', formData.dateOfBirth],
            ['Email', formData.email],
            ['Mobile', formData.mobileNumber],
          ]}
        />

        <ReviewSection
          title="3. Identity Verification (KYC)"
          stepId="kyc"
          onEdit={handleEditJump}
          items={[
            ['PAN Number', maskEnding(formData.panNumber)],
            ['Aadhaar Number', maskEnding(formData.aadhaarNumber)],
          ]}
        />

        <ReviewSection
          title="4. Address Details"
          stepId="address"
          onEdit={handleEditJump}
          items={[
            ['Current Address', `${formData.currentAddressLine1}, ${formData.currentCity}, ${formData.currentState} - ${formData.currentPinCode}`],
            ['Residence Type', formData.residenceType],
          ]}
        />

        <ReviewSection
          title="5. Employment & Income"
          stepId="employment"
          onEdit={handleEditJump}
          items={[
            ['Employment Type', formData.employmentType],
            ['Combined Monthly Income', formatIndianCurrency(summary.combinedMonthlyIncome)],
          ]}
        />

        {isCoApplicantStepActive(formData) ? (
          <ReviewSection
            title="6. Co-Applicant & Guarantor"
            stepId="coApplicant"
            onEdit={handleEditJump}
            items={[
              ['Co-Applicant Name', formData.coApplicantName],
              ['Relationship', formData.coApplicantRelationship],
              ['Co-Applicant Income', formatIndianCurrency(formData.coApplicantMonthlyIncome)],
            ]}
          />
        ) : null}

        <ReviewSection
          title="7. Documents & E-Signature"
          stepId="documents"
          onEdit={handleEditJump}
          items={[
            ['Documents Status', allMandatoryDocsReady ? 'All mandatory documents attached' : 'Missing mandatory documents'],
            ['E-Signature', hasSignature ? 'Captured' : 'Missing'],
          ]}
        />

        {hasSignature ? (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <p className="mb-2 text-xs font-bold uppercase text-slate-600">
              Applicant E-Signature Preview
            </p>
            <img
              data-testid="review-signature-preview"
              src={formData.applicantSignature}
              alt="Applicant e-signature"
              className="max-h-28 rounded border border-slate-200 bg-white p-2"
            />
          </div>
        ) : null}

        <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700">
          <h3 className="text-sm font-bold text-slate-900">
            RBI Key Fact Statement (KFS) &amp; Grievance Disclosures
          </h3>
          <p>
            <strong>Cooling-Off Period:</strong>
            {' '}
            3-day cooling-off period from disbursal to exit by repaying principal and APR.
          </p>
          <p>
            <strong>Nodal Grievance Officer:</strong>
            {' '}
            grievance@lendswift.in | 1800-103-5363 | Escalate after 30 days via cms.rbi.org.in.
          </p>
        </div>

        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4">
          <Checkbox
            id="consentAccuracy"
            required
            label="1. I confirm that all information and documents submitted are true, accurate, and complete."
            error={errors.consentAccuracy?.message}
            {...register('consentAccuracy')}
          />
          <Checkbox
            id="consentCreditCheck"
            required
            label="2. I authorize LendSwift NBFC to fetch my credit report from CIBIL / Equifax / Experian."
            error={errors.consentCreditCheck?.message}
            {...register('consentCreditCheck')}
          />
          <Checkbox
            id="consentTerms"
            required
            label="3. I have read and agree to the Key Fact Statement (KFS), Privacy Policy, and Loan Terms & Conditions."
            error={errors.consentTerms?.message}
            {...register('consentTerms')}
          />
          <Checkbox
            id="consentCommunication"
            required
            label="4. I consent to receive loan updates via SMS, Email, WhatsApp, and phone calls."
            error={errors.consentCommunication?.message}
            {...register('consentCommunication')}
          />
          {summary.isHighEmiRatio ? (
            <Checkbox
              id="consentHighEmi"
              required
              label="I acknowledge the high EMI-to-income affordability warning (> 50% of combined income) and wish to proceed."
              error={errors.consentHighEmi?.message}
              {...register('consentHighEmi')}
            />
          ) : null}
        </div>
      </div>

      <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <button
          type="button"
          onClick={goToPrevStep}
          disabled={isSubmitting}
          className="min-h-touch rounded-lg border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-brand-primary"
        >
          Previous
        </button>

        <button
          type="submit"
          disabled={
            !consentsComplete
            || !allMandatoryDocsReady
            || !hasSignature
            || isSubmitting
            || Boolean(referenceId)
          }
          className="min-h-touch rounded-lg bg-brand-accent px-6 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-brand-accentDark focus:outline-none focus:ring-2 focus:ring-brand-accent focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isSubmitting ? 'Submitting...' : 'Submit Application'}
        </button>
      </div>

      <SubmissionSuccessModal
        referenceId={referenceId}
        onDownloadSummary={handleDownloadSummary}
        onStartNew={() => {
          setReferenceId('');
          submitLockRef.current = false;
          resetWizard();
        }}
      />
    </form>
  );
}

export default Step8Review;
