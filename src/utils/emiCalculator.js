/**
 * Indian numbering currency formatter and RBI-compliant EMI / pre-approval calculator.
 */

export const INTEREST_RATES = Object.freeze({
  Personal: 10.5,
  Home: 8.5,
  Business: 14.0,
});

export const PROCESSING_FEE_RATE = 0.01;
export const MIN_PROCESSING_FEE = 2000;
export const MAX_PROCESSING_FEE = 25000;
export const EMI_INCOME_WARNING_RATIO = 0.5;

/**
 * Formats an integer or decimal part using the Indian numbering system (xx,xx,xxx).
 *
 * @param {string} integerDigits
 * @returns {string}
 */
function groupIndianDigits(integerDigits) {
  if (integerDigits.length <= 3) {
    return integerDigits;
  }

  const lastThree = integerDigits.slice(-3);
  const remaining = integerDigits.slice(0, -3);
  const groupedPrefix = remaining.replace(/\B(?=(\d{2})+(?!\d))/g, ',');
  return `${groupedPrefix},${lastThree}`;
}

/**
 * Formats a numeric value in Indian numbering system (e.g., ₹10,50,000).
 *
 * @param {number|string} value
 * @param {{ showSymbol?: boolean, decimals?: number }} [options]
 * @returns {string}
 */
export function formatIndianCurrency(value, options = {}) {
  const { showSymbol = true, decimals = 0 } = options;
  const numeric = typeof value === 'string' ? Number(value.replace(/[^0-9.-]/g, '')) : Number(value);

  if (!Number.isFinite(numeric)) {
    return showSymbol ? '₹0' : '0';
  }

  const isNegative = numeric < 0;
  const absValue = Math.abs(numeric);
  const fixed = absValue.toFixed(decimals);
  const [integerPart, decimalPart] = fixed.split('.');
  const formattedInt = groupIndianDigits(integerPart);
  const formattedNumber = decimalPart ? `${formattedInt}.${decimalPart}` : formattedInt;
  const prefix = `${isNegative ? '-' : ''}${showSymbol ? '₹' : ''}`;

  return `${prefix}${formattedNumber}`;
}

/**
 * Parses an Indian formatted currency string back into a finite number (or 0 if empty/invalid).
 *
 * @param {string|number} formattedValue
 * @returns {number}
 */
export function parseIndianCurrency(formattedValue) {
  if (typeof formattedValue === 'number') {
    return Number.isFinite(formattedValue) ? formattedValue : 0;
  }

  if (typeof formattedValue !== 'string') {
    return 0;
  }

  const cleaned = formattedValue.replace(/[₹,\s]/g, '');
  if (!cleaned || cleaned === '-') {
    return 0;
  }

  const parsed = Number(cleaned);
  return Number.isFinite(parsed) ? parsed : 0;
}

/**
 * Calculates processing fee: 1% of loan amount, clamped between ₹2,000 and ₹25,000.
 *
 * @param {number} loanAmount
 * @returns {number}
 */
export function calculateProcessingFee(loanAmount) {
  const amount = Number(loanAmount);
  if (!Number.isFinite(amount) || amount <= 0) {
    return MIN_PROCESSING_FEE;
  }

  const rawFee = Math.round(amount * PROCESSING_FEE_RATE);
  return Math.min(MAX_PROCESSING_FEE, Math.max(MIN_PROCESSING_FEE, rawFee));
}

/**
 * Calculates monthly EMI using reducing-balance formula:
 * EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)
 *
 * @param {number} principal
 * @param {number} annualRatePercent
 * @param {number} tenureMonths
 * @returns {number}
 */
export function calculateEMI(principal, annualRatePercent, tenureMonths) {
  const p = Number(principal);
  const n = Number(tenureMonths);
  const annualRate = Number(annualRatePercent);

  if (!Number.isFinite(p) || !Number.isFinite(n) || p <= 0 || n <= 0) {
    return 0;
  }

  if (!Number.isFinite(annualRate) || annualRate <= 0) {
    return Math.round(p / n);
  }

  const monthlyRate = annualRate / 12 / 100;
  const growthFactor = (1 + monthlyRate) ** n;
  const emi = (p * monthlyRate * growthFactor) / (growthFactor - 1);

  return Math.round(emi);
}

/**
 * Computes complete pre-approval financial summary including EMI-to-income affordability check.
 *
 * @param {{
 *   loanType: string,
 *   loanAmount: number,
 *   tenureMonths: number,
 *   monthlyIncome?: number,
 *   coApplicantIncome?: number,
 * }} params
 * @returns {{
 *   loanType: string,
 *   loanAmount: number,
 *   tenureMonths: number,
 *   annualInterestRate: number,
 *   monthlyEmi: number,
 *   totalPayable: number,
 *   totalInterestCost: number,
 *   processingFee: number,
 *   combinedMonthlyIncome: number,
 *   emiToIncomeRatio: number,
 *   isHighEmiRatio: boolean,
 * }}
 */
export function calculateLoanSummary({
  loanType,
  loanAmount,
  tenureMonths,
  monthlyIncome = 0,
  coApplicantIncome = 0,
}) {
  const safeAmount = Math.max(0, Number(loanAmount) || 0);
  const safeTenure = Math.max(0, Number(tenureMonths) || 0);
  const annualInterestRate = INTEREST_RATES[loanType] || INTEREST_RATES.Personal;
  const monthlyEmi = calculateEMI(safeAmount, annualInterestRate, safeTenure);
  const totalPayable = monthlyEmi * safeTenure;
  const totalInterestCost = Math.max(0, totalPayable - safeAmount);
  const processingFee = calculateProcessingFee(safeAmount);
  const combinedMonthlyIncome = Math.max(0, Number(monthlyIncome) || 0)
    + Math.max(0, Number(coApplicantIncome) || 0);

  const emiToIncomeRatio = combinedMonthlyIncome > 0
    ? monthlyEmi / combinedMonthlyIncome
    : 0;

  return {
    loanType,
    loanAmount: safeAmount,
    tenureMonths: safeTenure,
    annualInterestRate,
    monthlyEmi,
    totalPayable,
    totalInterestCost,
    processingFee,
    combinedMonthlyIncome,
    emiToIncomeRatio,
    isHighEmiRatio: combinedMonthlyIncome > 0 && emiToIncomeRatio > EMI_INCOME_WARNING_RATIO,
  };
}
