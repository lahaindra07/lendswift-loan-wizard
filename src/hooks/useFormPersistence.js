import { useCallback, useEffect, useState } from 'react';
import { decryptData } from '../utils/encryption';
import {
  DRAFT_STORAGE_PREFIX,
  DRAFT_VERSION,
  getDraftStorageKey,
} from './useAutoSave';

export const DRAFT_MAX_AGE_MS = 72 * 60 * 60 * 1000;

/**
 * Removes a draft entry from localStorage for a given loan type.
 *
 * @param {string} loanType
 */
export function removeDraftByLoanType(loanType) {
  try {
    localStorage.removeItem(getDraftStorageKey(loanType));
  } catch {
    // Ignore storage access errors in restricted modes
  }
}

/**
 * Removes all LendSwift draft entries from localStorage.
 */
export function removeAllDrafts() {
  try {
    const keysToRemove = [];
    for (let i = 0; i < localStorage.length; i += 1) {
      const key = localStorage.key(i);
      if (key && key.startsWith(DRAFT_STORAGE_PREFIX)) {
        keysToRemove.push(key);
      }
    }
    keysToRemove.forEach((key) => localStorage.removeItem(key));
  } catch {
    // Ignore storage access errors in restricted modes
  }
}

/**
 * Loads, decrypts, and validates recent (< 72h) drafts from localStorage on mount.
 * Purges expired, tampered, or schema-invalid drafts automatically.
 */
export function useFormPersistence({ validateDraft } = {}) {
  const [pendingDraft, setPendingDraft] = useState(null);
  const [isCheckingDraft, setIsCheckingDraft] = useState(true);
  const [persistenceNotice, setPersistenceNotice] = useState('');

  useEffect(() => {
    let isCancelled = false;

    async function inspectStoredDrafts() {
      const candidateKeys = [];
      try {
        for (let i = 0; i < localStorage.length; i += 1) {
          const key = localStorage.key(i);
          if (key && key.startsWith(DRAFT_STORAGE_PREFIX)) {
            candidateKeys.push(key);
          }
        }
      } catch {
        if (!isCancelled) {
          setIsCheckingDraft(false);
        }
        return;
      }

      if (candidateKeys.length === 0) {
        if (!isCancelled) {
          setIsCheckingDraft(false);
        }
        return;
      }

      const validDrafts = [];
      let foundCorrupted = false;

      const checks = candidateKeys.map(async (key) => {
        try {
          const raw = localStorage.getItem(key);
          if (!raw) {
            return;
          }

          const parsed = JSON.parse(raw);
          const ageMs = Date.now() - Number(parsed?.timestamp || 0);
          if (
            parsed?.version !== DRAFT_VERSION
            || !Number.isFinite(parsed?.timestamp)
            || ageMs < 0
            || ageMs >= DRAFT_MAX_AGE_MS
          ) {
            localStorage.removeItem(key);
            return;
          }

          const decrypted = await decryptData(parsed.encrypted);
          if (
            !decrypted
            || typeof decrypted !== 'object'
            || !decrypted.formData
            || !decrypted.loanType
          ) {
            throw new Error('Malformed decrypted draft structure');
          }

          if (typeof validateDraft === 'function' && !validateDraft(decrypted.formData)) {
            throw new Error('Draft failed schema validation');
          }

          validDrafts.push({
            storageKey: key,
            loanType: decrypted.loanType,
            step: Number(decrypted.step) || 1,
            timestamp: parsed.timestamp,
            formData: decrypted.formData,
          });
        } catch {
          localStorage.removeItem(key);
          foundCorrupted = true;
        }
      });

      await Promise.all(checks);

      if (isCancelled) {
        return;
      }

      if (validDrafts.length > 0) {
        validDrafts.sort((a, b) => b.timestamp - a.timestamp);
        setPendingDraft(validDrafts[0]);
      } else if (foundCorrupted) {
        setPersistenceNotice('Previous draft could not be verified and was cleared for your security.');
      }

      setIsCheckingDraft(false);
    }

    inspectStoredDrafts();

    return () => {
      isCancelled = true;
    };
  }, [validateDraft]);

  const resumeDraft = useCallback(() => {
    const draft = pendingDraft;
    setPendingDraft(null);
    return draft;
  }, [pendingDraft]);

  const discardDraft = useCallback(() => {
    if (pendingDraft?.storageKey) {
      try {
        localStorage.removeItem(pendingDraft.storageKey);
      } catch {
        // Ignore storage errors
      }
    }
    setPendingDraft(null);
  }, [pendingDraft]);

  const clearDraft = useCallback((loanType) => {
    removeDraftByLoanType(loanType);
    setPendingDraft(null);
  }, []);

  return {
    pendingDraft,
    isCheckingDraft,
    persistenceNotice,
    dismissNotice: () => setPersistenceNotice(''),
    resumeDraft,
    discardDraft,
    clearDraft,
    clearAllDrafts: removeAllDrafts,
  };
}

export default useFormPersistence;
