import { GraphAxesComponent } from '../../types';
import { X, Copy } from 'lucide-react';

interface Props { data: GraphAxesComponent; onChange: (d: GraphAxesComponent) => void; onDelete: () => void; onDuplicate: () => void; }

export default function GraphAxesComponentEditor({ data, onChange, onDelete, onDuplicate }: Props) {
  const update = (f: string, v: any) => onChange({ ...data, [f]: v });

  // Build SVG coordinate system preview
  const w = 300; const h = 250; const pad = 40;
  const xRange = (data.xMax || 10) - (data.xMin || -10);
  const yRange = (data.yMax || 10) - (data.yMin || -10);
  const toX = (x: number) => pad + ((x - (data.xMin || -10)) / xRange) * (w - 2 * pad);
  const toY = (y: number) => h - pad - ((y - (data.yMin || -10)) / yRange) * (h - 2 * pad);
  const step = data.gridStep || 1;
  const gridLines: string[] = [];
  for (let x = Math.ceil((data.xMin || -10) / step) * step; x <= (data.xMax || 10); x += step) {
    gridLines.push(`<line x1="${toX(x)}" y1="${pad}" x2="${toX(x)}" y2="${h - pad}" stroke="#e5e7eb" stroke-width="0.5"/>`);
    if (x !== 0) gridLines.push(`<text x="${toX(x)}" y="${toY(0) + 14}" text-anchor="middle" font-size="9" fill="#6b7280">${x}</text>`);
  }
  for (let y = Math.ceil((data.yMin || -10) / step) * step; y <= (data.yMax || 10); y += step) {
    gridLines.push(`<line x1="${pad}" y1="${toY(y)}" x2="${w - pad}" y2="${toY(y)}" stroke="#e5e7eb" stroke-width="0.5"/>`);
    if (y !== 0) gridLines.push(`<text x="${toX(0) - 8}" y="${toY(y) + 4}" text-anchor="end" font-size="9" fill="#6b7280">${y}</text>`);
  }

  return (
    <div className="border-2 border-indigo-300 rounded-lg p-5 bg-indigo-50 dark:bg-indigo-900/10 dark:border-indigo-700">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2"><span className="text-lg">📈</span><h3 className="font-semibold dark:text-white">Axes / Repère graphique</h3></div>
        <div className="flex gap-1">
          <button onClick={onDuplicate} className="p-1.5 text-blue-500 hover:bg-blue-100 rounded"><Copy className="w-4 h-4" /></button>
          <button onClick={onDelete} className="p-1.5 text-red-500 hover:bg-red-100 rounded"><X className="w-4 h-4" /></button>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 mb-3">
        <div><label className="text-xs font-medium text-gray-600 dark:text-gray-400">Label axe X</label><input value={data.xLabel} onChange={e => update('xLabel', e.target.value)} className="input w-full mt-1" placeholder="x" /></div>
        <div><label className="text-xs font-medium text-gray-600 dark:text-gray-400">Label axe Y</label><input value={data.yLabel} onChange={e => update('yLabel', e.target.value)} className="input w-full mt-1" placeholder="y" /></div>
        <div><label className="text-xs font-medium text-gray-600 dark:text-gray-400">X min</label><input type="number" value={data.xMin} onChange={e => update('xMin', parseFloat(e.target.value))} className="input w-full mt-1" /></div>
        <div><label className="text-xs font-medium text-gray-600 dark:text-gray-400">X max</label><input type="number" value={data.xMax} onChange={e => update('xMax', parseFloat(e.target.value))} className="input w-full mt-1" /></div>
        <div><label className="text-xs font-medium text-gray-600 dark:text-gray-400">Y min</label><input type="number" value={data.yMin} onChange={e => update('yMin', parseFloat(e.target.value))} className="input w-full mt-1" /></div>
        <div><label className="text-xs font-medium text-gray-600 dark:text-gray-400">Y max</label><input type="number" value={data.yMax} onChange={e => update('yMax', parseFloat(e.target.value))} className="input w-full mt-1" /></div>
        <div><label className="text-xs font-medium text-gray-600 dark:text-gray-400">Pas grille</label><input type="number" value={data.gridStep} onChange={e => update('gridStep', parseFloat(e.target.value))} className="input w-full mt-1" min="0.1" step="0.5" /></div>
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-gray-600 dark:text-gray-400">Points:</label>
          <input type="number" value={data.points || 0} onChange={e => update('points', parseFloat(e.target.value) || 0)} className="input w-20 mt-1" min="0" step="0.5" />
        </div>
      </div>
      <div>
        <label className="text-xs font-medium text-gray-600 dark:text-gray-400">Consigne</label>
        <input value={data.instructions || ''} onChange={e => update('instructions', e.target.value)} className="input w-full mt-1" placeholder="Ex: Tracez la droite d'équation y = 2x + 1" />
      </div>
      <div className="mt-3 flex justify-center bg-white rounded border p-2">
        <svg width={w} height={h} className="overflow-visible">
          <g dangerouslySetInnerHTML={{ __html: gridLines.join('') }} />
          <line x1={toX(data.xMin||0)} y1={toY(0)} x2={toX(data.xMax||10)} y2={toY(0)} stroke="#374151" strokeWidth="1.5" markerEnd="url(#arrow)" />
          <line x1={toX(0)} y1={toY(data.yMin||0)} x2={toX(0)} y2={toY(data.yMax||10)} stroke="#374151" strokeWidth="1.5" markerEnd="url(#arrow)" />
          <defs><marker id="arrow" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" fill="#374151"/></marker></defs>
          <text x={toX(data.xMax||10)+8} y={toY(0)+4} fontSize="12" fill="#374151" fontWeight="bold">{data.xLabel||'x'}</text>
          <text x={toX(0)-4} y={toY(data.yMax||10)-8} fontSize="12" fill="#374151" fontWeight="bold">{data.yLabel||'y'}</text>
          <text x={toX(0)-8} y={toY(0)+14} fontSize="9" fill="#6b7280" textAnchor="middle">0</text>
        </svg>
      </div>
    </div>
  );
}
