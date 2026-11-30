import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  clearSensitiveFields,
  encryptData,
  isWebCryptoAvailable,
} from '../utils/encryption';

export const AUTO_SAVE_DELAY_MS = 30000;
export const DRAFT_TOAST_DURATION_MS = 2000;
export const DRAFT_STORAGE_PREFIX = 'lendswift_draft_';
export const DRAFT_VERSION = '1.0';

export function getDraftStorageKey(loanType) {
  const safeType = String(loanType || 'Personal').replace(/[^a-zA-Z0-9_-]/g, '');
  return `${DRAFT_STORAGE_PREFIX}${safeType}`;
}

/**
 * Strips non-serializable File/Blob references before encrypting draft state.
 */
function sanitizeDraftForStorage(state) {
  const docs = state?.documents || {};
  const sanitizedDocs = {};

  Object.keys(docs).forEach((docKey) => {
    const entry = docs[docKey];
    if (entry && typeof entry === 'object') {
      sanitizedDocs[docKey] = {
        name: entry.name || entry.file?.name || '',
        size: entry.size || entry.file?.size || 0,
        originalSize: entry.originalSize || entry.file?.size || 0,
        compressedSize: entry.compressedSize || entry.file?.size || 0,
        status: entry.status || 'Uploaded',
        wasCompressed: Boolean(entry.wasCompressed),
      };
    } else {
      sanitizedDocs[docKey] = entry;
    }
  });

  return {
    ...state,
    documents: sanitizedDocs,
  };
}

/**
 * Debounced AES-256-GCM encrypted auto-save hook (30s debounce, 2s toast, PII cleanup on unmount).
 */
export function useAutoSave({
  formData,
  currentStep,
  enabled = true,
  delayMs = AUTO_SAVE_DELAY_MS,
}) {
  const [toastMessage, setToastMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const debounceTimerRef = useRef(null);
  const toastTimerRef = useRef(null);
  const latestStateRef = useRef(null);
  const hasMountedRef = useRef(false);

  const showSavedToast = useCallback((timestamp) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    const formattedTime = new Date(timestamp).toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setToastMessage(`Draft saved at ${formattedTime}`);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage('');
      toastTimerRef.current = null;
    }, DRAFT_TOAST_DURATION_MS);
  }, []);

  const persistDraft = useCallback(async (snapshot, step) => {
    if (!snapshot || !snapshot.loanType || !isWebCryptoAvailable()) {
      return false;
    }

    setIsSaving(true);
    try {
      const sanitized = sanitizeDraftForStorage(snapshot);
      const timestamp = Date.now();
      const encrypted = await encryptData({
        formData: sanitized,
        step,
        loanType: snapshot.loanType,
      });

      const record = {
        version: DRAFT_VERSION,
        timestamp,
        step,
        loanType: snapshot.loanType,
        encrypted,
      };

      localStorage.setItem(getDraftStorageKey(snapshot.loanType), JSON.stringify(record));
      showSavedToast(timestamp);
      return true;
    } catch {
      return false;
    } finally {
      setIsSaving(false);
    }
  }, [showSavedToast]);

  useEffect(() => {
    latestStateRef.current = formData;
  }, [formData]);

  useEffect(() => {
    if (!enabled) {
      return undefined;
    }

    if (!hasMountedRef.current) {
      hasMountedRef.current = true;
      return undefined;
    }

    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      persistDraft(latestStateRef.current, currentStep);
      debounceTimerRef.current = null;
    }, delayMs);

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [formData, currentStep, enabled, delayMs, persistDraft]);

  useEffect(() => () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    if (latestStateRef.current && typeof latestStateRef.current === 'object') {
      clearSensitiveFields({ ...latestStateRef.current });
      latestStateRef.current = null;
    }
  }, []);

  const saveNow = useCallback(
    () => persistDraft(latestStateRef.current, currentStep),
    [persistDraft, currentStep],
  );

  return {
    toastMessage,
    isSaving,
    saveNow,
  };
}

export default useAutoSave;
