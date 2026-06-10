import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Camera, FileText, Smartphone } from 'lucide-react';
import { api, type Report } from '@/lib/api';
import { Disclaimer } from '@/components/Disclaimer';

export function DashboardPage() {
  const [reports, setReports] = useState<Report[]>([]);

  useEffect(() => {
    api.listReports().then(setReports).catch(() => {});
  }, []);

  const latest = reports[0];

  return (
    <div className="p-6 max-w-5xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-slate-500">Vitamin deficiency screening overview</p>
      </div>

      <Disclaimer />

      <div className="grid gap-4 md:grid-cols-3">
        <Link to="/analysis" className="card p-5 hover:border-brand-300 transition-colors group">
          <Camera className="h-8 w-8 text-brand-600 mb-3" />
          <h3 className="font-semibold">New Analysis</h3>
          <p className="text-sm text-slate-500 mt-1">Photo, video, or live webcam scan</p>
          <ArrowRight className="h-4 w-4 mt-3 text-brand-600 opacity-0 group-hover:opacity-100 transition-opacity" />
        </Link>
        <Link to="/analysis?mode=qr" className="card p-5 hover:border-brand-300 transition-colors group">
          <Smartphone className="h-8 w-8 text-brand-600 mb-3" />
          <h3 className="font-semibold">Mobile Pairing</h3>
          <p className="text-sm text-slate-500 mt-1">Scan QR code with mobile app</p>
          <ArrowRight className="h-4 w-4 mt-3 text-brand-600 opacity-0 group-hover:opacity-100 transition-opacity" />
        </Link>
        <Link to="/history" className="card p-5 hover:border-brand-300 transition-colors group">
          <FileText className="h-8 w-8 text-brand-600 mb-3" />
          <h3 className="font-semibold">Reports</h3>
          <p className="text-sm text-slate-500 mt-1">{reports.length} analysis reports</p>
          <ArrowRight className="h-4 w-4 mt-3 text-brand-600 opacity-0 group-hover:opacity-100 transition-opacity" />
        </Link>
      </div>

      {latest && (
        <div className="card p-5">
          <h3 className="font-semibold mb-2">Latest Analysis</h3>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-slate-500">{new Date(latest.created_at).toLocaleString()}</p>
              <p className="text-2xl font-bold text-brand-600 mt-1">{latest.overall_score}/100</p>
            </div>
            <Link to={`/history/${latest.id}`} className="btn-secondary text-sm">View report</Link>
          </div>
        </div>
      )}
    </div>
  );
}
