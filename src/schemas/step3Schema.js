import { z } from 'zod';
import {
  validateAadhaar,
  validatePAN,
  validatePassport,
  validateVoterId,
} from '../utils/validators';

/**
 * Creates Step 3 Identity Verification / KYC schema synchronized with Loan Type & Amount.
 * Blocks progression until PAN and Aadhaar pass verification simulation and RBI consent is checked.
 *
 * @param {Record<string, unknown>} [fullState={}]
 */
export function createStep3Schema(fullState = {}) {
  const loanType = fullState?.loanType || 'Personal';

  return z.object({
    panNumber: z
      .string({ required_error: 'PAN number is required' })
      .transform((val) => val.trim().toUpperCase())
      .superRefine((val, ctx) => {
        const result = validatePAN(val, loanType);
        if (!result.valid) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: result.error,
          });
        }
      }),
    panVerified: z
      .boolean()
      .refine(
        (val) => val === true,
        'Please wait for PAN verification to complete before continuing',
      ),
    aadhaarNumber: z
      .string({ required_error: 'Aadhaar number is required' })
      .transform((val) => val.replace(/[\s-]/g, ''))
      .superRefine((val, ctx) => {
        const result = validateAadhaar(val);
        if (!result.valid) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: result.error,
          });
        }
      }),
    aadhaarVerified: z
      .boolean()
      .refine(
        (val) => val === true,
        'Please wait for Aadhaar verification to complete before continuing',
      ),
    aadhaarConsent: z
      .boolean()
      .refine(
        (val) => val === true,
        'Explicit Aadhaar verification consent is required per RBI guidelines',
      ),
    voterId: z
      .string()
      .optional()
      .default('')
      .transform((val) => val.trim().toUpperCase())
      .superRefine((val, ctx) => {
        const result = validateVoterId(val);
        if (!result.valid) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: result.error,
          });
        }
      }),
    passportNumber: z
      .string()
      .optional()
      .default('')
      .transform((val) => val.trim().toUpperCase())
      .superRefine((val, ctx) => {
        const result = validatePassport(val);
        if (!result.valid) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: result.error,
          });
        }
      }),
  });
}

export default createStep3Schema;
