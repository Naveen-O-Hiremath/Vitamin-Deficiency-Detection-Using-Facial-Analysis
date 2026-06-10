import { QRCodeSVG } from 'qrcode.react';
import type { QRData } from '@/lib/api';

interface Props {
  data: QRData;
}

export function QRDisplay({ data }: Props) {
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="rounded-xl bg-white p-4 shadow-inner">
        <QRCodeSVG value={data.deep_link} size={220} level="M" includeMargin />
      </div>
      <div className="text-center">
        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">Scan with VDD Mobile App</p>
        <p className="mt-1 text-xs text-slate-500">Session: {data.session_id.slice(0, 8)}…</p>
      </div>
    </div>
  );
}
