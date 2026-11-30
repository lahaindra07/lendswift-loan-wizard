import { z } from 'zod';

const MB = 1024 * 1024;
const PDF_AND_IMAGE_ACCEPT = {
  'application/pdf': ['.pdf'],
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
};
const PDF_ONLY_ACCEPT = { 'application/pdf': ['.pdf'] };
const IMAGE_ONLY_ACCEPT = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
};

/**
 * Generates the dynamic document checklist based on Loan Type, Employment Type, and Step 3 PAN KYC.
 *
 * @param {Record<string, unknown>} [formState={}]
 */
export function getRequiredDocuments(formState = {}) {
  const { loanType, employmentType, panVerified } = formState;

  const docs = [
    {
      id: 'panCard',
      label: 'PAN Card Copy',
      required: !panVerified,
      waived: Boolean(panVerified),
      waivedNote: panVerified
        ? 'Optional: PAN already verified electronically in Step 3'
        : '',
      accept: PDF_AND_IMAGE_ACCEPT,
      maxSizeBytes: 5 * MB,
      allowedFormatsLabel: 'PDF, JPG, or PNG up to 5 MB',
    },
    {
      id: 'aadhaarFront',
      label: 'Aadhaar Card (Front)',
      required: true,
      accept: PDF_AND_IMAGE_ACCEPT,
      maxSizeBytes: 5 * MB,
      allowedFormatsLabel: 'PDF, JPG, or PNG up to 5 MB',
    },
    {
      id: 'aadhaarBack',
      label: 'Aadhaar Card (Back)',
      required: true,
      accept: PDF_AND_IMAGE_ACCEPT,
      maxSizeBytes: 5 * MB,
      allowedFormatsLabel: 'PDF, JPG, or PNG up to 5 MB',
    },
    {
      id: 'bankStatements',
      label: 'Bank Statements (Last 6 Months)',
      required: true,
      accept: PDF_ONLY_ACCEPT,
      maxSizeBytes: 10 * MB,
      allowedFormatsLabel: 'PDF only, up to 10 MB',
    },
    {
      id: 'photograph',
      label: 'Passport-size Photograph',
      required: true,
      accept: IMAGE_ONLY_ACCEPT,
      maxSizeBytes: 2 * MB,
      allowedFormatsLabel: 'JPG or PNG only, up to 2 MB',
    },
  ];

  if (employmentType === 'Salaried') {
    docs.push({
      id: 'salarySlips',
      label: 'Salary Slips (Last 3 Months)',
      required: true,
      accept: PDF_ONLY_ACCEPT,
      maxSizeBytes: 5 * MB,
      allowedFormatsLabel: 'PDF only, up to 5 MB',
    });
  }

  if (employmentType === 'Self-Employed' || employmentType === 'Business Owner') {
    docs.push({
      id: 'itrDocuments',
      label: 'Income Tax Returns / ITR (Last 2 Years)',
      required: true,
      accept: PDF_ONLY_ACCEPT,
      maxSizeBytes: 5 * MB,
      allowedFormatsLabel: 'PDF only, up to 5 MB',
    });
  }

  if (loanType === 'Home') {
    docs.push({
      id: 'propertyDocuments',
      label: 'Property Title & Sale Agreement Documents',
      required: true,
      accept: PDF_ONLY_ACCEPT,
      maxSizeBytes: 10 * MB,
      allowedFormatsLabel: 'PDF only, up to 10 MB',
    });
  }

  if (loanType === 'Business') {
    docs.push(
      {
        id: 'businessRegistration',
        label: 'Business Registration Certificate',
        required: true,
        accept: PDF_ONLY_ACCEPT,
        maxSizeBytes: 5 * MB,
        allowedFormatsLabel: 'PDF only, up to 5 MB',
      },
      {
        id: 'gstReturns',
        label: 'GST Returns (Last 4 Quarters)',
        required: true,
        accept: PDF_ONLY_ACCEPT,
        maxSizeBytes: 5 * MB,
        allowedFormatsLabel: 'PDF only, up to 5 MB',
      },
    );
  }

  return docs;
}

/**
 * Checks whether a single document slot has a valid uploaded file entry.
 */
export function hasUploadedDocument(entry) {
  return Boolean(entry && (entry.file || entry.name));
}

/**
 * Creates Step 7 Document Upload & E-Signature schema.
 *
 * @param {Record<string, unknown>} [fullState={}]
 */
export function createStep7Schema(fullState = {}) {
  const checklist = getRequiredDocuments(fullState);

  return z.object({
    documents: z
      .record(z.any())
      .default({})
      .superRefine((docs, ctx) => {
        checklist.forEach((item) => {
          if (item.required && !hasUploadedDocument(docs?.[item.id])) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              path: [item.id],
              message: `${item.label} is required`,
            });
          }
        });
      }),
    applicantSignature: z
      .string({ required_error: 'Applicant e-signature is required' })
      .min(1, 'Please sign in the signature box before continuing')
      .refine(
        (val) => val.startsWith('data:image/png;base64,'),
        'Please provide a valid e-signature',
      ),
  });
}

export default createStep7Schema;
