import { lazy } from 'react';
import { STEP_METADATA, getActiveSteps } from './stepMetadata';

const STEP_COMPONENTS = {
  loanType: lazy(() => import('../steps/Step1LoanType')),
  personal: lazy(() => import('../steps/Step2PersonalInfo')),
  kyc: lazy(() => import('../steps/Step3KYC')),
  address: lazy(() => import('../steps/Step4Address')),
  employment: lazy(() => import('../steps/Step5Employment')),
  coApplicant: lazy(() => import('../steps/Step6CoApplicant')),
  documents: lazy(() => import('../steps/Step7Documents')),
  review: lazy(() => import('../steps/Step8Review')),
};

/**
 * Central Step Registry pairing step metadata with React.lazy step components.
 */
export const STEP_REGISTRY = STEP_METADATA.map((meta) => ({
  ...meta,
  component: STEP_COMPONENTS[meta.id],
}));

export function getStepComponent(stepId) {
  return STEP_COMPONENTS[stepId] || STEP_COMPONENTS.loanType;
}

export { getActiveSteps };
