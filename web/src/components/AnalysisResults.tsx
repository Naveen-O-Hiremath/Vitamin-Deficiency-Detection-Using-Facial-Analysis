import type { AnalysisResult } from '@/lib/api';

const RISK_COLORS: Record<string, string> = {
  low: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300',
  moderate: 'bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300',
  elevated: 'bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300',
};

interface Props {
  result: AnalysisResult;
}

export function AnalysisResults({ result }: Props) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Analysis Results</h3>
        <div className="text-right">
          <p className="text-2xl font-bold text-brand-600">{result.overall_score}</p>
          <p className="text-xs text-slate-500">Overall Risk Index</p>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 text-center text-xs">
        <div className="card p-2">
          <p className="text-slate-500">Lighting</p>
          <p className="font-medium capitalize">{result.face_quality.lighting}</p>
        </div>
        <div className="card p-2">
          <p className="text-slate-500">Blur</p>
          <p className="font-medium capitalize">{result.face_quality.blur}</p>
        </div>
        <div className="card p-2">
          <p className="text-slate-500">Face</p>
          <p className="font-medium">{result.face_quality.face_detected ? 'Detected' : 'Not found'}</p>
        </div>
      </div>

      <div className="space-y-2">
        {result.deficiencies.map((d) => (
          <div key={d.vitamin} className="card p-3">
            <div className="flex items-center justify-between">
              <span className="font-medium">{d.vitamin}</span>
              <span className={`rounded-full px-2 py-0.5 text-xs font-medium capitalize ${RISK_COLORS[d.risk_level] || RISK_COLORS.low}`}>
                {d.risk_level}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-3">
              <div className="h-2 flex-1 rounded-full bg-slate-200 dark:bg-slate-700">
                <div
                  className="h-2 rounded-full bg-brand-600 transition-all"
                  style={{ width: `${d.score}%` }}
                />
              </div>
              <span className="text-sm font-medium w-8">{d.score}</span>
              <span className="text-xs text-slate-500">{(d.confidence * 100).toFixed(0)}% conf.</span>
            </div>
            <ul className="mt-2 text-xs text-slate-600 dark:text-slate-400 list-disc list-inside">
              {d.indicators.map((ind, i) => (
                <li key={i}>{ind}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      {result.recommendations.length > 0 && (
        <div>
          <h4 className="text-sm font-semibold mb-2">Recommendations</h4>
          <ul className="space-y-1 text-sm text-slate-600 dark:text-slate-400">
            {result.recommendations.map((r, i) => (
              <li key={i} className="flex gap-2">
                <span className="text-brand-500">•</span>
                {r}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
