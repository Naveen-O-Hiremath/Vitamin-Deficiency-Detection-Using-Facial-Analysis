import { AlertTriangle } from 'lucide-react';

export function Disclaimer({ className = '' }: { className?: string }) {
  return (
    <div className={`flex gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-200 ${className}`}>
      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
      <p>
        This tool provides educational screening based on visual facial indicators. It is not a medical
        device and does not diagnose vitamin deficiencies. Consult a healthcare professional for clinical
        testing and diagnosis.
      </p>
    </div>
  );
}
