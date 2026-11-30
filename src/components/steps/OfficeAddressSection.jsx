import { Input, Select } from '../common';

/**
 * Reusable Office / Business address fields for Self-Employed and Business Owner applicants.
 */
function OfficeAddressSection({
  register,
  errors,
  statesList,
  onPinCodeChange,
  onPinCodeBlur,
}) {
  return (
    <div className="space-y-4 border-t border-slate-200 pt-4">
      <h4 className="text-xs font-bold uppercase tracking-wide text-slate-600">
        Office / Business Address
      </h4>

      <Input
        id="businessAddressLine1"
        required
        error={errors.businessAddressLine1?.message}
      >
        <Input.Label>Office Address Line 1</Input.Label>
        <Input.Field
          placeholder="Shop/Office No., Complex, Road"
          {...register('businessAddressLine1')}
        />
        <Input.Error />
      </Input>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Input id="businessPinCode" required error={errors.businessPinCode?.message}>
          <Input.Label>Office PIN Code</Input.Label>
          <Input.Field
            inputMode="numeric"
            maxLength={6}
            placeholder="400001"
            {...register('businessPinCode', {
              onChange: onPinCodeChange,
              onBlur: onPinCodeBlur,
            })}
          />
          <Input.Error />
        </Input>

        <Input id="businessCity" required error={errors.businessCity?.message}>
          <Input.Label>Office City</Input.Label>
          <Input.Field placeholder="City" {...register('businessCity')} />
          <Input.Error />
        </Input>

        <Select
          id="businessState"
          label="Office State / UT"
          required
          options={statesList}
          placeholder="Select State/UT"
          error={errors.businessState?.message}
          {...register('businessState')}
        />
      </div>
    </div>
  );
}

export default OfficeAddressSection;
