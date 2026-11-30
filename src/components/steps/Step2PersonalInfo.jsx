import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Input,
  RadioGroup,
  Select,
} from '../common';
import StepNavigation from '../wizard/StepNavigation';
import { useWizard } from '../wizard/WizardContext';
import { createStepSchema } from '../../schemas/schemaFactory';
import {
  GENDER_OPTIONS,
  MARITAL_STATUS_OPTIONS,
} from '../../schemas/step2Schema';
import { validateMobile } from '../../utils/validators';

const DEMO_OTP = '123456';

function Step2PersonalInfo() {
  const { formData, goToNextStep } = useWizard();
  const [otpSent, setOtpSent] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState('');

  const schema = useMemo(
    () => createStepSchema('personal', formData),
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
      fullName: formData.fullName || '',
      dateOfBirth: formData.dateOfBirth || '',
      gender: formData.gender || '',
      maritalStatus: formData.maritalStatus || '',
      fatherName: formData.fatherName || '',
      motherName: formData.motherName || '',
      email: formData.email || '',
      emailVerified: Boolean(formData.emailVerified),
      mobileNumber: formData.mobileNumber || '',
      mobileOtpVerified: Boolean(formData.mobileOtpVerified),
      alternateMobile: formData.alternateMobile || '',
    },
  });

  const watchedEmail = watch('email');
  const emailVerified = watch('emailVerified');
  const watchedMobile = watch('mobileNumber');
  const mobileOtpVerified = watch('mobileOtpVerified');

  const handleSimulateEmailVerify = () => {
    if (!watchedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(watchedEmail.trim())) {
      return;
    }
    setValue('emailVerified', true);
  };

  const handleSendOtp = () => {
    if (!validateMobile(watchedMobile).valid) {
      setOtpError('Enter a valid 10-digit mobile number first');
      return;
    }
    setOtpError('');
    setOtpSent(true);
  };

  const handleVerifyOtp = () => {
    if (!/^[0-9]{6}$/.test(otpCode.trim())) {
      setOtpError('Enter a 6-digit OTP (demo: 123456)');
      return;
    }
    setOtpError('');
    setValue('mobileOtpVerified', true);
    setOtpSent(false);
  };

  const onSubmit = (data) => {
    const updates = { ...data };
    if (data.maritalStatus === 'Married' && !formData.coApplicantRelationship) {
      updates.coApplicantRelationship = 'Spouse';
    }
    goToNextStep(updates);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="mb-6">
        <h2 tabIndex={-1} className="text-xl font-bold text-slate-900 focus:outline-none">
          Step 2: Personal Information
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Enter your personal details exactly as printed on your PAN card.
        </p>
      </div>

      <div className="space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Input id="fullName" required error={errors.fullName?.message}>
            <Input.Label>Full Name (as per PAN)</Input.Label>
            <Input.Field
              autoComplete="name"
              placeholder="e.g. Aarav Sharma"
              {...register('fullName')}
            />
            <Input.Error />
          </Input>

          <Input id="dateOfBirth" required error={errors.dateOfBirth?.message}>
            <Input.Label>Date of Birth</Input.Label>
            <Input.Field
              type="date"
              autoComplete="bday"
              {...register('dateOfBirth')}
            />
            <Input.HelpText>Applicant must be 21 to 65 years old</Input.HelpText>
            <Input.Error />
          </Input>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Controller
            name="gender"
            control={control}
            render={({ field }) => (
              <RadioGroup
                label="Gender"
                name="gender"
                required
                options={GENDER_OPTIONS}
                value={field.value}
                onChange={(event) => field.onChange(event.target.value)}
                onBlur={field.onBlur}
                error={errors.gender?.message}
              />
            )}
          />

          <Select
            id="maritalStatus"
            label="Marital Status"
            required
            options={MARITAL_STATUS_OPTIONS}
            placeholder="Select marital status"
            error={errors.maritalStatus?.message}
            {...register('maritalStatus')}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <Input id="fatherName" required error={errors.fatherName?.message}>
            <Input.Label>Father&apos;s Name</Input.Label>
            <Input.Field placeholder="Enter father's full name" {...register('fatherName')} />
            <Input.Error />
          </Input>

          <Input id="motherName" required error={errors.motherName?.message}>
            <Input.Label>Mother&apos;s Name</Input.Label>
            <Input.Field placeholder="Enter mother's full name" {...register('motherName')} />
            <Input.Error />
          </Input>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <Input id="email" required error={errors.email?.message}>
              <Input.Label>Email Address</Input.Label>
              <div className="flex gap-2">
                <Input.Field
                  type="email"
                  autoComplete="email"
                  placeholder="aarav.sharma@example.in"
                  {...register('email', {
                    onChange: () => setValue('emailVerified', false),
                  })}
                />
                <button
                  type="button"
                  onClick={handleSimulateEmailVerify}
                  className="min-h-touch shrink-0 rounded-lg border border-brand-primary px-3 text-xs font-semibold text-brand-primary hover:bg-brand-primaryLight focus:outline-none focus:ring-2 focus:ring-brand-primary"
                >
                  {emailVerified ? 'Verified' : 'Verify'}
                </button>
              </div>
              <Input.Error />
            </Input>
            {emailVerified ? (
              <p className="mt-1 text-xs font-semibold text-brand-accent" role="status">
                Email verified
              </p>
            ) : null}
          </div>

          <div>
            <Input id="mobileNumber" required error={errors.mobileNumber?.message}>
              <Input.Label>Mobile Number</Input.Label>
              <div className="flex gap-2">
                <Input.Field
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  placeholder="9876543210"
                  {...register('mobileNumber', {
                    onChange: () => {
                      setValue('mobileOtpVerified', false);
                      setOtpSent(false);
                    },
                  })}
                />
                <button
                  type="button"
                  onClick={handleSendOtp}
                  className="min-h-touch shrink-0 rounded-lg border border-brand-primary px-3 text-xs font-semibold text-brand-primary hover:bg-brand-primaryLight focus:outline-none focus:ring-2 focus:ring-brand-primary"
                >
                  {mobileOtpVerified ? 'OTP Verified' : 'Send OTP'}
                </button>
              </div>
              <Input.Error />
            </Input>

            {otpSent && !mobileOtpVerified ? (
              <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 p-3">
                <p className="text-xs text-slate-600">
                  Demo OTP sent:
                  {' '}
                  <strong>{DEMO_OTP}</strong>
                </p>
                <div className="mt-2 flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    aria-label="Enter 6-digit OTP"
                    value={otpCode}
                    onChange={(event) => setOtpCode(event.target.value.replace(/[^0-9]/g, ''))}
                    placeholder="6-digit OTP"
                    className="min-h-touch w-full rounded-md border border-slate-300 px-3 text-sm"
                  />
                  <button
                    type="button"
                    onClick={handleVerifyOtp}
                    className="min-h-touch shrink-0 rounded-md bg-brand-accent px-3 text-xs font-semibold text-white"
                  >
                    Confirm
                  </button>
                </div>
                {otpError ? (
                  <p role="alert" className="mt-1 text-xs font-medium text-brand-error">
                    {otpError}
                  </p>
                ) : null}
              </div>
            ) : null}

            {mobileOtpVerified ? (
              <p className="mt-1 text-xs font-semibold text-brand-accent" role="status">
                Mobile OTP verified
              </p>
            ) : null}
          </div>
        </div>

        <div className="sm:w-1/2 sm:pr-2.5">
          <Input id="alternateMobile" error={errors.alternateMobile?.message}>
            <Input.Label>Alternate Mobile Number (Optional)</Input.Label>
            <Input.Field
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              maxLength={10}
              placeholder="9123456789"
              {...register('alternateMobile')}
            />
            <Input.HelpText>Must differ from primary mobile number</Input.HelpText>
            <Input.Error />
          </Input>
        </div>
      </div>

      <StepNavigation />
    </form>
  );
}

export default Step2PersonalInfo;
