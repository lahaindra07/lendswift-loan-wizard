import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react';
import SignaturePad from 'react-signature-canvas';
import ErrorMessage from './ErrorMessage';

/**
 * Responsive e-signature pad with base64 PNG export, clear button,
 * non-empty validation support, and anti-screen-capture blur overlay on focus loss.
 */
function SignatureCanvas({
  id: providedId,
  label = 'E-Signature',
  value = '',
  onChange,
  error,
  required = true,
  disabled = false,
  className = '',
}) {
  const generatedId = useId();
  const canvasId = providedId || `signature-${generatedId}`;
  const errorId = `${canvasId}-error`;
  const padRef = useRef(null);
  const containerRef = useRef(null);
  const [canvasWidth, setCanvasWidth] = useState(480);
  const [isPrivacyBlurred, setIsPrivacyBlurred] = useState(false);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return undefined;
    }

    const updateDimensions = () => {
      const nextWidth = Math.max(260, Math.floor(container.clientWidth));
      setCanvasWidth((prev) => (prev !== nextWidth ? nextWidth : prev));
    };

    updateDimensions();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateDimensions);
      observer.observe(container);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  useEffect(() => {
    if (value && padRef.current && padRef.current.isEmpty()) {
      padRef.current.fromDataURL(value, { width: canvasWidth, height: 170 });
    }
  }, [value, canvasWidth]);

  useEffect(() => {
    const handleWindowBlur = () => setIsPrivacyBlurred(true);
    const handleWindowFocus = () => setIsPrivacyBlurred(false);
    const handleVisibilityChange = () => {
      setIsPrivacyBlurred(document.hidden);
    };

    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('focus', handleWindowFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('focus', handleWindowFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const handleStrokeEnd = useCallback(() => {
    if (!padRef.current || padRef.current.isEmpty()) {
      onChange?.('');
      return;
    }
    const dataUrl = padRef.current.toDataURL('image/png');
    onChange?.(dataUrl);
  }, [onChange]);

  const handleClear = useCallback(() => {
    padRef.current?.clear();
    onChange?.('');
  }, [onChange]);

  const hasError = Boolean(error);

  return (
    <div className={`w-full ${className}`}>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span id={`${canvasId}-label`} className="text-sm font-semibold text-slate-800">
          {label}
          {required ? (
            <span aria-hidden="true" className="ml-1 text-brand-error">
              *
            </span>
          ) : null}
        </span>

        <button
          type="button"
          onClick={handleClear}
          disabled={disabled}
          aria-label={`Clear ${label}`}
          className="min-h-touch min-w-touch rounded-md border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-primary disabled:opacity-50"
        >
          Clear
        </button>
      </div>

      <div
        ref={containerRef}
        className={`relative overflow-hidden rounded-lg border-2 bg-white transition-colors ${
          hasError ? 'border-brand-error' : 'border-slate-300'
        }`}
        aria-labelledby={`${canvasId}-label`}
        aria-describedby={hasError ? errorId : undefined}
      >
        <SignaturePad
          ref={padRef}
          onEnd={handleStrokeEnd}
          penColor="#1F4E79"
          canvasProps={{
            id: canvasId,
            width: canvasWidth,
            height: 170,
            className: 'block w-full touch-none cursor-crosshair bg-white',
            'aria-label': `${label} drawing pad`,
            tabIndex: 0,
          }}
        />

        {!value ? (
          <p className="pointer-events-none absolute inset-x-0 bottom-2 text-center text-xs text-slate-400">
            Sign inside the box above using mouse, touch, or stylus
          </p>
        ) : null}

        {isPrivacyBlurred ? (
          <div
            data-testid="signature-privacy-overlay"
            role="status"
            aria-live="polite"
            className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-900/50 p-4 text-center backdrop-blur-md"
          >
            <p className="text-sm font-semibold text-white">
              Signature Protected (Window Unfocused)
            </p>
            <p className="mt-1 text-xs text-slate-200">
              Anti-screen-capture shield active. Return focus to continue signing.
            </p>
            <button
              type="button"
              onClick={() => setIsPrivacyBlurred(false)}
              className="min-h-touch mt-3 rounded-lg bg-white px-4 text-xs font-semibold text-brand-primary shadow focus:outline-none focus:ring-2 focus:ring-white"
            >
              Resume Signing
            </button>
          </div>
        ) : null}
      </div>

      <ErrorMessage id={errorId} message={error} />
    </div>
  );
}

export default SignatureCanvas;
