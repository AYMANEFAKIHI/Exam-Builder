import { MathFormulaComponent } from '../../types';
import { X, Copy } from 'lucide-react';
import MathEditor from './MathEditor';

interface Props { data: MathFormulaComponent; onChange: (d: MathFormulaComponent) => void; onDelete: () => void; onDuplicate: () => void; }

export default function MathFormulaComponentEditor({ data, onChange, onDelete, onDuplicate }: Props) {
  const update = (f: string, v: any) => onChange({ ...data, [f]: v });
  return (
    <div className="border-2 border-purple-300 rounded-lg p-5 bg-purple-50 dark:bg-purple-900/10 dark:border-purple-700">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2"><span className="text-lg">∑</span><h3 className="font-semibold dark:text-white">Formule mathématique</h3></div>
        <div className="flex gap-1">
          <button onClick={onDuplicate} className="p-1.5 text-blue-500 hover:bg-blue-100 rounded"><Copy className="w-4 h-4" /></button>
          <button onClick={onDelete} className="p-1.5 text-red-500 hover:bg-red-100 rounded"><X className="w-4 h-4" /></button>
        </div>
      </div>
      <div className="space-y-3">
        <MathEditor value={data.formula} onChange={v => update('formula', v)} placeholder="\frac{-b \pm \sqrt{b^2-4ac}}{2a}" />
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Légende (optionnel)</label>
          <input value={data.caption || ''} onChange={e => update('caption', e.target.value)} className="input w-full mt-1" placeholder="Ex: Formule quadratique" />
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Points:</label>
          <input type="number" value={data.points || 0} onChange={e => update('points', parseFloat(e.target.value) || 0)} className="input w-20" min="0" step="0.5" />
        </div>
      </div>
    </div>
  );
}
