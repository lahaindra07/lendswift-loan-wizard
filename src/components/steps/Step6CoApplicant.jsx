import { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Checkbox,
  CurrencyInput,
  ErrorMessage,
  Input,
  MaskedInput,
  Select,
  SignatureCanvas,
} from '../common';
import StepNavigation from '../wizard/StepNavigation';
import { useWizard } from '../wizard/WizardContext';
import { useVerification } from '../../hooks/useVerification';
import { createStepSchema } from '../../schemas/schemaFactory';
import { CO_APPLICANT_RELATIONSHIPS } from '../../schemas/step6Schema';
import { validatePAN } from '../../utils/validators';

function Step6CoApplicant() {
  const { formData, goToNextStep } = useWizard();
  const panVerifier = useVerification({
    initialVerified: Boolean(formData.coApplicantPanVerified),
  });

  const defaultRelationship = formData.coApplicantRelationship
    || (formData.maritalStatus === 'Married' ? 'Spouse' : '');

  const schema = useMemo(() => createStepSchema('coApplicant', formData), [formData]);

  const {
    control,
    register,
    setValue,
    trigger,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    mode: 'onBlur',
    defaultValues: {
      coApplicantName: formData.coApplicantName || '',
      coApplicantRelationship: defaultRelationship,
      coApplicantPan: formData.coApplicantPan || '',
      coApplicantPanVerified: Boolean(formData.coApplicantPanVerified),
      coApplicantMonthlyIncome: formData.coApplicantMonthlyIncome ?? '',
      coApplicantConsent: Boolean(formData.coApplicantConsent),
      coApplicantSignature: formData.coApplicantSignature || '',
    },
  });

  useEffect(() => {
    setValue(
      'coApplicantPanVerified',
      panVerifier.isVerified,
      { shouldValidate: panVerifier.isVerified },
    );
  }, [panVerifier.isVerified, setValue]);

  const onSubmit = (data) => {
    goToNextStep(data);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="mb-6">
        <h2 tabIndex={-1} className="text-xl font-bold text-slate-900 focus:outline-none">
          Step 6: Co-Applicant &amp; Guarantor
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Required for Home Loans and high-value Personal (&gt; ₹5L) or Business (&gt; ₹20L) loans.
        </p>
      </div>

      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Input id="coApplicantName" required error={errors.coApplicantName?.message}>
            <Input.Label>Co-Applicant Full Name</Input.Label>
            <Input.Field placeholder="Full name as per PAN" {...register('coApplicantName')} />
            <Input.Error />
          </Input>

          <Select
            id="coApplicantRelationship"
            label="Relationship with Applicant"
            required
            options={CO_APPLICANT_RELATIONSHIPS}
            placeholder="Select relationship"
            error={errors.coApplicantRelationship?.message}
            {...register('coApplicantRelationship')}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <Controller
              name="coApplicantPan"
              control={control}
              render={({ field }) => (
                <MaskedInput
                  id="coApplicantPan"
                  label="Co-Applicant PAN"
                  required
                  uppercase
                  maxLength={10}
                  placeholder="ABCPD5678G"
                  value={field.value}
                  onChange={(val) => {
                    field.onChange(val);
                    panVerifier.syncValue(val);
                    if (val !== panVerifier.verifiedValue) {
                      setValue('coApplicantPanVerified', false);
                    }
                  }}
                  onBlur={() => {
                    field.onBlur();
                    const check = validatePAN(field.value, 'Personal');
                    panVerifier.triggerVerification(field.value, check.valid);
                    trigger('coApplicantPan');
                  }}
                  helpText="Individual PAN (4th character P)"
                  error={errors.coApplicantPan?.message}
                />
              )}
            />
            {panVerifier.isVerifying ? (
              <p role="status" className="mt-1.5 text-xs font-semibold text-brand-primary">
                Verifying Co-Applicant PAN...
              </p>
            ) : null}
            {panVerifier.isVerified ? (
              <p
                role="status"
                data-testid="coapplicant-pan-verified-badge"
                className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-brand-accentLight px-2.5 py-0.5 text-xs font-semibold text-brand-accentDark"
              >
                ✓ Verified
              </p>
            ) : null}
            <ErrorMessage message={errors.coApplicantPanVerified?.message} />
          </div>

          <Controller
            name="coApplicantMonthlyIncome"
            control={control}
            render={({ field }) => (
              <CurrencyInput
                id="coApplicantMonthlyIncome"
                label="Co-Applicant Monthly Income (INR)"
                required
                placeholder="50,000"
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                error={errors.coApplicantMonthlyIncome?.message}
              />
            )}
          />
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <Checkbox
            id="coApplicantConsent"
            required
            label="The Co-Applicant/Guarantor consents to joint liability, KYC verification, and credit bureau assessment."
            error={errors.coApplicantConsent?.message}
            {...register('coApplicantConsent')}
          />
        </div>

        <Controller
          name="coApplicantSignature"
          control={control}
          render={({ field }) => (
            <SignatureCanvas
              id="coApplicantSignature"
              label="Co-Applicant E-Signature"
              required
              value={field.value}
              onChange={field.onChange}
              error={errors.coApplicantSignature?.message}
            />
          )}
        />
      </div>

      <StepNavigation />
    </form>
  );
}

export default Step6CoApplicant;
