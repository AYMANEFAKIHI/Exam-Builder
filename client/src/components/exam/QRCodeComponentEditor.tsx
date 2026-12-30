import { QRCodeComponent } from '../../types';
import { X, Copy, QrCode } from 'lucide-react';
import { useEffect, useRef } from 'react';

interface Props { data: QRCodeComponent; onChange: (d: QRCodeComponent) => void; onDelete: () => void; onDuplicate: () => void; }

export default function QRCodeComponentEditor({ data, onChange, onDelete, onDuplicate }: Props) {
  const update = (f: string, v: any) => onChange({ ...data, [f]: v });
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!data.url || !canvasRef.current) return;
    // Use a free QR API for preview
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(data.url)}`;
    img.onload = () => {
      const ctx = canvasRef.current?.getContext('2d');
      if (ctx && canvasRef.current) { canvasRef.current.width = 150; canvasRef.current.height = 150; ctx.drawImage(img, 0, 0); }
    };
  }, [data.url]);

  return (
    <div className="border-2 border-gray-300 rounded-lg p-5 bg-gray-50 dark:bg-slate-800 dark:border-slate-600">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2"><QrCode className="w-5 h-5 text-gray-600" /><h3 className="font-semibold dark:text-white">Code QR</h3></div>
        <div className="flex gap-1">
          <button onClick={onDuplicate} className="p-1.5 text-blue-500 hover:bg-blue-100 rounded"><Copy className="w-4 h-4" /></button>
          <button onClick={onDelete} className="p-1.5 text-red-500 hover:bg-red-100 rounded"><X className="w-4 h-4" /></button>
        </div>
      </div>
      <div className="flex gap-4">
        <div className="flex-1 space-y-3">
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">URL / Lien</label>
            <input value={data.url} onChange={e => update('url', e.target.value)} className="input w-full mt-1" placeholder="https://exemple.com/audio.mp3" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Légende</label>
            <input value={data.caption || ''} onChange={e => update('caption', e.target.value)} className="input w-full mt-1" placeholder="Ex: Scannez pour écouter le document" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Taille: {data.size || 80}mm</label>
            <input type="range" min={40} max={120} value={data.size || 80} onChange={e => update('size', parseInt(e.target.value))} className="w-full mt-1" />
          </div>
        </div>
        <div className="flex flex-col items-center justify-center">
          {data.url ? (
            <canvas ref={canvasRef} className="border rounded" style={{ width: 100, height: 100 }} />
          ) : (
            <div className="w-24 h-24 border-2 border-dashed border-gray-300 rounded flex items-center justify-center">
              <QrCode className="w-10 h-10 text-gray-300" />
            </div>
          )}
          <p className="text-xs text-gray-400 mt-1">Aperçu</p>
        </div>
      </div>
    </div>
  );
}
