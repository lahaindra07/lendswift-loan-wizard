import { z } from 'zod';
import {
  createStep1Schema,
  getEffectiveMaxTenure,
  LOAN_LIMITS,
  LOAN_TYPES,
} from './step1Schema';
import { createStep2Schema } from './step2Schema';
import { createStep3Schema } from './step3Schema';
import { createStep4Schema } from './step4Schema';
import { createStep5Schema } from './step5Schema';
import { createStep6Schema } from './step6Schema';
import { createStep7Schema } from './step7Schema';
import { createStep8Schema } from './step8Schema';

export const INITIAL_FORM_DATA = Object.freeze({
  // Step 1
  loanType: 'Personal',
  loanAmount: '',
  loanTenure: 24,
  loanPurpose: '',
  referralCode: '',

  // Step 2
  fullName: '',
  dateOfBirth: '',
  gender: '',
  maritalStatus: '',
  fatherName: '',
  motherName: '',
  email: '',
  emailVerified: false,
  mobileNumber: '',
  mobileOtpVerified: false,
  alternateMobile: '',

  // Step 3
  panNumber: '',
  panVerified: false,
  aadhaarNumber: '',
  aadhaarVerified: false,
  aadhaarConsent: false,
  voterId: '',
  passportNumber: '',

  // Step 4
  currentAddressLine1: '',
  currentAddressLine2: '',
  currentPinCode: '',
  currentCity: '',
  currentState: '',
  currentPostOffice: '',
  residenceType: '',
  monthlyRent: '',
  yearsAtCurrentAddress: '',
  previousAddressLine1: '',
  previousAddressLine2: '',
  previousPinCode: '',
  previousCity: '',
  previousState: '',
  sameAsPermanentAddress: true,
  permanentAddressLine1: '',
  permanentAddressLine2: '',
  permanentPinCode: '',
  permanentCity: '',
  permanentState: '',

  // Step 5
  employmentType: 'Salaried',
  yearsOfExperience: '',
  companyName: '',
  designation: '',
  monthlyNetSalary: '',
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

  // Step 6
  coApplicantName: '',
  coApplicantRelationship: '',
  coApplicantPan: '',
  coApplicantPanVerified: false,
  coApplicantMonthlyIncome: '',
  coApplicantConsent: false,
  coApplicantSignature: '',

  // Step 7
  documents: {},
  applicantSignature: '',

  // Step 8
  consentAccuracy: false,
  consentCreditCheck: false,
  consentTerms: false,
  consentCommunication: false,
  consentHighEmi: false,
});

const STEP_SCHEMA_BUILDERS = {
  loanType: createStep1Schema,
  personal: createStep2Schema,
  kyc: createStep3Schema,
  address: createStep4Schema,
  employment: createStep5Schema,
  coApplicant: createStep6Schema,
  documents: createStep7Schema,
  review: createStep8Schema,
};

/**
 * Dynamically builds the active step's Zod schema from full cross-step application state.
 *
 * @param {string} stepId
 * @param {Record<string, unknown>} [fullState={}]
 */
export function createStepSchema(stepId, fullState = {}) {
  const builder = STEP_SCHEMA_BUILDERS[stepId];
  if (!builder) {
    return z.object({});
  }
  return builder(fullState);
}

/**
 * Returns dynamically capped max tenure in months given loan type and applicant DOB.
 */
export function getMaxTenureForApplicant(loanType, dateOfBirth) {
  return getEffectiveMaxTenure(loanType, dateOfBirth);
}

const draftEnvelopeSchema = z.object({
  loanType: z.enum(LOAN_TYPES),
  loanAmount: z.union([z.number(), z.string()]).optional(),
  loanTenure: z.union([z.number(), z.string()]).optional(),
  fullName: z.string().optional(),
  email: z.string().optional(),
  mobileNumber: z.string().optional(),
  employmentType: z.enum(['Salaried', 'Self-Employed', 'Business Owner']).optional(),
});

/**
 * Validates decrypted draft state to detect tampered or corrupted localStorage payloads.
 *
 * @param {unknown} draftData
 * @returns {boolean}
 */
export function validateDraftState(draftData) {
  const structural = draftEnvelopeSchema.safeParse(draftData);
  if (!structural.success) {
    return false;
  }

  const limits = LOAN_LIMITS[draftData.loanType];
  if (draftData.loanAmount !== '' && draftData.loanAmount !== undefined) {
    const amount = Number(draftData.loanAmount);
    if (!Number.isFinite(amount) || amount < 0 || amount > limits.maxAmount * 2) {
      return false;
    }
  }

  return true;
}

export default createStepSchema;
