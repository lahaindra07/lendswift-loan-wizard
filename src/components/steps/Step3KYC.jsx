import { useEffect, useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Checkbox,
  ErrorMessage,
  Input,
  MaskedInput,
} from '../common';
import StepNavigation from '../wizard/StepNavigation';
import { useWizard } from '../wizard/WizardContext';
import { useVerification } from '../../hooks/useVerification';
import { createStepSchema } from '../../schemas/schemaFactory';
import { validateAadhaar, validatePAN } from '../../utils/validators';

function VerificationBadge({ isVerifying, isVerified, label }) {
  if (isVerifying) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="mt-1.5 inline-flex items-center gap-2 text-xs font-semibold text-brand-primary"
      >
        <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-brand-primary border-t-transparent" />
        <span>
          Verifying
          {' '}
          {label}
          ...
        </span>
      </div>
    );
  }

  if (isVerified) {
    return (
      <div
        role="status"
        aria-live="polite"
        data-testid={`${label.toLowerCase()}-verified-badge`}
        className="mt-1.5 inline-flex items-center gap-1.5 rounded-full bg-brand-accentLight px-2.5 py-0.5 text-xs font-semibold text-brand-accentDark"
      >
        <span aria-hidden="true">✓</span>
        <span>Verified</span>
      </div>
    );
  }

  return null;
}

function Step3KYC() {
  const { formData, goToNextStep } = useWizard();
  const loanType = formData.loanType || 'Personal';
  const showPassport = loanType === 'Home' && Number(formData.loanAmount || 0) > 5000000;

  const panVerifier = useVerification({ initialVerified: Boolean(formData.panVerified) });
  const aadhaarVerifier = useVerification({ initialVerified: Boolean(formData.aadhaarVerified) });

  const schema = useMemo(() => createStepSchema('kyc', formData), [formData]);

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
      panNumber: formData.panNumber || '',
      panVerified: Boolean(formData.panVerified),
      aadhaarNumber: formData.aadhaarNumber || '',
      aadhaarVerified: Boolean(formData.aadhaarVerified),
      aadhaarConsent: Boolean(formData.aadhaarConsent),
      voterId: formData.voterId || '',
      passportNumber: formData.passportNumber || '',
    },
  });

  useEffect(() => {
    setValue('panVerified', panVerifier.isVerified, { shouldValidate: panVerifier.isVerified });
  }, [panVerifier.isVerified, setValue]);

  useEffect(() => {
    setValue(
      'aadhaarVerified',
      aadhaarVerifier.isVerified,
      { shouldValidate: aadhaarVerifier.isVerified },
    );
  }, [aadhaarVerifier.isVerified, setValue]);

  const onSubmit = (data) => {
    goToNextStep(data);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="mb-6">
        <h2 tabIndex={-1} className="text-xl font-bold text-slate-900 focus:outline-none">
          Step 3: Identity Verification (KYC)
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          PAN and Aadhaar are masked for privacy and verified electronically before proceeding.
        </p>
      </div>

      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <Controller
              name="panNumber"
              control={control}
              render={({ field }) => (
                <MaskedInput
                  id="panNumber"
                  label="PAN Number"
                  required
                  uppercase
                  maxLength={10}
                  placeholder="ABCPD1234F"
                  value={field.value}
                  onChange={(val) => {
                    field.onChange(val);
                    panVerifier.syncValue(val);
                    if (val !== panVerifier.verifiedValue) {
                      setValue('panVerified', false);
                    }
                  }}
                  onBlur={() => {
                    field.onBlur();
                    const check = validatePAN(field.value, loanType);
                    panVerifier.triggerVerification(field.value, check.valid);
                    trigger('panNumber');
                  }}
                  helpText={
                    loanType === 'Business'
                      ? 'Allowed 4th char: P (Individual), C (Company), or F (Firm)'
                      : 'Allowed 4th char: P (Individual)'
                  }
                  error={errors.panNumber?.message}
                />
              )}
            />
            <VerificationBadge
              isVerifying={panVerifier.isVerifying}
              isVerified={panVerifier.isVerified}
              label="PAN"
            />
            <ErrorMessage message={errors.panVerified?.message} />
          </div>

          <div>
            <Controller
              name="aadhaarNumber"
              control={control}
              render={({ field }) => (
                <MaskedInput
                  id="aadhaarNumber"
                  label="Aadhaar Number"
                  required
                  numericOnly
                  maxLength={12}
                  placeholder="12-digit Aadhaar number"
                  value={field.value}
                  onChange={(val) => {
                    field.onChange(val);
                    aadhaarVerifier.syncValue(val);
                    if (val !== aadhaarVerifier.verifiedValue) {
                      setValue('aadhaarVerified', false);
                    }
                  }}
                  onBlur={() => {
                    field.onBlur();
                    const check = validateAadhaar(field.value);
                    aadhaarVerifier.triggerVerification(field.value, check.valid);
                    trigger('aadhaarNumber');
                  }}
                  helpText="12-digit UIDAI number validated with Verhoeff checksum"
                  error={errors.aadhaarNumber?.message}
                />
              )}
            />
            <VerificationBadge
              isVerifying={aadhaarVerifier.isVerifying}
              isVerified={aadhaarVerifier.isVerified}
              label="Aadhaar"
            />
            <ErrorMessage message={errors.aadhaarVerified?.message} />
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <Checkbox
            id="aadhaarConsent"
            required
            label="I voluntarily provide my Aadhaar number and consent to LendSwift authenticating my identity with UIDAI/KYC repositories per RBI Digital Lending Guidelines."
            error={errors.aadhaarConsent?.message}
            {...register('aadhaarConsent')}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Input id="voterId" error={errors.voterId?.message}>
            <Input.Label>Voter ID / EPIC (Optional)</Input.Label>
            <Input.Field
              placeholder="ABC1234567"
              maxLength={10}
              {...register('voterId')}
            />
            <Input.HelpText>Format: 3 letters followed by 7 digits</Input.HelpText>
            <Input.Error />
          </Input>

          {showPassport ? (
            <Input id="passportNumber" error={errors.passportNumber?.message}>
              <Input.Label>Passport Number (Optional)</Input.Label>
              <Input.Field
                placeholder="A1234567"
                maxLength={8}
                {...register('passportNumber')}
              />
              <Input.HelpText>
                For Home Loans above ₹50,00,000 (1 letter + 7 digits)
              </Input.HelpText>
              <Input.Error />
            </Input>
          ) : null}
        </div>
      </div>

      <StepNavigation />
    </form>
  );
}

export default Step3KYC;
