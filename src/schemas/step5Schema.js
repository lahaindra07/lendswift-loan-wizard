import { z } from 'zod';
import { validateGSTIN } from '../utils/validators';

export const EMPLOYMENT_TYPES = Object.freeze([
  'Salaried',
  'Self-Employed',
  'Business Owner',
]);

export const BUSINESS_TYPES = Object.freeze([
  'Sole Proprietorship',
  'Partnership',
  'Private Limited',
  'LLP',
  'Public Limited',
  'Freelance / Professional',
]);

export const POPULAR_COMPANIES = Object.freeze([
  'Tata Consultancy Services',
  'Infosys',
  'Wipro',
  'HCLTech',
  'HDFC Bank',
  'ICICI Bank',
  'Reliance Industries',
  'Larsen & Toubro',
  'Tech Mahindra',
  'Axis Bank',
  'State Bank of India',
  'Bajaj Finserv',
]);

const PIN_CODE_REGEX = /^[1-9][0-9]{5}$/;

const toNumber = (val) => (
  val === '' || val === null || val === undefined ? NaN : Number(val)
);

const yearsOfExperienceField = z.preprocess(
  toNumber,
  z
    .number({ invalid_type_error: 'Enter years of experience' })
    .min(0, 'Experience cannot be negative')
    .max(50, 'Experience cannot exceed 50 years'),
);

const sharedBusinessFields = {
  yearsOfExperience: yearsOfExperienceField,
  businessName: z
    .string({ required_error: 'Business name is required' })
    .trim()
    .min(2, 'Business name must be at least 2 characters'),
  businessType: z
    .string({ required_error: 'Business type is required' })
    .min(1, 'Please select a business type'),
  annualTurnover: z.preprocess(
    toNumber,
    z
      .number({ invalid_type_error: 'Enter annual turnover' })
      .min(300000, 'Minimum annual turnover required is ₹3,00,000'),
  ),
  yearsInBusiness: z.preprocess(
    toNumber,
    z
      .number({ invalid_type_error: 'Enter years in business' })
      .min(2, 'Minimum 2 years in business is required')
      .max(50, 'Years in business cannot exceed 50'),
  ),
  businessAddressLine1: z
    .string({ required_error: 'Office/Business address is required' })
    .trim()
    .min(5, 'Office address Line 1 must be 5–200 characters')
    .max(200, 'Office address Line 1 cannot exceed 200 characters'),
  businessAddressLine2: z.string().optional().default(''),
  businessPinCode: z
    .string({ required_error: 'Office PIN code is required' })
    .trim()
    .regex(PIN_CODE_REGEX, 'Enter a valid 6-digit office PIN code'),
  businessCity: z
    .string({ required_error: 'Office city is required' })
    .trim()
    .min(2, 'Office city is required'),
  businessState: z
    .string({ required_error: 'Office state is required' })
    .trim()
    .min(2, 'Office state is required'),
};

const salariedSchema = z.object({
  employmentType: z.literal('Salaried'),
  yearsOfExperience: yearsOfExperienceField,
  companyName: z
    .string({ required_error: 'Company name is required' })
    .trim()
    .min(2, 'Company name must be at least 2 characters'),
  designation: z
    .string({ required_error: 'Designation is required' })
    .trim()
    .min(2, 'Designation must be at least 2 characters'),
  monthlyNetSalary: z.preprocess(
    toNumber,
    z
      .number({ invalid_type_error: 'Enter monthly net salary' })
      .min(15000, 'Minimum monthly net salary required is ₹15,000'),
  ),
});

const selfEmployedSchema = z.object({
  employmentType: z.literal('Self-Employed'),
  ...sharedBusinessFields,
  monthlyIncome: z.preprocess(
    toNumber,
    z
      .number({ invalid_type_error: 'Enter monthly income' })
      .min(10000, 'Minimum monthly income is ₹10,000'),
  ),
});

const businessOwnerSchema = z.object({
  employmentType: z.literal('Business Owner'),
  ...sharedBusinessFields,
  gstNumber: z
    .string({ required_error: 'GST Number (GSTIN) is required' })
    .transform((val) => val.trim().toUpperCase())
    .superRefine((val, ctx) => {
      const result = validateGSTIN(val);
      if (!result.valid) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: result.error,
        });
      }
    }),
});

export const baseEmploymentUnionSchema = z.discriminatedUnion('employmentType', [
  salariedSchema,
  selfEmployedSchema,
  businessOwnerSchema,
]);

/**
 * Purges stale sub-form fields whenever employmentType changes.
 *
 * @param {string} nextEmploymentType
 * @returns {Record<string, unknown>}
 */
export function getPurgedEmploymentFields(nextEmploymentType) {
  if (nextEmploymentType === 'Salaried') {
    return {
      employmentType: 'Salaried',
      businessName: '',
      businessType: '',
      annualTurnover: '',
      yearsInBusiness: '',
      monthlyIncome: '',
      gstNumber: '',
      businessAddressLine1: '',
      businessAddressLine2: '',
      businessPinCode: '',
      businessCity: '',
      businessState: '',
    };
  }

  if (nextEmploymentType === 'Self-Employed') {
    return {
      employmentType: 'Self-Employed',
      companyName: '',
      designation: '',
      monthlyNetSalary: '',
      gstNumber: '',
    };
  }

  return {
    employmentType: 'Business Owner',
    companyName: '',
    designation: '',
    monthlyNetSalary: '',
    monthlyIncome: '',
  };
}

/**
 * Creates Step 5 schema enforcing Business Loan restriction against Salaried employment.
 *
 * @param {Record<string, unknown>} [fullState={}]
 */
export function createStep5Schema(fullState = {}) {
  return baseEmploymentUnionSchema.superRefine((data, ctx) => {
    if (fullState?.loanType === 'Business' && data.employmentType === 'Salaried') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['employmentType'],
        message: 'Business loans require Self-Employed or Business Owner status',
      });
    }
  });
}

export default createStep5Schema;
