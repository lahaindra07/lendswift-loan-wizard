import { z } from 'zod';
import { validatePAN } from '../utils/validators';

export const CO_APPLICANT_RELATIONSHIPS = Object.freeze([
  'Spouse',
  'Parent',
  'Sibling',
  'Business Partner',
]);

const NAME_REGEX = /^[A-Za-z.\s]+$/;

/**
 * Determines whether Step 6 (Co-Applicant & Guarantor) must be active in the wizard.
 * Strictly > ₹5,00,000 for Personal loans (₹5,00,000 exact does NOT trigger Step 6).
 *
 * @param {Record<string, unknown>} formState
 * @returns {boolean}
 */
export function isCoApplicantStepActive(formState = {}) {
  const { loanType } = formState;
  const amount = Number(formState.loanAmount || 0);

  if (loanType === 'Home') {
    return true;
  }
  if (loanType === 'Personal' && amount > 500000) {
    return true;
  }
  if (loanType === 'Business' && amount > 2000000) {
    return true;
  }
  return false;
}

/**
 * Creates Step 6 Co-Applicant & Guarantor Zod schema.
 */
export function createStep6Schema() {
  return z.object({
    coApplicantName: z
      .string({ required_error: 'Co-applicant full name is required' })
      .trim()
      .min(2, 'Co-applicant name must be 2–100 characters')
      .max(100, 'Co-applicant name must be 2–100 characters')
      .refine(
        (val) => NAME_REGEX.test(val) && /[A-Za-z]/.test(val),
        'Name may contain letters, spaces, and periods only',
      ),
    coApplicantRelationship: z.enum(CO_APPLICANT_RELATIONSHIPS, {
      required_error: 'Please select relationship with co-applicant',
      invalid_type_error: 'Please select a valid relationship',
    }),
    coApplicantPan: z
      .string({ required_error: 'Co-applicant PAN is required' })
      .transform((val) => val.trim().toUpperCase())
      .superRefine((val, ctx) => {
        const result = validatePAN(val, 'Personal');
        if (!result.valid) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: result.error,
          });
        }
      }),
    coApplicantPanVerified: z
      .boolean()
      .refine(
        (val) => val === true,
        'Co-applicant PAN verification must complete before continuing',
      ),
    coApplicantMonthlyIncome: z.preprocess(
      (val) => (val === '' || val === null || val === undefined ? NaN : Number(val)),
      z
        .number({ invalid_type_error: 'Enter co-applicant monthly income' })
        .min(10000, 'Minimum co-applicant monthly income is ₹10,000'),
    ),
    coApplicantConsent: z
      .boolean()
      .refine(
        (val) => val === true,
        'Co-applicant consent is required',
      ),
    coApplicantSignature: z
      .string({ required_error: 'Co-applicant signature is required' })
      .min(1, 'Co-applicant e-signature is required')
      .refine(
        (val) => val.startsWith('data:image/png;base64,'),
        'Please capture a valid co-applicant signature',
      ),
  });
}

export default createStep6Schema;
