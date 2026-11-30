import { useMemo } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Checkbox,
  CurrencyInput,
  Input,
  Select,
} from '../common';
import StepNavigation from '../wizard/StepNavigation';
import { useWizard } from '../wizard/WizardContext';
import { usePinCodeLookup } from '../../hooks/usePinCodeLookup';
import { createStepSchema } from '../../schemas/schemaFactory';
import { RESIDENCE_TYPES } from '../../schemas/step4Schema';

function Step4Address() {
  const { formData, goToNextStep } = useWizard();
  const {
    lookupPinCode,
    pinLookupResult,
    notFound,
    checkStateMismatch,
    statesList,
  } = usePinCodeLookup();

  const schema = useMemo(() => createStepSchema('address', formData), [formData]);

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
      currentAddressLine1: formData.currentAddressLine1 || '',
      currentAddressLine2: formData.currentAddressLine2 || '',
      currentPinCode: formData.currentPinCode || '',
      currentCity: formData.currentCity || '',
      currentState: formData.currentState || '',
      currentPostOffice: formData.currentPostOffice || '',
      residenceType: formData.residenceType || '',
      monthlyRent: formData.monthlyRent ?? '',
      yearsAtCurrentAddress: formData.yearsAtCurrentAddress ?? '',
      previousAddressLine1: formData.previousAddressLine1 || '',
      previousAddressLine2: formData.previousAddressLine2 || '',
      previousPinCode: formData.previousPinCode || '',
      previousCity: formData.previousCity || '',
      previousState: formData.previousState || '',
      sameAsPermanentAddress: formData.sameAsPermanentAddress ?? true,
      permanentAddressLine1: formData.permanentAddressLine1 || '',
      permanentAddressLine2: formData.permanentAddressLine2 || '',
      permanentPinCode: formData.permanentPinCode || '',
      permanentCity: formData.permanentCity || '',
      permanentState: formData.permanentState || '',
    },
  });

  const currentPin = watch('currentPinCode');
  const currentState = watch('currentState');
  const currentPostOffice = watch('currentPostOffice');
  const residenceType = watch('residenceType');
  const yearsAtCurrent = watch('yearsAtCurrentAddress');
  const sameAsPermanent = watch('sameAsPermanentAddress');

  const stateMismatch = checkStateMismatch(currentState, currentPin);
  const showPreviousAddress = yearsAtCurrent !== ''
    && Number.isFinite(Number(yearsAtCurrent))
    && Number(yearsAtCurrent) < 1;

  const handlePinLookup = (pin, prefix) => {
    const { found, data } = lookupPinCode(pin);
    if (found && data) {
      setValue(`${prefix}City`, data.city, { shouldValidate: true });
      setValue(`${prefix}State`, data.state, { shouldValidate: true });
      if (prefix === 'current') {
        setValue('currentPostOffice', data.postOffice);
      }
    }
  };

  const onSubmit = (data) => {
    const payload = { ...data };
    if (data.sameAsPermanentAddress) {
      payload.permanentAddressLine1 = data.currentAddressLine1;
      payload.permanentAddressLine2 = data.currentAddressLine2;
      payload.permanentPinCode = data.currentPinCode;
      payload.permanentCity = data.currentCity;
      payload.permanentState = data.currentState;
    }
    goToNextStep(payload);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="mb-6">
        <h2 tabIndex={-1} className="text-xl font-bold text-slate-900 focus:outline-none">
          Step 4: Address Information
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          Enter your 6-digit PIN code to auto-fill City, State, and Post Office details.
        </p>
      </div>

      <div className="space-y-5">
        <Input id="currentAddressLine1" required error={errors.currentAddressLine1?.message}>
          <Input.Label>Current Address Line 1</Input.Label>
          <Input.Field
            autoComplete="address-line1"
            placeholder="Flat/House No., Building, Street"
            {...register('currentAddressLine1')}
          />
          <Input.Error />
        </Input>

        <Input id="currentAddressLine2" error={errors.currentAddressLine2?.message}>
          <Input.Label>Current Address Line 2 (Optional)</Input.Label>
          <Input.Field
            autoComplete="address-line2"
            placeholder="Landmark, Locality"
            {...register('currentAddressLine2')}
          />
        </Input>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <Input id="currentPinCode" required error={errors.currentPinCode?.message}>
            <Input.Label>PIN Code</Input.Label>
            <Input.Field
              inputMode="numeric"
              autoComplete="postal-code"
              maxLength={6}
              placeholder="400001"
              {...register('currentPinCode', {
                onChange: (event) => {
                  const digits = event.target.value.replace(/[^0-9]/g, '');
                  setValue('currentPinCode', digits);
                  if (digits.length === 6) {
                    handlePinLookup(digits, 'current');
                  }
                },
                onBlur: (event) => handlePinLookup(event.target.value, 'current'),
              })}
            />
            {currentPostOffice || pinLookupResult?.postOffice ? (
              <Input.HelpText>
                Post Office:
                {' '}
                {currentPostOffice || pinLookupResult?.postOffice}
              </Input.HelpText>
            ) : null}
            {notFound && currentPin?.length === 6 ? (
              <Input.HelpText className="text-brand-warningDark">
                PIN not in offline directory; enter City &amp; State manually.
              </Input.HelpText>
            ) : null}
            <Input.Error />
          </Input>

          <Input id="currentCity" required error={errors.currentCity?.message}>
            <Input.Label>City</Input.Label>
            <Input.Field
              autoComplete="address-level2"
              placeholder="City"
              {...register('currentCity')}
            />
            <Input.Error />
          </Input>

          <Select
            id="currentState"
            label="State / Union Territory"
            required
            options={statesList}
            placeholder="Select State/UT"
            error={errors.currentState?.message}
            {...register('currentState')}
          />
        </div>

        {stateMismatch.mismatch ? (
          <div
            role="status"
            aria-live="polite"
            data-testid="state-mismatch-warning"
            className="rounded-lg border border-brand-warning bg-brand-warningLight px-4 py-3 text-sm font-medium text-slate-900"
          >
            Warning: Selected state (
            {currentState}
            ) does not match the PIN-derived state (
            {stateMismatch.expectedState}
            ). Please verify before submitting.
          </div>
        ) : null}

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          <Select
            id="residenceType"
            label="Residence Type"
            required
            options={RESIDENCE_TYPES}
            placeholder="Select residence type"
            error={errors.residenceType?.message}
            {...register('residenceType')}
          />

          <Input
            id="yearsAtCurrentAddress"
            required
            error={errors.yearsAtCurrentAddress?.message}
          >
            <Input.Label>Years at Current Address</Input.Label>
            <Input.Field
              type="number"
              min={0}
              max={50}
              step="0.5"
              placeholder="e.g. 3"
              {...register('yearsAtCurrentAddress')}
            />
            <Input.Error />
          </Input>

          {residenceType === 'Rented' ? (
            <Controller
              name="monthlyRent"
              control={control}
              render={({ field }) => (
                <CurrencyInput
                  id="monthlyRent"
                  label="Monthly Rent Amount"
                  required
                  placeholder="20,000"
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  error={errors.monthlyRent?.message}
                />
              )}
            />
          ) : null}
        </div>

        {showPreviousAddress ? (
          <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-sm font-bold text-slate-800">
              Previous Address (Required for &lt; 1 year at current address)
            </h3>
            <Input id="previousAddressLine1" required error={errors.previousAddressLine1?.message}>
              <Input.Label>Previous Address Line 1</Input.Label>
              <Input.Field placeholder="Previous house, street" {...register('previousAddressLine1')} />
              <Input.Error />
            </Input>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input id="previousPinCode" required error={errors.previousPinCode?.message}>
                <Input.Label>Previous PIN Code</Input.Label>
                <Input.Field
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="110001"
                  {...register('previousPinCode', {
                    onBlur: (event) => handlePinLookup(event.target.value, 'previous'),
                  })}
                />
                <Input.Error />
              </Input>
              <Input id="previousCity" required error={errors.previousCity?.message}>
                <Input.Label>Previous City</Input.Label>
                <Input.Field placeholder="City" {...register('previousCity')} />
                <Input.Error />
              </Input>
              <Select
                id="previousState"
                label="Previous State / UT"
                required
                options={statesList}
                placeholder="Select State/UT"
                error={errors.previousState?.message}
                {...register('previousState')}
              />
            </div>
          </div>
        ) : null}

        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
          <Checkbox
            id="sameAsPermanentAddress"
            label="Permanent address is same as current address"
            {...register('sameAsPermanentAddress')}
          />
        </div>

        {!sameAsPermanent ? (
          <div className="space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
            <h3 className="text-sm font-bold text-slate-800">Permanent Address</h3>
            <Input
              id="permanentAddressLine1"
              required
              error={errors.permanentAddressLine1?.message}
            >
              <Input.Label>Permanent Address Line 1</Input.Label>
              <Input.Field placeholder="Permanent house, street" {...register('permanentAddressLine1')} />
              <Input.Error />
            </Input>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Input id="permanentPinCode" required error={errors.permanentPinCode?.message}>
                <Input.Label>Permanent PIN Code</Input.Label>
                <Input.Field
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="560001"
                  {...register('permanentPinCode', {
                    onBlur: (event) => handlePinLookup(event.target.value, 'permanent'),
                  })}
                />
                <Input.Error />
              </Input>
              <Input id="permanentCity" required error={errors.permanentCity?.message}>
                <Input.Label>Permanent City</Input.Label>
                <Input.Field placeholder="City" {...register('permanentCity')} />
                <Input.Error />
              </Input>
              <Select
                id="permanentState"
                label="Permanent State / UT"
                required
                options={statesList}
                placeholder="Select State/UT"
                error={errors.permanentState?.message}
                {...register('permanentState')}
              />
            </div>
          </div>
        ) : null}
      </div>

      <StepNavigation />
    </form>
  );
}

export default Step4Address;
