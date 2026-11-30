import {
  useCallback,
  useEffect,
  useId,
  useState,
} from 'react';
import { useDropzone } from 'react-dropzone';
import ErrorMessage from './ErrorMessage';

function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) {
    return '0 KB';
  }
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/**
 * Accessible FileUpload built on react-dropzone with render-prop preview support.
 */
function FileUpload({
  id: providedId,
  label,
  accept,
  maxSizeBytes = 5 * 1024 * 1024,
  value = null,
  onFileAccepted,
  onRemove,
  error,
  helpText,
  required = false,
  disabled = false,
  children,
  className = '',
}) {
  const generatedId = useId();
  const inputId = providedId || `upload-${generatedId}`;
  const errorId = `${inputId}-error`;
  const [rejectionError, setRejectionError] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    const fileObj = value?.file || value;
    if (fileObj instanceof Blob && fileObj.type?.startsWith('image/')) {
      const objectUrl = URL.createObjectURL(fileObj);
      setPreviewUrl(objectUrl);
      return () => URL.revokeObjectURL(objectUrl);
    }
    setPreviewUrl('');
    return undefined;
  }, [value]);

  const handleDrop = useCallback(
    async (acceptedFiles, fileRejections) => {
      setRejectionError('');

      if (fileRejections.length > 0) {
        const firstError = fileRejections[0].errors?.[0];
        if (firstError?.code === 'file-too-large') {
          setRejectionError(`File exceeds maximum size of ${formatBytes(maxSizeBytes)}`);
        } else if (firstError?.code === 'file-invalid-type') {
          setRejectionError('Unsupported file format. Please check allowed file types.');
        } else {
          setRejectionError(firstError?.message || 'File upload rejected');
        }
        return;
      }

      if (acceptedFiles.length > 0) {
        const selected = acceptedFiles[0];
        setStatusMessage(`Uploaded ${selected.name}`);
        await onFileAccepted?.(selected);
      }
    },
    [maxSizeBytes, onFileAccepted],
  );

  const {
    getRootProps,
    getInputProps,
    isDragActive,
  } = useDropzone({
    onDrop: handleDrop,
    accept,
    maxSize: maxSizeBytes,
    multiple: false,
    disabled,
  });

  const handleRemove = () => {
    setRejectionError('');
    setStatusMessage('File removed');
    onRemove?.();
  };

  const activeError = rejectionError || error;
  const activeFile = value?.file || value;
  const hasFile = Boolean(activeFile && (activeFile.name || value?.name));

  return (
    <div className={`w-full ${className}`}>
      {label ? (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-sm font-semibold text-slate-800"
        >
          {label}
          {required ? (
            <span aria-hidden="true" className="ml-1 text-brand-error">
              *
            </span>
          ) : null}
        </label>
      ) : null}

      {!hasFile ? (
        <div
          {...getRootProps()}
          className={`min-h-touch flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed p-5 text-center transition-colors focus:outline-none focus:ring-2 focus:ring-brand-primary ${
            isDragActive
              ? 'border-brand-primary bg-brand-primaryLight/70'
              : 'border-slate-300 bg-slate-50 hover:border-brand-primary hover:bg-slate-100/80'
          } ${disabled ? 'cursor-not-allowed opacity-60' : ''}`}
        >
          <input {...getInputProps({ id: inputId })} />
          <p className="text-sm font-medium text-slate-700">
            {isDragActive
              ? 'Drop file here to upload'
              : 'Drag and drop file here, or click to browse'}
          </p>
          {helpText ? (
            <p className="mt-1 text-xs text-slate-500">{helpText}</p>
          ) : null}
        </div>
      ) : null}

      {hasFile && typeof children === 'function'
        ? children({
          file: activeFile,
          meta: value,
          previewUrl,
          removeFile: handleRemove,
          formatBytes,
        })
        : null}

      {hasFile && typeof children !== 'function' ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white p-3 shadow-sm">
          <div className="flex min-w-0 items-center gap-3">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt={activeFile.name || 'Uploaded preview'}
                className="h-12 w-12 shrink-0 rounded border border-slate-200 object-cover"
              />
            ) : (
              <span
                aria-hidden="true"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded bg-brand-errorLight text-xs font-bold text-brand-error"
              >
                PDF
              </span>
            )}
            <div className="min-w-0">
              <p className="truncate text-sm font-medium text-slate-900">
                {activeFile.name || value?.name}
              </p>
              <p className="text-xs text-slate-500">
                {formatBytes(value?.compressedSize || activeFile.size)}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRemove}
            aria-label={`Remove ${activeFile.name || 'uploaded file'}`}
            className="min-h-touch min-w-touch rounded-lg border border-slate-300 px-3 text-xs font-semibold text-brand-error hover:bg-brand-errorLight focus:outline-none focus:ring-2 focus:ring-brand-error"
          >
            Remove
          </button>
        </div>
      ) : null}

      <p className="sr-only" aria-live="polite">
        {statusMessage}
      </p>

      <ErrorMessage id={errorId} message={activeError} />
    </div>
  );
}

export default FileUpload;
export { formatBytes };
