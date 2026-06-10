import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download } from 'lucide-react';
import { api, type Report } from '@/lib/api';
import { AnalysisResults } from '@/components/AnalysisResults';
import { Disclaimer } from '@/components/Disclaimer';

export function HistoryPage() {
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.listReports()
      .then(setReports)
      .finally(() => setLoading(false));
  }, []);

  const downloadPdf = async (id: string) => {
    const res = await api.downloadPdf(id);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vdd-report-${id}.pdf`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Analysis History</h1>
        <p className="text-slate-500">Past screening reports and PDF exports</p>
      </div>
      <Disclaimer />

      {loading ? (
        <p className="text-slate-500">Loading…</p>
      ) : reports.length === 0 ? (
        <div className="card p-8 text-center text-slate-500">
          No reports yet. <Link to="/analysis" className="text-brand-600">Run an analysis</Link>
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((r) => (
            <div key={r.id} className="card p-4 flex items-center justify-between">
              <div>
                <p className="font-medium capitalize">{r.input_type} analysis</p>
                <p className="text-sm text-slate-500">{new Date(r.created_at).toLocaleString()}</p>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-right">
                  <p className="text-xl font-bold text-brand-600">{r.overall_score}</p>
                  <p className="text-xs text-slate-500">Risk index</p>
                </div>
                <Link to={`/history/${r.id}`} className="btn-secondary text-sm">View</Link>
                <button onClick={() => downloadPdf(r.id)} className="btn-secondary text-sm flex items-center gap-1">
                  <Download className="h-3 w-3" /> PDF
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function ReportDetailPage({ id }: { id: string }) {
  const [report, setReport] = useState<Report | null>(null);

  useEffect(() => {
    api.getReport(id).then(setReport);
  }, [id]);

  if (!report) return <div className="p-6">Loading…</div>;

  return (
    <div className="p-6 max-w-3xl mx-auto space-y-4">
      <Link to="/history" className="text-sm text-brand-600">← Back to history</Link>
      <h1 className="text-2xl font-bold">Report Detail</h1>
      <p className="text-sm text-slate-500">{new Date(report.created_at).toLocaleString()}</p>
      <Disclaimer />
      {report.results && typeof report.results === 'object' && 'deficiencies' in report.results ? (
        <div className="card p-4">
          <AnalysisResults result={report.results as import('@/lib/api').AnalysisResult} />
        </div>
      ) : (
        <div className="card p-4">
          <pre className="text-xs overflow-auto">{JSON.stringify(report.results, null, 2)}</pre>
        </div>
      )}
    </div>
  );
}
