import { z } from 'zod';
import { calculateLoanSummary } from '../utils/emiCalculator';
import { isCoApplicantStepActive } from './step6Schema';

/**
 * Computes primary applicant + optional co-applicant monthly income from wizard state.
 *
 * @param {Record<string, unknown>} formState
 * @returns {{ primaryMonthlyIncome: number, coApplicantMonthlyIncome: number }}
 */
export function getCombinedIncomeMetrics(formState = {}) {
  let primaryMonthlyIncome = 0;

  if (formState.employmentType === 'Salaried') {
    primaryMonthlyIncome = Number(formState.monthlyNetSalary || 0);
  } else if (formState.employmentType === 'Self-Employed') {
    primaryMonthlyIncome = Number(formState.monthlyIncome || 0);
  } else if (formState.employmentType === 'Business Owner') {
    primaryMonthlyIncome = Math.round(Number(formState.annualTurnover || 0) / 12);
  }

  const coApplicantMonthlyIncome = isCoApplicantStepActive(formState)
    ? Number(formState.coApplicantMonthlyIncome || 0)
    : 0;

  return { primaryMonthlyIncome, coApplicantMonthlyIncome };
}

/**
 * Creates Step 8 RBI Compliance Consent & Submission schema.
 *
 * @param {Record<string, unknown>} [fullState={}]
 */
export function createStep8Schema(fullState = {}) {
  const { primaryMonthlyIncome, coApplicantMonthlyIncome } = getCombinedIncomeMetrics(fullState);
  const summary = calculateLoanSummary({
    loanType: fullState?.loanType || 'Personal',
    loanAmount: fullState?.loanAmount || 0,
    tenureMonths: fullState?.loanTenure || 12,
    monthlyIncome: primaryMonthlyIncome,
    coApplicantIncome: coApplicantMonthlyIncome,
  });

  return z
    .object({
      consentAccuracy: z
        .boolean()
        .refine((val) => val === true, 'Please confirm the accuracy of all submitted details'),
      consentCreditCheck: z
        .boolean()
        .refine((val) => val === true, 'Credit bureau (CIBIL/Equifax) authorization is required'),
      consentTerms: z
        .boolean()
        .refine((val) => val === true, 'Please agree to the Terms & Conditions and KFS'),
      consentCommunication: z
        .boolean()
        .refine((val) => val === true, 'Please authorize LendSwift to contact you'),
      consentHighEmi: z.boolean().optional().default(false),
    })
    .superRefine((data, ctx) => {
      if (summary.isHighEmiRatio && !data.consentHighEmi) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['consentHighEmi'],
          message: 'Please acknowledge the high EMI-to-income affordability warning',
        });
      }
    });
}

export default createStep8Schema;
