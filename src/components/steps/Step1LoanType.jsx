import { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  CurrencyInput,
  Input,
  RadioGroup,
  Select,
} from '../common';
import StepNavigation from '../wizard/StepNavigation';
import { useWizard } from '../wizard/WizardContext';
import {
  createStepSchema,
  getMaxTenureForApplicant,
} from '../../schemas/schemaFactory';
import {
  LOAN_LIMITS,
  LOAN_PURPOSES,
} from '../../schemas/step1Schema';
import {
  calculateEMI,
  formatIndianCurrency,
  INTEREST_RATES,
} from '../../utils/emiCalculator';

const LOAN_TYPE_OPTIONS = [
  {
    value: 'Personal',
    label: 'Personal Loan',
    description: '₹50,000 – ₹10,00,000 • 10.5% p.a.',
  },
  {
    value: 'Home',
    label: 'Home Loan',
    description: '₹50,000 – ₹1,00,00,000 • 8.5% p.a.',
  },
  {
    value: 'Business',
    label: 'Business Loan',
    description: '₹50,000 – ₹50,00,000 • 14.0% p.a.',
  },
];

const TENURE_PRESETS = {
  Personal: [12, 18, 24, 36, 48, 60],
  Home: [60, 84, 120, 180, 240, 300, 360],
  Business: [12, 24, 36, 48, 60, 84, 120],
};

function buildTenureOptions(loanType, dateOfBirth) {
  const limits = LOAN_LIMITS[loanType] || LOAN_LIMITS.Personal;
  const maxAllowed = getMaxTenureForApplicant(loanType, dateOfBirth);
  const base = TENURE_PRESETS[loanType] || TENURE_PRESETS.Personal;
  const filtered = base.filter((months) => months <= maxAllowed);

  if (filtered.length === 0 && maxAllowed >= limits.minTenure) {
    filtered.push(maxAllowed);
  } else if (
    maxAllowed >= limits.minTenure
    && !filtered.includes(maxAllowed)
    && maxAllowed < limits.maxTenure
  ) {
    filtered.push(maxAllowed);
  }

  return filtered.map((months) => ({
    value: months,
    label: `${months} months (${(months / 12).toFixed(months % 12 === 0 ? 0 : 1)} yrs)`,
  }));
}

function Step1LoanType() {
  const { formData, updateFormData, goToNextStep } = useWizard();

  const schema = useMemo(
    () => createStepSchema('loanType', formData),
    [formData],
  );

  const {
    control,
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    mode: 'onBlur',
    defaultValues: {
      loanType: formData.loanType || 'Personal',
      loanAmount: formData.loanAmount ?? '',
      loanTenure: formData.loanTenure || 24,
      loanPurpose: formData.loanPurpose || '',
      referralCode: formData.referralCode || '',
    },
  });

  const watchedLoanType = watch('loanType');
  const watchedAmount = watch('loanAmount');
  const watchedTenure = watch('loanTenure');

  const limits = LOAN_LIMITS[watchedLoanType] || LOAN_LIMITS.Personal;
  const effectiveMaxTenure = getMaxTenureForApplicant(
    watchedLoanType,
    formData.dateOfBirth,
  );
  const tenureOptions = useMemo(
    () => buildTenureOptions(watchedLoanType, formData.dateOfBirth),
    [watchedLoanType, formData.dateOfBirth],
  );

  const purposeOptions = useMemo(
    () => (LOAN_PURPOSES[watchedLoanType] || []).map((p) => ({ value: p, label: p })),
    [watchedLoanType],
  );

  useEffect(() => {
    if (watchedLoanType !== formData.loanType) {
      updateFormData({ loanType: watchedLoanType });
      const validPurposes = LOAN_PURPOSES[watchedLoanType] || [];
      if (!validPurposes.includes(watch('loanPurpose'))) {
        setValue('loanPurpose', '');
      }
      const nextLimits = LOAN_LIMITS[watchedLoanType];
      const currentTenure = Number(watch('loanTenure'));
      if (currentTenure < nextLimits.minTenure || currentTenure > nextLimits.maxTenure) {
        setValue('loanTenure', nextLimits.minTenure);
      }
    }
  }, [watchedLoanType, formData.loanType, updateFormData, setValue, watch]);

  const indicativeEmi = calculateEMI(
    Number(watchedAmount || 0),
    INTEREST_RATES[watchedLoanType] || 10.5,
    Number(watchedTenure || 0),
  );

  const onSubmit = (data) => {
    goToNextStep(data);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="mb-6">
        <h2 tabIndex={-1} className="text-xl font-bold text-slate-900 focus:outline-none">
          Step 1: Loan Type &amp; Basic Information
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Choose your loan product, desired amount, and repayment tenure.
        </p>
      </div>

      <div className="space-y-5">
        <Controller
          name="loanType"
          control={control}
          render={({ field }) => (
            <RadioGroup
              label="Loan Type"
              name="loanType"
              required
              options={LOAN_TYPE_OPTIONS}
              value={field.value}
              onChange={(event) => field.onChange(event.target.value)}
              onBlur={field.onBlur}
              error={errors.loanType?.message}
            />
          )}
        />

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Controller
            name="loanAmount"
            control={control}
            render={({ field }) => (
              <CurrencyInput
                id="loanAmount"
                label="Loan Amount (INR)"
                required
                placeholder="5,00,000"
                value={field.value}
                onChange={(val) => {
                  field.onChange(val);
                  updateFormData({ loanAmount: val });
                }}
                onBlur={field.onBlur}
                helpText={`Allowed: ₹50,000 to ${formatIndianCurrency(limits.maxAmount)}`}
                error={errors.loanAmount?.message}
              />
            )}
          />

          <Select
            id="loanTenure"
            label="Loan Tenure (Months)"
            required
            options={tenureOptions}
            placeholder="Select tenure"
            helpText={
              effectiveMaxTenure < limits.maxTenure
                ? `Capped at ${effectiveMaxTenure} months (Age + Tenure ≤ 65 yrs)`
                : `Range: ${limits.minTenure}–${limits.maxTenure} months`
            }
            error={errors.loanTenure?.message}
            {...register('loanTenure')}
          />
        </div>

        {indicativeEmi > 0 ? (
          <div className="rounded-lg border border-brand-primary/20 bg-brand-primaryLight/60 px-4 py-3 text-sm text-slate-800">
            Estimated Monthly EMI at
            {' '}
            <strong>
              {INTEREST_RATES[watchedLoanType]}
              % p.a.
            </strong>
            :
            {' '}
            <strong className="text-brand-primary">
              {formatIndianCurrency(indicativeEmi)}
              /month
            </strong>
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Select
            id="loanPurpose"
            label="Loan Purpose"
            required
            options={purposeOptions}
            placeholder="Select purpose"
            error={errors.loanPurpose?.message}
            {...register('loanPurpose')}
          />

          <Input id="referralCode" error={errors.referralCode?.message}>
            <Input.Label>Referral Code (Optional)</Input.Label>
            <Input.Field
              placeholder="e.g. SWIFT2026"
              maxLength={10}
              {...register('referralCode')}
            />
            <Input.HelpText>Alphanumeric, 6–10 characters if applicable</Input.HelpText>
            <Input.Error />
          </Input>
        </div>
      </div>

      <StepNavigation />
    </form>
  );
}

export default Step1LoanType;
