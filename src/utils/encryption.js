/**
 * Web Crypto API AES-256-GCM authenticated encryption utilities for draft persistence.
 * Ensures zero plaintext PII is written to localStorage and detects tampering on reload.
 */

const ENCRYPTION_VERSION = '1.0';
const PBKDF2_ITERATIONS = 100000;
const SALT_BYTE_LENGTH = 16;
const IV_BYTE_LENGTH = 12;
const DEFAULT_KEY_MATERIAL = 'lendswift-rbi-nbfc-draft-encryption-v1';

/**
 * Returns the Web Crypto SubtleCrypto interface if available in the current runtime.
 *
 * @returns {SubtleCrypto}
 */
function getSubtleCrypto() {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi || !cryptoApi.subtle) {
    throw new Error('Web Crypto API (SubtleCrypto) is not available in this environment');
  }
  return cryptoApi.subtle;
}

/**
 * Checks whether Web Crypto AES-256-GCM encryption is supported.
 *
 * @returns {boolean}
 */
export function isWebCryptoAvailable() {
  return Boolean(
    globalThis.crypto
      && globalThis.crypto.subtle
      && globalThis.crypto.getRandomValues,
  );
}

/**
 * Converts a Uint8Array into a Base64 string without stack overflow on large buffers.
 *
 * @param {Uint8Array} bytes
 * @returns {string}
 */
function bytesToBase64(bytes) {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

/**
 * Converts a Base64 string back into a Uint8Array.
 *
 * @param {string} base64
 * @returns {Uint8Array}
 */
function base64ToBytes(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/**
 * Derives an AES-256-GCM CryptoKey from passphrase material and a per-payload random salt.
 *
 * @param {string} secret
 * @param {Uint8Array} salt
 * @param {KeyUsage[]} usages
 * @returns {Promise<CryptoKey>}
 */
async function deriveAesKey(secret, salt, usages) {
  const subtle = getSubtleCrypto();
  const encoder = new TextEncoder();

  const baseKey = await subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'PBKDF2' },
    false,
    ['deriveKey'],
  );

  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    {
      name: 'AES-GCM',
      length: 256,
    },
    false,
    usages,
  );
}

/**
 * Encrypts a JSON-serializable payload using AES-256-GCM with random salt and IV.
 *
 * @param {unknown} payload
 * @param {string} [secret=DEFAULT_KEY_MATERIAL]
 * @returns {Promise<{
 *   version: string,
 *   alg: string,
 *   salt: string,
 *   iv: string,
 *   ciphertext: string,
 * }>}
 */
export async function encryptData(payload, secret = DEFAULT_KEY_MATERIAL) {
  const subtle = getSubtleCrypto();
  const encoder = new TextEncoder();
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(SALT_BYTE_LENGTH));
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_BYTE_LENGTH));
  const aesKey = await deriveAesKey(secret, salt, ['encrypt']);

  const plaintextBytes = encoder.encode(JSON.stringify(payload));
  const encryptedBuffer = await subtle.encrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    plaintextBytes,
  );

  return {
    version: ENCRYPTION_VERSION,
    alg: 'AES-256-GCM',
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(encryptedBuffer)),
  };
}

/**
 * Decrypts an AES-256-GCM envelope and parses the embedded JSON payload.
 * Throws if the envelope is malformed or fails GCM authentication tag verification.
 *
 * @param {{
 *   version?: string,
 *   alg?: string,
 *   salt?: string,
 *   iv?: string,
 *   ciphertext?: string,
 * }} envelope
 * @param {string} [secret=DEFAULT_KEY_MATERIAL]
 * @returns {Promise<unknown>}
 */
export async function decryptData(envelope, secret = DEFAULT_KEY_MATERIAL) {
  if (
    !envelope
    || typeof envelope !== 'object'
    || envelope.version !== ENCRYPTION_VERSION
    || envelope.alg !== 'AES-256-GCM'
    || typeof envelope.salt !== 'string'
    || typeof envelope.iv !== 'string'
    || typeof envelope.ciphertext !== 'string'
  ) {
    throw new Error('Corrupted or unsupported encrypted payload envelope');
  }

  const subtle = getSubtleCrypto();
  const decoder = new TextDecoder();
  const salt = base64ToBytes(envelope.salt);
  const iv = base64ToBytes(envelope.iv);
  const ciphertext = base64ToBytes(envelope.ciphertext);

  if (salt.length !== SALT_BYTE_LENGTH || iv.length !== IV_BYTE_LENGTH) {
    throw new Error('Invalid cryptographic parameters in encrypted payload');
  }

  const aesKey = await deriveAesKey(secret, salt, ['decrypt']);
  const decryptedBuffer = await subtle.decrypt(
    { name: 'AES-GCM', iv },
    aesKey,
    ciphertext,
  );

  return JSON.parse(decoder.decode(decryptedBuffer));
}

/**
 * Overwrites sensitive object properties in memory when clearing PII on unmount.
 *
 * @param {Record<string, unknown>|null|undefined} sensitiveObject
 */
export function clearSensitiveFields(sensitiveObject) {
  if (!sensitiveObject || typeof sensitiveObject !== 'object') {
    return;
  }

  Object.keys(sensitiveObject).forEach((key) => {
    const value = sensitiveObject[key];
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      clearSensitiveFields(value);
    }
    Object.assign(sensitiveObject, { [key]: null });
  });
}
