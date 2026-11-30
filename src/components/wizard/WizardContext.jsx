import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { useAutoSave } from '../../hooks/useAutoSave';
import { useFormPersistence } from '../../hooks/useFormPersistence';
import {
  INITIAL_FORM_DATA,
  validateDraftState,
} from '../../schemas/schemaFactory';
import { LOAN_LIMITS, LOAN_PURPOSES } from '../../schemas/step1Schema';
import { getPurgedEmploymentFields } from '../../schemas/step5Schema';
import { validatePAN } from '../../utils/validators';
import { getActiveSteps } from './stepMetadata';

const WizardContext = createContext(null);

/**
 * Central state & navigation provider for the LendSwift multi-step loan wizard.
 */
export function WizardProvider({ children, autoSaveDelayMs }) {
  const [formData, setFormData] = useState({ ...INITIAL_FORM_DATA });
  const [currentStepId, setCurrentStepId] = useState('loanType');
  const [completedStepIds, setCompletedStepIds] = useState([]);
  const [returnToReview, setReturnToReview] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  const activeSteps = useMemo(() => getActiveSteps(formData), [formData]);

  const currentStepIndex = useMemo(() => {
    const idx = activeSteps.findIndex((step) => step.id === currentStepId);
    return idx >= 0 ? idx : 0;
  }, [activeSteps, currentStepId]);

  const currentStep = activeSteps[currentStepIndex] || activeSteps[0];

  const {
    toastMessage,
    isSaving,
    saveNow,
  } = useAutoSave({
    formData,
    currentStep: currentStep?.order || 1,
    enabled: !isSubmitted,
    delayMs: autoSaveDelayMs,
  });

  const {
    pendingDraft,
    isCheckingDraft,
    persistenceNotice,
    dismissNotice,
    resumeDraft,
    discardDraft,
    clearDraft,
    clearAllDrafts,
  } = useFormPersistence({ validateDraft: validateDraftState });

  const updateFormData = useCallback((partialUpdates) => {
    setFormData((prev) => {
      const next = { ...prev, ...partialUpdates };

      if (
        partialUpdates.employmentType
        && partialUpdates.employmentType !== prev.employmentType
      ) {
        Object.assign(next, getPurgedEmploymentFields(partialUpdates.employmentType));
      }

      if (partialUpdates.loanType && partialUpdates.loanType !== prev.loanType) {
        const nextLoanType = partialUpdates.loanType;
        const validPurposes = LOAN_PURPOSES[nextLoanType] || [];
        if (next.loanPurpose && !validPurposes.includes(next.loanPurpose)) {
          next.loanPurpose = '';
        }
        const limits = LOAN_LIMITS[nextLoanType];
        if (limits && next.loanTenure) {
          const clampedTenure = Math.min(
            limits.maxTenure,
            Math.max(limits.minTenure, Number(next.loanTenure)),
          );
          next.loanTenure = clampedTenure;
        }
        if (next.panNumber && !validatePAN(next.panNumber, nextLoanType).valid) {
          next.panVerified = false;
        }
      }

      return next;
    });
  }, []);

  const markStepCompleted = useCallback((stepId) => {
    setCompletedStepIds((prev) => (prev.includes(stepId) ? prev : [...prev, stepId]));
  }, []);

  const goToStep = useCallback((targetStepId, options = {}) => {
    const { fromReview = false } = options;
    setReturnToReview(fromReview);
    setCurrentStepId(targetStepId);
  }, []);

  const goToNextStep = useCallback(
    (stepUpdates) => {
      let nextData = formData;
      if (stepUpdates && typeof stepUpdates === 'object') {
        nextData = { ...formData, ...stepUpdates };
        updateFormData(stepUpdates);
      }

      markStepCompleted(currentStep.id);

      if (returnToReview && currentStep.id !== 'review') {
        setReturnToReview(false);
        setCurrentStepId('review');
        return;
      }

      const nextActiveSteps = getActiveSteps(nextData);
      const nextIdx = nextActiveSteps.findIndex((step) => step.id === currentStep.id);
      if (nextIdx >= 0 && nextIdx + 1 < nextActiveSteps.length) {
        setCurrentStepId(nextActiveSteps[nextIdx + 1].id);
      }
    },
    [formData, updateFormData, markStepCompleted, currentStep, returnToReview],
  );

  const goToPrevStep = useCallback(() => {
    if (returnToReview) {
      setReturnToReview(false);
      setCurrentStepId('review');
      return;
    }

    if (currentStepIndex > 0) {
      setCurrentStepId(activeSteps[currentStepIndex - 1].id);
    }
  }, [activeSteps, currentStepIndex, returnToReview]);

  const resumeDraftApplication = useCallback(() => {
    const draft = resumeDraft();
    if (!draft) {
      return;
    }

    const restored = { ...INITIAL_FORM_DATA, ...draft.formData };
    setFormData(restored);
    const restoredActive = getActiveSteps(restored);
    const matchedStep = restoredActive.find((s) => s.order === draft.step)
      || restoredActive[0];
    const targetIdx = restoredActive.findIndex((s) => s.id === matchedStep.id);

    setCompletedStepIds(
      restoredActive.slice(0, Math.max(0, targetIdx)).map((s) => s.id),
    );
    setCurrentStepId(matchedStep.id);
    setReturnToReview(false);
  }, [resumeDraft]);

  const discardDraftApplication = useCallback(() => {
    discardDraft();
  }, [discardDraft]);

  const completeSubmission = useCallback(() => {
    setIsSubmitted(true);
    clearDraft(formData.loanType);
    clearAllDrafts();
  }, [clearDraft, clearAllDrafts, formData.loanType]);

  const resetWizard = useCallback(() => {
    clearAllDrafts();
    setFormData({ ...INITIAL_FORM_DATA });
    setCurrentStepId('loanType');
    setCompletedStepIds([]);
    setReturnToReview(false);
    setIsSubmitted(false);
  }, [clearAllDrafts]);

  const value = useMemo(
    () => ({
      formData,
      activeSteps,
      currentStep,
      currentStepId: currentStep?.id || 'loanType',
      currentStepIndex,
      completedStepIds,
      returnToReview,
      isSubmitted,
      toastMessage,
      isSaving,
      saveNow,
      pendingDraft,
      isCheckingDraft,
      persistenceNotice,
      dismissNotice,
      updateFormData,
      markStepCompleted,
      goToStep,
      goToNextStep,
      goToPrevStep,
      resumeDraftApplication,
      discardDraftApplication,
      completeSubmission,
      resetWizard,
    }),
    [
      formData,
      activeSteps,
      currentStep,
      currentStepIndex,
      completedStepIds,
      returnToReview,
      isSubmitted,
      toastMessage,
      isSaving,
      saveNow,
      pendingDraft,
      isCheckingDraft,
      persistenceNotice,
      dismissNotice,
      updateFormData,
      markStepCompleted,
      goToStep,
      goToNextStep,
      goToPrevStep,
      resumeDraftApplication,
      discardDraftApplication,
      completeSubmission,
      resetWizard,
    ],
  );

  return (
    <WizardContext.Provider value={value}>
      {children}
    </WizardContext.Provider>
  );
}

export function useWizard() {
  const ctx = useContext(WizardContext);
  if (!ctx) {
    throw new Error('useWizard must be used inside a WizardProvider');
  }
  return ctx;
}

export default WizardContext;
