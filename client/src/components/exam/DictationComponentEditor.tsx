import { DictationComponent } from '../../types';
import { X, Copy, Mic } from 'lucide-react';

interface Props { data: DictationComponent; onChange: (d: DictationComponent) => void; onDelete: () => void; onDuplicate: () => void; }

export default function DictationComponentEditor({ data, onChange, onDelete, onDuplicate }: Props) {
  const update = (f: string, v: any) => onChange({ ...data, [f]: v });
  return (
    <div className="border-2 border-pink-300 rounded-lg p-5 bg-pink-50 dark:bg-pink-900/10 dark:border-pink-700">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2"><Mic className="w-5 h-5 text-pink-600" /><h3 className="font-semibold dark:text-white">Dictée</h3></div>
        <div className="flex gap-1">
          <button onClick={onDuplicate} className="p-1.5 text-blue-500 hover:bg-blue-100 rounded"><Copy className="w-4 h-4" /></button>
          <button onClick={onDelete} className="p-1.5 text-red-500 hover:bg-red-100 rounded"><X className="w-4 h-4" /></button>
        </div>
      </div>
      <div className="space-y-3">
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Consigne</label>
          <textarea value={data.instruction} onChange={e => update('instruction', e.target.value)} className="input w-full min-h-[70px] mt-1"
            placeholder="Ex: Écrivez sous la dictée de votre professeur..." />
        </div>
        <div className="flex gap-4 items-center">
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Nombre de lignes: {data.lineCount}</label>
            <input type="range" min={5} max={30} value={data.lineCount} onChange={e => update('lineCount', parseInt(e.target.value))} className="w-full mt-1" />
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Points:</label>
            <input type="number" value={data.points || 0} onChange={e => update('points', parseFloat(e.target.value) || 0)} className="input w-20" min="0" step="0.5" />
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 border border-dashed border-pink-300 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-3">
            <Mic className="w-4 h-4 text-pink-500" />
            <span className="text-sm font-semibold text-pink-700 dark:text-pink-300">🎤 Dictée</span>
          </div>
          <p className="text-xs text-gray-500 italic mb-3">{data.instruction}</p>
          {Array.from({ length: Math.min(data.lineCount, 6) }).map((_, i) => (
            <div key={i} className="border-b border-gray-200 dark:border-slate-600 h-8 mb-0.5" />
          ))}
          {data.lineCount > 6 && <p className="text-xs text-gray-400 mt-1">+ {data.lineCount - 6} lignes supplémentaires</p>}
        </div>
      </div>
    </div>
  );
}
