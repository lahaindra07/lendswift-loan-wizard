import { useCallback, useState } from 'react';
import pinCodeData from '../utils/pinCodeData.json';

const uniqueStates = Array.from(
  new Set(Object.values(pinCodeData).map((entry) => entry.state)),
).sort((a, b) => a.localeCompare(b));

export const INDIAN_STATES_AND_UTS = Object.freeze(uniqueStates);

/**
 * Hook for Indian 6-digit PIN code lookup against static pinCodeData.json
 * covering all 28 states and 8 union territories.
 */
export function usePinCodeLookup() {
  const [pinLookupResult, setPinLookupResult] = useState(null);
  const [notFound, setNotFound] = useState(false);

  const lookupPinCode = useCallback((rawPin) => {
    const normalized = String(rawPin || '').trim();
    if (!/^[1-9][0-9]{5}$/.test(normalized)) {
      setPinLookupResult(null);
      setNotFound(false);
      return { found: false, data: null };
    }

    const match = pinCodeData[normalized] || null;
    if (!match) {
      setPinLookupResult(null);
      setNotFound(true);
      return { found: false, data: null };
    }

    const result = {
      pinCode: normalized,
      city: match.city,
      state: match.state,
      postOffice: match.postOffice,
    };

    setPinLookupResult(result);
    setNotFound(false);
    return { found: true, data: result };
  }, []);

  const checkStateMismatch = useCallback((selectedState, rawPin) => {
    const normalizedPin = String(rawPin || '').trim();
    const match = pinCodeData[normalizedPin];
    if (!match || !selectedState) {
      return { mismatch: false, expectedState: match?.state || null };
    }
    return {
      mismatch: match.state.toLowerCase() !== selectedState.trim().toLowerCase(),
      expectedState: match.state,
    };
  }, []);

  return {
    lookupPinCode,
    pinLookupResult,
    notFound,
    checkStateMismatch,
    statesList: INDIAN_STATES_AND_UTS,
  };
}

export default usePinCodeLookup;
