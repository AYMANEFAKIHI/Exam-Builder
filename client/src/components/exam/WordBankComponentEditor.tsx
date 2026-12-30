import { WordBankComponent } from '../../types';
import { X, Plus, Trash2, Copy } from 'lucide-react';

interface Props { data: WordBankComponent; onChange: (d: WordBankComponent) => void; onDelete: () => void; onDuplicate: () => void; }

export default function WordBankComponentEditor({ data, onChange, onDelete, onDuplicate }: Props) {
  const update = (field: string, value: any) => onChange({ ...data, [field]: value });
  const addWord = () => update('words', [...(data.words || []), '']);
  const updateWord = (i: number, v: string) => { const w = [...data.words]; w[i] = v; update('words', w); };
  const removeWord = (i: number) => update('words', data.words.filter((_, idx) => idx !== i));

  return (
    <div className="border-2 border-green-300 rounded-lg p-5 bg-green-50 dark:bg-green-900/10 dark:border-green-700">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2">
          <span className="text-lg">📦</span>
          <h3 className="font-semibold text-gray-900 dark:text-white">Banque de mots</h3>
        </div>
        <div className="flex gap-1">
          <button onClick={onDuplicate} className="p-1.5 text-blue-500 hover:bg-blue-100 rounded"><Copy className="w-4 h-4" /></button>
          <button onClick={onDelete} className="p-1.5 text-red-500 hover:bg-red-100 rounded"><X className="w-4 h-4" /></button>
        </div>
      </div>
      <div className="space-y-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">Consigne</label>
          <input value={data.instruction || ''} onChange={e => update('instruction', e.target.value)}
            placeholder="Ex: Utilisez les mots suivants pour compléter..."
            className="input w-full" />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Mots ({data.words?.length || 0})</label>
          <div className="flex flex-wrap gap-2 mb-2">
            {(data.words || []).map((word, i) => (
              <div key={i} className="flex items-center gap-1 bg-white dark:bg-slate-700 border border-green-300 rounded-full px-3 py-1">
                <input value={word} onChange={e => updateWord(i, e.target.value)}
                  className="bg-transparent text-sm w-20 focus:outline-none dark:text-white" placeholder="mot..." />
                <button onClick={() => removeWord(i)} className="text-red-400 hover:text-red-600"><X className="w-3 h-3" /></button>
              </div>
            ))}
            <button onClick={addWord} className="flex items-center gap-1 bg-green-600 text-white rounded-full px-3 py-1 text-sm hover:bg-green-700">
              <Plus className="w-3 h-3" /> Ajouter
            </button>
          </div>
          <p className="text-xs text-gray-400">Aperçu : <em>{(data.words || []).filter(Boolean).join(' — ')}</em></p>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Points:</label>
          <input type="number" value={data.points || 0} onChange={e => update('points', parseFloat(e.target.value) || 0)} className="input w-20" min="0" step="0.5" />
        </div>
      </div>
    </div>
  );
}
