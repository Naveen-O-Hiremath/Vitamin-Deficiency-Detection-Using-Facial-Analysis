import { Disclaimer } from '@/components/Disclaimer';
import { API_URL } from '@/lib/api';

export function SettingsPage() {
  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-slate-500">Platform configuration</p>
      </div>
      <Disclaimer />
      <div className="card p-5 space-y-3 text-sm">
        <div className="flex justify-between">
          <span className="text-slate-500">API URL</span>
          <span className="font-mono">{API_URL}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Version</span>
          <span>1.0.0</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Documentation</span>
          <a href={`${API_URL}/docs`} target="_blank" rel="noreferrer" className="text-brand-600">OpenAPI / Swagger</a>
        </div>
      </div>
    </div>
  );
}

export function PatientsPage() {
  return (
    <div className="p-6 max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Patients</h1>
        <p className="text-slate-500">Manage patient profiles for tracked analyses</p>
      </div>
      <Disclaimer />
      <div className="card p-8 text-center text-slate-500 text-sm">
        Patient management is available via API. Use POST /api/v1/patients to create profiles.
      </div>
    </div>
  );
}
