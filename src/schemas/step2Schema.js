import { z } from 'zod';
import {
  calculateCompletedAge,
  validateAge,
  validateMobile,
} from '../utils/validators';

export const GENDER_OPTIONS = Object.freeze(['Male', 'Female', 'Other']);
export const MARITAL_STATUS_OPTIONS = Object.freeze([
  'Single',
  'Married',
  'Divorced',
  'Widowed',
]);

const NAME_REGEX = /^[A-Za-z.\s]+$/;

function nameSchema(fieldLabel) {
  return z
    .string({ required_error: `${fieldLabel} is required` })
    .transform((val) => val.trim())
    .refine(
      (val) => val.length >= 2 && val.length <= 100,
      `${fieldLabel} must be between 2 and 100 characters`,
    )
    .refine(
      (val) => NAME_REGEX.test(val) && /[A-Za-z]/.test(val),
      `${fieldLabel} may contain letters, spaces, and periods only`,
    );
}

/**
 * Creates Step 2 Personal Information schema with exact age & cross-step maturity checks.
 *
 * @param {Record<string, unknown>} [fullState={}]
 */
export function createStep2Schema(fullState = {}) {
  return z
    .object({
      fullName: nameSchema('Full Name (as per PAN)'),
      dateOfBirth: z
        .string({ required_error: 'Date of Birth is required' })
        .min(1, 'Date of Birth is required')
        .superRefine((dob, ctx) => {
          const ageCheck = validateAge(dob, 21, 65);
          if (!ageCheck.valid) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: ageCheck.error,
            });
            return;
          }

          const tenureMonths = Number(fullState?.loanTenure || 0);
          if (tenureMonths > 0) {
            const age = calculateCompletedAge(dob);
            if (age !== null && age + tenureMonths / 12 > 65) {
              ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: `Applicant age (${age}) + loan tenure (${tenureMonths} months) exceeds 65 years`,
              });
            }
          }
        }),
      gender: z.enum(GENDER_OPTIONS, {
        required_error: 'Please select a gender',
        invalid_type_error: 'Please select a valid gender',
      }),
      maritalStatus: z.enum(MARITAL_STATUS_OPTIONS, {
        required_error: 'Please select marital status',
        invalid_type_error: 'Please select a valid marital status',
      }),
      fatherName: nameSchema("Father's Name"),
      motherName: nameSchema("Mother's Name"),
      email: z
        .string({ required_error: 'Email address is required' })
        .trim()
        .email('Please enter a valid email address'),
      emailVerified: z.boolean().optional().default(false),
      mobileNumber: z
        .string({ required_error: 'Mobile number is required' })
        .trim()
        .superRefine((val, ctx) => {
          const check = validateMobile(val);
          if (!check.valid) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: check.error,
            });
          }
        }),
      mobileOtpVerified: z.boolean().optional().default(false),
      alternateMobile: z
        .string()
        .optional()
        .default('')
        .transform((val) => val.trim()),
    })
    .superRefine((data, ctx) => {
      if (data.alternateMobile) {
        const altCheck = validateMobile(data.alternateMobile);
        if (!altCheck.valid) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['alternateMobile'],
            message: altCheck.error,
          });
        } else if (data.alternateMobile === data.mobileNumber) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ['alternateMobile'],
            message: 'Alternate mobile number must differ from primary mobile number',
          });
        }
      }
    });
}

export default createStep2Schema;
