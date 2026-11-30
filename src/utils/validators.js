/**
 * Indian FinTech KYC & regulatory validation utilities for LendSwift.
 * Covers PAN entity-type validation, Aadhaar Verhoeff checksum,
 * GSTIN mod-36 checksum, Voter ID, Passport, Mobile, and DOB age boundaries.
 */

export const PAN_REGEX = /^[A-Z]{5}[0-9]{4}[A-Z]$/;
export const AADHAAR_REGEX = /^[2-9][0-9]{11}$/;
export const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/;
export const VOTER_ID_REGEX = /^[A-Z]{3}[0-9]{7}$/;
export const PASSPORT_REGEX = /^[A-Z][0-9]{7}$/;
export const MOBILE_REGEX = /^[6-9][0-9]{9}$/;
export const REFERRAL_CODE_REGEX = /^[A-Za-z0-9]{6,10}$/;

export const PAN_ENTITY_TYPES = Object.freeze({
  P: 'Individual',
  C: 'Company',
  H: 'Hindu Undivided Family (HUF)',
  F: 'Firm / Partnership',
  A: 'Association of Persons (AOP)',
  T: 'Trust',
  B: 'Body of Individuals (BOI)',
  L: 'Local Authority',
  J: 'Artificial Juridical Person',
  G: 'Government',
});

const ALLOWED_PAN_ENTITIES_BY_LOAN = Object.freeze({
  Personal: ['P'],
  Home: ['P'],
  Business: ['P', 'C', 'F'],
});

/**
 * Verhoeff algorithm multiplication table d(j, k).
 */
export const VERHOEFF_D = Object.freeze([
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 2, 3, 4, 0, 6, 7, 8, 9, 5],
  [2, 3, 4, 0, 1, 7, 8, 9, 5, 6],
  [3, 4, 0, 1, 2, 8, 9, 5, 6, 7],
  [4, 0, 1, 2, 3, 9, 5, 6, 7, 8],
  [5, 9, 8, 7, 6, 0, 4, 3, 2, 1],
  [6, 5, 9, 8, 7, 1, 0, 4, 3, 2],
  [7, 6, 5, 9, 8, 2, 1, 0, 4, 3],
  [8, 7, 6, 5, 9, 3, 2, 1, 0, 4],
  [9, 8, 7, 6, 5, 4, 3, 2, 1, 0],
]);

/**
 * Verhoeff algorithm permutation table p(pos, num).
 */
export const VERHOEFF_P = Object.freeze([
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  [1, 5, 7, 6, 2, 8, 3, 0, 9, 4],
  [5, 8, 0, 3, 7, 9, 6, 1, 4, 2],
  [8, 9, 1, 6, 0, 4, 3, 5, 2, 7],
  [9, 4, 5, 3, 1, 2, 6, 8, 7, 0],
  [4, 2, 8, 6, 5, 7, 3, 9, 0, 1],
  [2, 7, 9, 3, 8, 0, 6, 4, 1, 5],
  [7, 0, 4, 6, 9, 1, 3, 2, 5, 8],
]);

/**
 * Verhoeff inverse lookup table inv(j).
 */
export const VERHOEFF_INV = Object.freeze([0, 4, 3, 2, 1, 5, 6, 7, 8, 9]);

const GSTIN_CHARSET = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';

const VALID_GST_STATE_CODES = new Set([
  '01', '02', '03', '04', '05', '06', '07', '08', '09', '10',
  '11', '12', '13', '14', '15', '16', '17', '18', '19', '20',
  '21', '22', '23', '24', '25', '26', '27', '28', '29', '30',
  '31', '32', '33', '34', '35', '36', '37', '38', '97', '99',
]);

/**
 * Validates PAN format (AAAAA9999A) and 4th-character entity type against loan type.
 *
 * @param {string} rawPan
 * @param {string} [loanType='Personal']
 * @returns {{ valid: boolean, error?: string, entityType?: string }}
 */
export function validatePAN(rawPan, loanType = 'Personal') {
  if (typeof rawPan !== 'string') {
    return { valid: false, error: 'PAN number is required' };
  }

  const pan = rawPan.trim().toUpperCase();
  if (!PAN_REGEX.test(pan)) {
    return {
      valid: false,
      error: 'PAN must follow the format AAAAA9999A (5 letters, 4 digits, 1 letter)',
    };
  }

  const entityChar = pan.charAt(3);
  const allowedEntities = ALLOWED_PAN_ENTITIES_BY_LOAN[loanType] || ['P'];

  if (!allowedEntities.includes(entityChar)) {
    const allowedHint = loanType === 'Business'
      ? 'P for Individual, C for Company, F for Firm'
      : 'P for Individual';
    return {
      valid: false,
      error: `PAN 4th character must indicate entity type (${allowedHint})`,
    };
  }

  return {
    valid: true,
    entityType: PAN_ENTITY_TYPES[entityChar] || 'Unknown',
  };
}

/**
 * Computes the Verhoeff checksum across a numeric string.
 * A valid Verhoeff-protected number returns 0.
 *
 * @param {string} numericString
 * @returns {number}
 */
export function computeVerhoeffChecksum(numericString) {
  let c = 0;
  const { length } = numericString;

  for (let i = 0; i < length; i += 1) {
    const digit = Number(numericString.charAt(length - 1 - i));
    c = VERHOEFF_D[c][VERHOEFF_P[i % 8][digit]];
  }

  return c;
}

/**
 * Generates the Verhoeff check digit for a partial numeric string.
 *
 * @param {string} partialDigits
 * @returns {number}
 */
export function generateVerhoeffCheckDigit(partialDigits) {
  let c = 0;
  const { length } = partialDigits;

  for (let i = 0; i < length; i += 1) {
    const digit = Number(partialDigits.charAt(length - 1 - i));
    c = VERHOEFF_D[c][VERHOEFF_P[(i + 1) % 8][digit]];
  }

  return VERHOEFF_INV[c];
}

/**
 * Validates a 12-digit Aadhaar number using UIDAI prefix rules and full Verhoeff checksum.
 *
 * @param {string} rawAadhaar
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateAadhaar(rawAadhaar) {
  if (typeof rawAadhaar !== 'string') {
    return { valid: false, error: 'Aadhaar number is required' };
  }

  const aadhaar = rawAadhaar.replace(/[\s-]/g, '');
  if (!/^[0-9]{12}$/.test(aadhaar)) {
    return { valid: false, error: 'Aadhaar must be exactly 12 digits' };
  }

  if (!AADHAAR_REGEX.test(aadhaar)) {
    return {
      valid: false,
      error: 'Invalid Aadhaar number: cannot start with 0 or 1',
    };
  }

  if (computeVerhoeffChecksum(aadhaar) !== 0) {
    return {
      valid: false,
      error: 'Invalid Aadhaar number: Verhoeff checksum verification failed',
    };
  }

  return { valid: true };
}

/**
 * Computes the expected 15th check character for the first 14 characters of a GSTIN.
 *
 * @param {string} gstinPrefix14
 * @returns {string}
 */
export function computeGSTINCheckDigit(gstinPrefix14) {
  let sum = 0;

  for (let i = 0; i < 14; i += 1) {
    const codePoint = GSTIN_CHARSET.indexOf(gstinPrefix14.charAt(i));
    const factor = i % 2 === 0 ? 1 : 2;
    const product = codePoint * factor;
    sum += Math.floor(product / 36) + (product % 36);
  }

  const checkCodePoint = (36 - (sum % 36)) % 36;
  return GSTIN_CHARSET.charAt(checkCodePoint);
}

/**
 * Validates a 15-character Indian GSTIN (state code, embedded PAN, Z marker, and mod-36 checksum).
 *
 * @param {string} rawGstin
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateGSTIN(rawGstin) {
  if (typeof rawGstin !== 'string') {
    return { valid: false, error: 'GSTIN is required' };
  }

  const gstin = rawGstin.trim().toUpperCase();
  if (!GSTIN_REGEX.test(gstin)) {
    return {
      valid: false,
      error: 'GSTIN must be 15 characters (2-digit state + 10-char PAN + entity + Z + check digit)',
    };
  }

  const stateCode = gstin.slice(0, 2);
  if (!VALID_GST_STATE_CODES.has(stateCode)) {
    return {
      valid: false,
      error: `Invalid GST state code "${stateCode}"`,
    };
  }

  const expectedCheck = computeGSTINCheckDigit(gstin.slice(0, 14));
  if (gstin.charAt(14) !== expectedCheck) {
    return {
      valid: false,
      error: 'Invalid GSTIN checksum digit',
    };
  }

  return { valid: true };
}

/**
 * Parses a YYYY-MM-DD date string into a local Date at midnight without timezone shift.
 *
 * @param {string} dateStr
 * @returns {Date|null}
 */
export function parseISODateLocal(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return null;
  }

  const [year, month, day] = dateStr.split('-').map(Number);
  const parsed = new Date(year, month - 1, day);

  if (
    parsed.getFullYear() !== year
    || parsed.getMonth() !== month - 1
    || parsed.getDate() !== day
  ) {
    return null;
  }

  return parsed;
}

/**
 * Calculates completed integer age in years on a reference date.
 *
 * @param {string} dobString
 * @param {Date} [referenceDate=new Date()]
 * @returns {number|null}
 */
export function calculateCompletedAge(dobString, referenceDate = new Date()) {
  const dob = parseISODateLocal(dobString);
  if (!dob) {
    return null;
  }

  let age = referenceDate.getFullYear() - dob.getFullYear();
  const monthDiff = referenceDate.getMonth() - dob.getMonth();
  const dayDiff = referenceDate.getDate() - dob.getDate();

  if (monthDiff < 0 || (monthDiff === 0 && dayDiff < 0)) {
    age -= 1;
  }

  return age;
}

/**
 * Validates that applicant age is strictly within [minAge, maxAge] years on the reference date.
 *
 * @param {string} dobString
 * @param {number} [minAge=21]
 * @param {number} [maxAge=65]
 * @param {Date} [referenceDate=new Date()]
 * @returns {{ valid: boolean, age: number|null, error?: string }}
 */
export function validateAge(
  dobString,
  minAge = 21,
  maxAge = 65,
  referenceDate = new Date(),
) {
  const age = calculateCompletedAge(dobString, referenceDate);
  if (age === null) {
    return { valid: false, age: null, error: 'Please enter a valid date of birth' };
  }

  if (age < minAge) {
    return {
      valid: false,
      age,
      error: `Applicant must be at least ${minAge} years old`,
    };
  }

  if (age > maxAge) {
    return {
      valid: false,
      age,
      error: `Applicant must be ${maxAge} years old or younger`,
    };
  }

  return { valid: true, age };
}

/**
 * Validates optional Voter ID (EPIC) format: 3 uppercase letters + 7 digits.
 *
 * @param {string} rawVoterId
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateVoterId(rawVoterId) {
  if (!rawVoterId || !rawVoterId.trim()) {
    return { valid: true };
  }
  const normalized = rawVoterId.trim().toUpperCase();
  if (!VOTER_ID_REGEX.test(normalized)) {
    return { valid: false, error: 'Voter ID must be 3 letters followed by 7 digits' };
  }
  return { valid: true };
}

/**
 * Validates optional Indian Passport number format: 1 uppercase letter + 7 digits.
 *
 * @param {string} rawPassport
 * @returns {{ valid: boolean, error?: string }}
 */
export function validatePassport(rawPassport) {
  if (!rawPassport || !rawPassport.trim()) {
    return { valid: true };
  }
  const normalized = rawPassport.trim().toUpperCase();
  if (!PASSPORT_REGEX.test(normalized)) {
    return { valid: false, error: 'Passport must be 1 letter followed by 7 digits' };
  }
  return { valid: true };
}

/**
 * Validates a 10-digit Indian mobile number starting with 6-9.
 *
 * @param {string} rawMobile
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateMobile(rawMobile) {
  if (typeof rawMobile !== 'string' || !MOBILE_REGEX.test(rawMobile.trim())) {
    return {
      valid: false,
      error: 'Enter a valid 10-digit Indian mobile number starting with 6-9',
    };
  }
  return { valid: true };
}
