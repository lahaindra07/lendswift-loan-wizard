import { z } from 'zod';

export const RESIDENCE_TYPES = Object.freeze([
  'Owned',
  'Rented',
  'Company',
  'Family',
]);

const PIN_CODE_REGEX = /^[1-9][0-9]{5}$/;

function validateRequiredAddressBlock(data, prefix, labelPrefix, ctx) {
  const line1 = String(data[`${prefix}AddressLine1`] || '').trim();
  const pinCode = String(data[`${prefix}PinCode`] || '').trim();
  const city = String(data[`${prefix}City`] || '').trim();
  const state = String(data[`${prefix}State`] || '').trim();

  if (line1.length < 5 || line1.length > 200) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: [`${prefix}AddressLine1`],
      message: `${labelPrefix} Address Line 1 must be 5–200 characters`,
    });
  }

  if (!PIN_CODE_REGEX.test(pinCode)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: [`${prefix}PinCode`],
      message: `${labelPrefix} PIN code must be a valid 6-digit Indian PIN`,
    });
  }

  if (city.length < 2) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: [`${prefix}City`],
      message: `${labelPrefix} city is required`,
    });
  }

  if (state.length < 2) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: [`${prefix}State`],
      message: `${labelPrefix} state is required`,
    });
  }
}

/**
 * Step 4 Address Information schema with conditional Rent, Previous Address, and Permanent Address.
 */
export const step4Schema = z
  .object({
    currentAddressLine1: z
      .string({ required_error: 'Address Line 1 is required' })
      .trim()
      .min(5, 'Address Line 1 must be at least 5 characters')
      .max(200, 'Address Line 1 cannot exceed 200 characters'),
    currentAddressLine2: z.string().optional().default(''),
    currentPinCode: z
      .string({ required_error: 'PIN code is required' })
      .trim()
      .regex(PIN_CODE_REGEX, 'Enter a valid 6-digit Indian PIN code'),
    currentCity: z
      .string({ required_error: 'City is required' })
      .trim()
      .min(2, 'City is required'),
    currentState: z
      .string({ required_error: 'State is required' })
      .trim()
      .min(2, 'State is required'),
    currentPostOffice: z.string().optional().default(''),
    residenceType: z.enum(RESIDENCE_TYPES, {
      required_error: 'Please select residence type',
      invalid_type_error: 'Please select a valid residence type',
    }),
    monthlyRent: z.preprocess(
      (val) => (val === '' || val === null || val === undefined ? undefined : Number(val)),
      z.number().optional(),
    ),
    yearsAtCurrentAddress: z.preprocess(
      (val) => (val === '' || val === null || val === undefined ? NaN : Number(val)),
      z
        .number({ invalid_type_error: 'Enter years at current address' })
        .min(0, 'Years cannot be negative')
        .max(50, 'Years cannot exceed 50'),
    ),
    previousAddressLine1: z.string().optional().default(''),
    previousAddressLine2: z.string().optional().default(''),
    previousPinCode: z.string().optional().default(''),
    previousCity: z.string().optional().default(''),
    previousState: z.string().optional().default(''),
    sameAsPermanentAddress: z.boolean().default(true),
    permanentAddressLine1: z.string().optional().default(''),
    permanentAddressLine2: z.string().optional().default(''),
    permanentPinCode: z.string().optional().default(''),
    permanentCity: z.string().optional().default(''),
    permanentState: z.string().optional().default(''),
  })
  .superRefine((data, ctx) => {
    if (data.residenceType === 'Rented') {
      if (!Number.isFinite(data.monthlyRent) || data.monthlyRent <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['monthlyRent'],
          message: 'Please enter monthly rent amount',
        });
      }
    }

    if (data.yearsAtCurrentAddress < 1) {
      validateRequiredAddressBlock(data, 'previous', 'Previous', ctx);
    }

    if (!data.sameAsPermanentAddress) {
      validateRequiredAddressBlock(data, 'permanent', 'Permanent', ctx);
    }
  });

export function createStep4Schema() {
  return step4Schema;
}

export default createStep4Schema;
