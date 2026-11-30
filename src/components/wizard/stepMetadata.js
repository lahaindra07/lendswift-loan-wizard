import { isCoApplicantStepActive } from '../../schemas/step6Schema';

/**
 * Pure metadata definitions for the 8 LendSwift wizard steps (cycle-free).
 */
export const STEP_METADATA = [
  {
    id: 'loanType',
    order: 1,
    title: 'Loan Type & Amount',
    shortTitle: 'Loan',
    isVisible: () => true,
  },
  {
    id: 'personal',
    order: 2,
    title: 'Personal Information',
    shortTitle: 'Personal',
    isVisible: () => true,
  },
  {
    id: 'kyc',
    order: 3,
    title: 'Identity Verification (KYC)',
    shortTitle: 'KYC',
    isVisible: () => true,
  },
  {
    id: 'address',
    order: 4,
    title: 'Address Details',
    shortTitle: 'Address',
    isVisible: () => true,
  },
  {
    id: 'employment',
    order: 5,
    title: 'Employment & Income',
    shortTitle: 'Income',
    isVisible: () => true,
  },
  {
    id: 'coApplicant',
    order: 6,
    title: 'Co-Applicant & Guarantor',
    shortTitle: 'Co-App',
    isVisible: (formData) => isCoApplicantStepActive(formData),
  },
  {
    id: 'documents',
    order: 7,
    title: 'Documents & E-Signature',
    shortTitle: 'Docs',
    isVisible: () => true,
  },
  {
    id: 'review',
    order: 8,
    title: 'Review & Pre-Approval',
    shortTitle: 'Review',
    isVisible: () => true,
  },
];

export function getActiveSteps(formData) {
  return STEP_METADATA.filter((step) => step.isVisible(formData));
}
