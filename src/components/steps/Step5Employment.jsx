import { useMemo } from 'react';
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
import OfficeAddressSection from './OfficeAddressSection';
import { usePinCodeLookup } from '../../hooks/usePinCodeLookup';
import { createStepSchema } from '../../schemas/schemaFactory';
import {
  BUSINESS_TYPES,
  getPurgedEmploymentFields,
  POPULAR_COMPANIES,
} from '../../schemas/step5Schema';

function Step5Employment() {
  const { formData, updateFormData, goToNextStep } = useWizard();
  const { lookupPinCode, statesList } = usePinCodeLookup();
  const isBusinessLoan = formData.loanType === 'Business';

  const employmentOptions = useMemo(() => ([
    {
      value: 'Salaried',
      label: 'Salaried',
      description: 'Full-time employee with monthly payslips',
      disabled: isBusinessLoan,
    },
    {
      value: 'Self-Employed',
      label: 'Self-Employed',
      description: 'Freelancer, doctor, CA, consultant',
    },
    {
      value: 'Business Owner',
      label: 'Business Owner',
      description: 'Registered proprietor, firm, or company',
    },
  ]), [isBusinessLoan]);

  const schema = useMemo(() => createStepSchema('employment', formData), [formData]);

  const {
    control,
    register,
    watch,
    setValue,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    mode: 'onBlur',
    defaultValues: {
      employmentType: formData.employmentType || (isBusinessLoan ? 'Business Owner' : 'Salaried'),
      yearsOfExperience: formData.yearsOfExperience ?? '',
      companyName: formData.companyName || '',
      designation: formData.designation || '',
      monthlyNetSalary: formData.monthlyNetSalary ?? '',
      businessName: formData.businessName || '',
      businessType: formData.businessType || '',
      annualTurnover: formData.annualTurnover ?? '',
      yearsInBusiness: formData.yearsInBusiness ?? '',
      monthlyIncome: formData.monthlyIncome ?? '',
      gstNumber: formData.gstNumber || '',
      businessAddressLine1: formData.businessAddressLine1 || '',
      businessAddressLine2: formData.businessAddressLine2 || '',
      businessPinCode: formData.businessPinCode || '',
      businessCity: formData.businessCity || '',
      businessState: formData.businessState || '',
    },
  });

  const watchedEmploymentType = watch('employmentType');
  const isBusinessOrSelfEmployed = watchedEmploymentType === 'Self-Employed'
    || watchedEmploymentType === 'Business Owner';

  const handleEmploymentSwitch = (nextType) => {
    const purged = getPurgedEmploymentFields(nextType);
    updateFormData(purged);
    reset({
      ...watch(),
      ...purged,
    });
  };

  const handleBusinessPinLookup = (pin) => {
    const { found, data } = lookupPinCode(pin);
    if (found && data) {
      setValue('businessCity', data.city, { shouldValidate: true });
      setValue('businessState', data.state, { shouldValidate: true });
    }
  };

  const onSubmit = (data) => {
    const cleaned = {
      ...getPurgedEmploymentFields(data.employmentType),
      ...data,
    };
    goToNextStep(cleaned);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="mb-6">
        <h2 tabIndex={-1} className="text-xl font-bold text-slate-900 focus:outline-none">
          Step 5: Employment &amp; Income Details
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Provide your occupation and income details to assess loan eligibility.
        </p>
      </div>

      <div className="space-y-5">
        {isBusinessLoan ? (
          <div
            role="note"
            className="rounded-lg border border-brand-primary/30 bg-brand-primaryLight px-4 py-3 text-sm text-slate-800"
          >
            For Business Loans, applicants must be
            {' '}
            <strong>Self-Employed</strong>
            {' '}
            or a
            {' '}
            <strong>Business Owner</strong>
            . Salaried employment is not eligible.
          </div>
        ) : null}

        <Controller
          name="employmentType"
          control={control}
          render={({ field }) => (
            <RadioGroup
              label="Employment Type"
              name="employmentType"
              required
              options={employmentOptions}
              value={field.value}
              onChange={(event) => handleEmploymentSwitch(event.target.value)}
              onBlur={field.onBlur}
              error={errors.employmentType?.message}
            />
          )}
        />

        <div className="sm:w-1/2 sm:pr-2.5">
          <Input id="yearsOfExperience" required error={errors.yearsOfExperience?.message}>
            <Input.Label>Total Years of Experience</Input.Label>
            <Input.Field
              type="number"
              min={0}
              max={50}
              step="0.5"
              placeholder="e.g. 5"
              {...register('yearsOfExperience')}
            />
            <Input.Error />
          </Input>
        </div>

        {watchedEmploymentType === 'Salaried' ? (
          <div className="space-y-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-sm font-bold text-slate-800">Salaried Employment Details</h3>
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Input id="companyName" required error={errors.companyName?.message}>
                <Input.Label>Company Name</Input.Label>
                <Input.Field
                  list="popular-companies-list"
                  placeholder="Start typing company name"
                  {...register('companyName')}
                />
                <datalist id="popular-companies-list">
                  {POPULAR_COMPANIES.map((company) => (
                    <option key={company} value={company} />
                  ))}
                </datalist>
                <Input.Error />
              </Input>

              <Input id="designation" required error={errors.designation?.message}>
                <Input.Label>Designation</Input.Label>
                <Input.Field placeholder="e.g. Senior Engineer" {...register('designation')} />
                <Input.Error />
              </Input>
            </div>

            <div className="sm:w-1/2 sm:pr-2.5">
              <Controller
                name="monthlyNetSalary"
                control={control}
                render={({ field }) => (
                  <CurrencyInput
                    id="monthlyNetSalary"
                    label="Monthly Net Salary (INR)"
                    required
                    placeholder="75,000"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    helpText="Minimum ₹15,000/month required"
                    error={errors.monthlyNetSalary?.message}
                  />
                )}
              />
            </div>
          </div>
        ) : null}

        {isBusinessOrSelfEmployed ? (
          <div className="space-y-5 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-sm font-bold text-slate-800">
              {watchedEmploymentType === 'Business Owner'
                ? 'Business & GST Details'
                : 'Self-Employed Practice Details'}
            </h3>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Input id="businessName" required error={errors.businessName?.message}>
                <Input.Label>Business / Practice Name</Input.Label>
                <Input.Field placeholder="e.g. Sharma Enterprises" {...register('businessName')} />
                <Input.Error />
              </Input>

              <Select
                id="businessType"
                label="Business Type"
                required
                options={BUSINESS_TYPES}
                placeholder="Select business entity type"
                error={errors.businessType?.message}
                {...register('businessType')}
              />
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Controller
                name="annualTurnover"
                control={control}
                render={({ field }) => (
                  <CurrencyInput
                    id="annualTurnover"
                    label="Annual Turnover (INR)"
                    required
                    placeholder="12,00,000"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    helpText="Minimum ₹3,00,000/year required"
                    error={errors.annualTurnover?.message}
                  />
                )}
              />

              <Input id="yearsInBusiness" required error={errors.yearsInBusiness?.message}>
                <Input.Label>Years in Business</Input.Label>
                <Input.Field
                  type="number"
                  min={0}
                  max={50}
                  placeholder="e.g. 4"
                  {...register('yearsInBusiness')}
                />
                <Input.HelpText>Minimum 2 years required</Input.HelpText>
                <Input.Error />
              </Input>
            </div>

            {watchedEmploymentType === 'Self-Employed' ? (
              <div className="sm:w-1/2 sm:pr-2.5">
                <Controller
                  name="monthlyIncome"
                  control={control}
                  render={({ field }) => (
                    <CurrencyInput
                      id="monthlyIncome"
                      label="Monthly Income (INR)"
                      required
                      placeholder="85,000"
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      error={errors.monthlyIncome?.message}
                    />
                  )}
                />
              </div>
            ) : (
              <div className="sm:w-1/2 sm:pr-2.5">
                <Input id="gstNumber" required error={errors.gstNumber?.message}>
                  <Input.Label>GST Number (GSTIN)</Input.Label>
                  <Input.Field
                    maxLength={15}
                    placeholder="27ABCPD1234F1ZC"
                    {...register('gstNumber')}
                  />
                  <Input.HelpText>15-character GSTIN with mod-36 check digit</Input.HelpText>
                  <Input.Error />
                </Input>
              </div>
            )}

            <OfficeAddressSection
              register={register}
              errors={errors}
              statesList={statesList}
              onPinCodeChange={(event) => {
                const digits = event.target.value.replace(/[^0-9]/g, '');
                setValue('businessPinCode', digits);
                if (digits.length === 6) {
                  handleBusinessPinLookup(digits);
                }
              }}
              onPinCodeBlur={(event) => handleBusinessPinLookup(event.target.value)}
            />
          </div>
        ) : null}
      </div>

      <StepNavigation />
    </form>
  );
}

export default Step5Employment;
