import { ShortAnswerComponent } from '../../types';
import { X, Copy } from 'lucide-react';
import LatexRenderer from './LatexRenderer';

interface Props { data: ShortAnswerComponent; onChange: (d: ShortAnswerComponent) => void; onDelete: () => void; onDuplicate: () => void; }

export default function ShortAnswerComponentEditor({ data, onChange, onDelete, onDuplicate }: Props) {
  const update = (field: string, value: any) => onChange({ ...data, [field]: value });
  return (
    <div className="border-2 border-blue-300 rounded-lg p-5 bg-blue-50 dark:bg-blue-900/10 dark:border-blue-700">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2"><span className="text-lg">✏️</span><h3 className="font-semibold dark:text-white">Réponse courte</h3></div>
        <div className="flex gap-1">
          <button onClick={onDuplicate} className="p-1.5 text-blue-500 hover:bg-blue-100 rounded"><Copy className="w-4 h-4" /></button>
          <button onClick={onDelete} className="p-1.5 text-red-500 hover:bg-red-100 rounded"><X className="w-4 h-4" /></button>
        </div>
      </div>
      <div className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Question</label>
          <textarea value={data.question} onChange={e => update('question', e.target.value)} className="input w-full min-h-[70px]" placeholder="Posez votre question..." />
          <label className="flex items-center gap-2 mt-1">
            <input type="checkbox" checked={data.latex || false} onChange={e => update('latex', e.target.checked)} />
            <span className="text-xs text-gray-600 dark:text-gray-400">LaTeX</span>
          </label>
          {data.latex && data.question && <div className="mt-2 p-2 bg-white rounded border"><LatexRenderer content={data.question} /></div>}
        </div>
        <div className="flex items-center gap-4">
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Lignes de réponse:</label>
            <select value={data.lineCount} onChange={e => update('lineCount', parseInt(e.target.value))} className="ml-2 border rounded px-2 py-1 text-sm dark:bg-slate-700 dark:text-white">
              <option value={1}>1 ligne</option><option value={2}>2 lignes</option><option value={3}>3 lignes</option>
            </select>
          </div>
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Points:</label>
            <input type="number" value={data.points || 0} onChange={e => update('points', parseFloat(e.target.value) || 0)} className="input w-20" min="0" step="0.5" />
          </div>
        </div>
        <div className="bg-white dark:bg-slate-800 rounded p-3 border border-dashed border-blue-300">
          <p className="text-xs text-gray-400 mb-1">Aperçu réponse</p>
          {Array.from({ length: data.lineCount || 1 }).map((_, i) => (
            <div key={i} className="border-b border-gray-300 h-8 mb-1" />
          ))}
        </div>
      </div>
    </div>
  );
}
