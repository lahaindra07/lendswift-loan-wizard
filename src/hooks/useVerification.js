import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';

export const VERIFICATION_DELAY_MS = 1500;

/**
 * Simulates RBI/NSDL/UIDAI KYC verification on blur when format & checksum pass.
 *
 * @param {{ initialVerified?: boolean, delayMs?: number }} [options]
 */
export function useVerification(options = {}) {
  const { initialVerified = false, delayMs = VERIFICATION_DELAY_MS } = options;
  const [status, setStatus] = useState(initialVerified ? 'verified' : 'idle');
  const [verifiedValue, setVerifiedValue] = useState('');
  const timerRef = useRef(null);

  const clearPendingTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => () => clearPendingTimer(), [clearPendingTimer]);

  const resetVerification = useCallback(() => {
    clearPendingTimer();
    setStatus('idle');
    setVerifiedValue('');
  }, [clearPendingTimer]);

  const syncValue = useCallback(
    (currentValue) => {
      if (verifiedValue && currentValue !== verifiedValue) {
        clearPendingTimer();
        setStatus('idle');
        setVerifiedValue('');
      }
    },
    [verifiedValue, clearPendingTimer],
  );

  const triggerVerification = useCallback(
    (value, isFormatValid) => {
      clearPendingTimer();

      if (!value || !isFormatValid) {
        setStatus('idle');
        setVerifiedValue('');
        return;
      }

      if (status === 'verified' && verifiedValue === value) {
        return;
      }

      setStatus('verifying');
      timerRef.current = setTimeout(() => {
        setStatus('verified');
        setVerifiedValue(value);
        timerRef.current = null;
      }, delayMs);
    },
    [clearPendingTimer, delayMs, status, verifiedValue],
  );

  const markVerified = useCallback((value) => {
    clearPendingTimer();
    setStatus('verified');
    setVerifiedValue(value || '');
  }, [clearPendingTimer]);

  return {
    status,
    isVerifying: status === 'verifying',
    isVerified: status === 'verified',
    verifiedValue,
    triggerVerification,
    resetVerification,
    syncValue,
    markVerified,
  };
}

export default useVerification;
