import { ScratchpadComponent } from '../../types';
import { X, Copy, Calculator } from 'lucide-react';

interface Props { data: ScratchpadComponent; onChange: (d: ScratchpadComponent) => void; onDelete: () => void; onDuplicate: () => void; }

export default function ScratchpadComponentEditor({ data, onChange, onDelete, onDuplicate }: Props) {
  const update = (f: string, v: any) => onChange({ ...data, [f]: v });
  const bgStyle = data.gridStyle === 'dots'
    ? 'radial-gradient(circle, #94a3b8 1px, transparent 1px) 0 0 / 20px 20px'
    : data.gridStyle === 'squares'
    ? 'repeating-linear-gradient(0deg,transparent,transparent 19px,#e2e8f0 19px,#e2e8f0 20px),repeating-linear-gradient(90deg,transparent,transparent 19px,#e2e8f0 19px,#e2e8f0 20px)'
    : 'none';
  return (
    <div className="border-2 border-slate-300 rounded-lg p-5 bg-slate-50 dark:bg-slate-800 dark:border-slate-600">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2"><Calculator className="w-5 h-5 text-slate-600" /><h3 className="font-semibold dark:text-white">Zone de brouillon / calcul</h3></div>
        <div className="flex gap-1">
          <button onClick={onDuplicate} className="p-1.5 text-blue-500 hover:bg-blue-100 rounded"><Copy className="w-4 h-4" /></button>
          <button onClick={onDelete} className="p-1.5 text-red-500 hover:bg-red-100 rounded"><X className="w-4 h-4" /></button>
        </div>
      </div>
      <div className="space-y-3">
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Étiquette</label>
          <input value={data.label} onChange={e => update('label', e.target.value)} className="input w-full mt-1" placeholder="Ex: Espace de calcul / Brouillon" />
        </div>
        <div className="flex gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Style de grille</label>
            <select value={data.gridStyle} onChange={e => update('gridStyle', e.target.value)} className="input mt-1">
              <option value="blank">Vide</option>
              <option value="dots">Points</option>
              <option value="squares">Carreaux</option>
            </select>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Hauteur: {data.height}px</label>
            <input type="range" min={80} max={400} step={40} value={data.height} onChange={e => update('height', parseInt(e.target.value))} className="w-full mt-2" />
          </div>
        </div>
        <div className="border-2 border-dashed border-slate-300 rounded-lg p-3 text-center" style={{ height: Math.min(data.height, 120), background: bgStyle }}>
          <span className="text-xs text-slate-400 font-medium">{data.label}</span>
        </div>
      </div>
    </div>
  );
}
