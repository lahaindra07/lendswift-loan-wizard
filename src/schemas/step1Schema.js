import { z } from 'zod';
import { formatIndianCurrency } from '../utils/emiCalculator';
import {
  calculateCompletedAge,
  REFERRAL_CODE_REGEX,
} from '../utils/validators';

export const LOAN_TYPES = Object.freeze(['Personal', 'Home', 'Business']);

export const LOAN_LIMITS = Object.freeze({
  Personal: {
    minAmount: 50000,
    maxAmount: 1000000,
    minTenure: 12,
    maxTenure: 60,
  },
  Home: {
    minAmount: 50000,
    maxAmount: 10000000,
    minTenure: 60,
    maxTenure: 360,
  },
  Business: {
    minAmount: 50000,
    maxAmount: 5000000,
    minTenure: 12,
    maxTenure: 120,
  },
});

export const LOAN_PURPOSES = Object.freeze({
  Personal: [
    'Medical Emergency',
    'Wedding / Family Event',
    'Education',
    'Travel',
    'Debt Consolidation',
    'Home Renovation',
    'Other',
  ],
  Home: [
    'New Home Purchase',
    'Resale Property Purchase',
    'Home Construction',
    'Plot + Construction',
    'Home Extension',
  ],
  Business: [
    'Working Capital',
    'Equipment / Machinery Purchase',
    'Business Expansion',
    'Inventory Financing',
    'Commercial Property',
  ],
});

/**
 * Dynamically caps maximum loan tenure so Applicant Age + (Tenure / 12) <= 65 years.
 *
 * @param {string} loanType
 * @param {string} [dateOfBirth]
 * @returns {number}
 */
export function getEffectiveMaxTenure(loanType, dateOfBirth) {
  const limits = LOAN_LIMITS[loanType] || LOAN_LIMITS.Personal;
  const age = calculateCompletedAge(dateOfBirth);

  if (age === null || age < 21 || age > 65) {
    return limits.maxTenure;
  }

  const remainingMonthsUntil65 = Math.max(0, (65 - age) * 12);
  return Math.min(limits.maxTenure, remainingMonthsUntil65);
}

/**
 * Creates the Step 1 Zod schema synchronized with cross-step age/tenure limits.
 *
 * @param {Record<string, unknown>} [fullState={}]
 */
export function createStep1Schema(fullState = {}) {
  return z
    .object({
      loanType: z.enum(LOAN_TYPES, {
        required_error: 'Please select a loan type',
        invalid_type_error: 'Please select a valid loan type',
      }),
      loanAmount: z.preprocess(
        (val) => (val === '' || val === null || val === undefined ? NaN : Number(val)),
        z
          .number({ invalid_type_error: 'Please enter a valid loan amount' })
          .min(50000, 'Minimum loan amount is ₹50,000'),
      ),
      loanTenure: z.preprocess(
        (val) => (val === '' || val === null || val === undefined ? NaN : Number(val)),
        z
          .number({ invalid_type_error: 'Please select a loan tenure' })
          .int('Tenure must be in whole months'),
      ),
      loanPurpose: z
        .string({ required_error: 'Please select a loan purpose' })
        .min(1, 'Please select a loan purpose'),
      referralCode: z
        .string()
        .optional()
        .default('')
        .refine(
          (val) => !val.trim() || REFERRAL_CODE_REGEX.test(val.trim()),
          'Referral code must be 6–10 alphanumeric characters',
        ),
    })
    .superRefine((data, ctx) => {
      const limits = LOAN_LIMITS[data.loanType] || LOAN_LIMITS.Personal;
      const validPurposes = LOAN_PURPOSES[data.loanType] || [];

      if (data.loanAmount > limits.maxAmount) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['loanAmount'],
          message: `Maximum ${data.loanType} loan amount is ${formatIndianCurrency(limits.maxAmount)}`,
        });
      }

      const ageMaxTenure = getEffectiveMaxTenure(data.loanType, fullState?.dateOfBirth);
      const effectiveMin = Math.min(limits.minTenure, ageMaxTenure);

      if (data.loanTenure < effectiveMin) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['loanTenure'],
          message: `Minimum tenure for ${data.loanType} loan is ${limits.minTenure} months`,
        });
      } else if (data.loanTenure > limits.maxTenure) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['loanTenure'],
          message: `Maximum tenure for ${data.loanType} loan is ${limits.maxTenure} months`,
        });
      } else if (data.loanTenure > ageMaxTenure) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['loanTenure'],
          message: `Applicant age + tenure cannot exceed 65 years (max ${ageMaxTenure} months)`,
        });
      }

      if (!validPurposes.includes(data.loanPurpose)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['loanPurpose'],
          message: `Please select a valid purpose for ${data.loanType} Loan`,
        });
      }
    });
}

export default createStep1Schema;
