import { useMemo, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { FileUpload, SignatureCanvas } from '../common';
import StepNavigation from '../wizard/StepNavigation';
import { useWizard } from '../wizard/WizardContext';
import { createStepSchema } from '../../schemas/schemaFactory';
import {
  getRequiredDocuments,
  hasUploadedDocument,
} from '../../schemas/step7Schema';
import { compressImageFile } from '../../utils/imageCompressor';

function getDocBadge(docDef, entry) {
  if (docDef.waived && !hasUploadedDocument(entry)) {
    return {
      text: 'Verified (Step 3)',
      cls: 'bg-brand-accentLight text-brand-accentDark',
    };
  }
  if (hasUploadedDocument(entry)) {
    return {
      text: 'Uploaded',
      cls: 'bg-brand-accentLight text-brand-accentDark',
    };
  }
  return {
    text: docDef.required ? 'Pending' : 'Optional',
    cls: 'bg-slate-200 text-slate-700',
  };
}

function Step7Documents() {
  const { formData, updateFormData, goToNextStep } = useWizard();
  const [compressingDocId, setCompressingDocId] = useState('');

  const checklist = useMemo(() => getRequiredDocuments(formData), [formData]);
  const schema = useMemo(() => createStepSchema('documents', formData), [formData]);

  const {
    control,
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: {
      documents: formData.documents || {},
      applicantSignature: formData.applicantSignature || '',
    },
  });

  const watchedDocs = watch('documents') || {};

  const handleFileAccepted = async (docId, rawFile) => {
    setCompressingDocId(docId);
    try {
      const compressedResult = await compressImageFile(rawFile);
      const entry = {
        file: compressedResult.file,
        name: compressedResult.file.name,
        size: compressedResult.file.size,
        originalSize: compressedResult.originalSize,
        compressedSize: compressedResult.compressedSize,
        wasCompressed: compressedResult.wasCompressed,
        quality: compressedResult.quality,
        status: 'Uploaded',
      };
      const nextDocs = { ...watchedDocs, [docId]: entry };
      setValue('documents', nextDocs, { shouldValidate: true });
      updateFormData({ documents: nextDocs });
    } finally {
      setCompressingDocId('');
    }
  };

  const handleRemoveFile = (docId) => {
    const nextDocs = { ...watchedDocs };
    delete nextDocs[docId];
    setValue('documents', nextDocs, { shouldValidate: true });
    updateFormData({ documents: nextDocs });
  };

  const onSubmit = (data) => {
    goToNextStep(data);
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <div className="mb-6">
        <h2 tabIndex={-1} className="text-xl font-bold text-slate-900 focus:outline-none">
          Step 7: Document Upload &amp; E-Signature
        </h2>
        <p className="mt-1 text-sm text-slate-600">
          JPG/PNG images are compressed in-browser before upload. PDFs remain unchanged.
        </p>
      </div>

      <div className="space-y-4">
        {checklist.map((doc) => {
          const currentEntry = watchedDocs[doc.id];
          const badge = getDocBadge(doc, currentEntry);
          const docError = errors.documents?.[doc.id]?.message;

          return (
            <div
              key={doc.id}
              data-testid={`doc-slot-${doc.id}`}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
            >
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-sm font-bold text-slate-900">
                    {doc.label}
                    {doc.required ? (
                      <span aria-hidden="true" className="ml-1 text-brand-error">
                        *
                      </span>
                    ) : null}
                  </span>
                  {doc.waivedNote ? (
                    <p className="mt-0.5 text-xs font-medium text-brand-accentDark">
                      {doc.waivedNote}
                    </p>
                  ) : null}
                </div>

                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.cls}`}
                >
                  {compressingDocId === doc.id ? 'Compressing...' : badge.text}
                </span>
              </div>

              <FileUpload
                id={`upload-${doc.id}`}
                accept={doc.accept}
                maxSizeBytes={doc.maxSizeBytes}
                value={currentEntry || null}
                helpText={doc.allowedFormatsLabel}
                onFileAccepted={(file) => handleFileAccepted(doc.id, file)}
                onRemove={() => handleRemoveFile(doc.id)}
                error={docError}
              >
                {({
                  file,
                  meta,
                  previewUrl,
                  removeFile,
                  formatBytes,
                }) => (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {previewUrl ? (
                        <img
                          src={previewUrl}
                          alt={`${doc.label} preview`}
                          className="h-14 w-14 shrink-0 rounded border border-slate-200 object-cover"
                        />
                      ) : (
                        <span
                          aria-hidden="true"
                          className="flex h-14 w-14 shrink-0 items-center justify-center rounded bg-brand-errorLight text-xs font-extrabold text-brand-error"
                        >
                          PDF
                        </span>
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {file.name || meta?.name}
                        </p>
                        <p className="text-xs text-slate-600">
                          {meta?.wasCompressed ? (
                            <span data-testid={`compression-info-${doc.id}`}>
                              Original:
                              {' '}
                              {formatBytes(meta.originalSize)}
                              {' '}
                              → Compressed:
                              {' '}
                              <strong className="text-brand-accentDark">
                                {formatBytes(meta.compressedSize)}
                              </strong>
                            </span>
                          ) : (
                            <span>
                              Size:
                              {' '}
                              {formatBytes(meta?.size || file.size)}
                            </span>
                          )}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={removeFile}
                      aria-label={`Remove ${doc.label}`}
                      className="min-h-touch min-w-touch rounded-lg border border-slate-300 px-3 text-xs font-semibold text-brand-error hover:bg-brand-errorLight focus:outline-none focus:ring-2 focus:ring-brand-error"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </FileUpload>
            </div>
          );
        })}

        <div className="pt-3">
          <Controller
            name="applicantSignature"
            control={control}
            render={({ field }) => (
              <SignatureCanvas
                id="applicantSignature"
                label="Applicant E-Signature"
                required
                value={field.value}
                onChange={(dataUrl) => {
                  field.onChange(dataUrl);
                  updateFormData({ applicantSignature: dataUrl });
                }}
                error={errors.applicantSignature?.message}
              />
            )}
          />
        </div>
      </div>

      <StepNavigation />
    </form>
  );
}

export default Step7Documents;
