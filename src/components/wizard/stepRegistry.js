import { lazy } from 'react';
import { isCoApplicantStepActive } from '../../schemas/step6Schema';

const Step1LoanType = lazy(() => import('../steps/Step1LoanType'));
const Step2PersonalInfo = lazy(() => import('../steps/Step2PersonalInfo'));
const Step3KYC = lazy(() => import('../steps/Step3KYC'));
const Step4Address = lazy(() => import('../steps/Step4Address'));
const Step5Employment = lazy(() => import('../steps/Step5Employment'));
const Step6CoApplicant = lazy(() => import('../steps/Step6CoApplicant'));
const Step7Documents = lazy(() => import('../steps/Step7Documents'));
const Step8Review = lazy(() => import('../steps/Step8Review'));

/**
 * Central Step Registry driving dynamic visibility, lazy loading, and progress labels.
 */
export const STEP_REGISTRY = [
  {
    id: 'loanType',
    order: 1,
    title: 'Loan Type & Amount',
    shortTitle: 'Loan',
    component: Step1LoanType,
    isVisible: () => true,
  },
  {
    id: 'personal',
    order: 2,
    title: 'Personal Information',
    shortTitle: 'Personal',
    component: Step2PersonalInfo,
    isVisible: () => true,
  },
  {
    id: 'kyc',
    order: 3,
    title: 'Identity Verification (KYC)',
    shortTitle: 'KYC',
    component: Step3KYC,
    isVisible: () => true,
  },
  {
    id: 'address',
    order: 4,
    title: 'Address Details',
    shortTitle: 'Address',
    component: Step4Address,
    isVisible: () => true,
  },
  {
    id: 'employment',
    order: 5,
    title: 'Employment & Income',
    shortTitle: 'Income',
    component: Step5Employment,
    isVisible: () => true,
  },
  {
    id: 'coApplicant',
    order: 6,
    title: 'Co-Applicant & Guarantor',
    shortTitle: 'Co-App',
    component: Step6CoApplicant,
    isVisible: (formData) => isCoApplicantStepActive(formData),
  },
  {
    id: 'documents',
    order: 7,
    title: 'Documents & E-Signature',
    shortTitle: 'Docs',
    component: Step7Documents,
    isVisible: () => true,
  },
  {
    id: 'review',
    order: 8,
    title: 'Review & Pre-Approval',
    shortTitle: 'Review',
    component: Step8Review,
    isVisible: () => true,
  },
];

/**
 * Returns currently active steps in sequential display order.
 *
 * @param {Record<string, unknown>} formData
 */
export function getActiveSteps(formData) {
  return STEP_REGISTRY.filter((step) => step.isVisible(formData));
}

export function getStepDefinition(stepId) {
  return STEP_REGISTRY.find((step) => step.id === stepId) || STEP_REGISTRY[0];
}
