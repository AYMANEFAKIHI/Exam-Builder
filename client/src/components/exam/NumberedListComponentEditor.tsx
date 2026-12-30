import { NumberedListComponent } from '../../types';
import { X, Plus, Trash2, Copy } from 'lucide-react';

interface Props { data: NumberedListComponent; onChange: (d: NumberedListComponent) => void; onDelete: () => void; onDuplicate: () => void; }

export default function NumberedListComponentEditor({ data, onChange, onDelete, onDuplicate }: Props) {
  const update = (f: string, v: any) => onChange({ ...data, [f]: v });
  const addItem = () => update('items', [...(data.items || []), '']);
  const updateItem = (i: number, v: string) => { const items = [...data.items]; items[i] = v; update('items', items); };
  const removeItem = (i: number) => update('items', data.items.filter((_, idx) => idx !== i));

  const getPrefix = (i: number) => {
    if (data.style === 'alpha') return `${String.fromCharCode(97 + i)}.`;
    if (data.style === 'roman') return ['i.','ii.','iii.','iv.','v.','vi.','vii.','viii.','ix.','x.'][i] || `${i+1}.`;
    return `${i + 1}.`;
  };

  return (
    <div className="border-2 border-amber-300 rounded-lg p-5 bg-amber-50 dark:bg-amber-900/10 dark:border-amber-700">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2"><span className="text-lg">📋</span><h3 className="font-semibold dark:text-white">Liste numérotée</h3></div>
        <div className="flex gap-1">
          <button onClick={onDuplicate} className="p-1.5 text-blue-500 hover:bg-blue-100 rounded"><Copy className="w-4 h-4" /></button>
          <button onClick={onDelete} className="p-1.5 text-red-500 hover:bg-red-100 rounded"><X className="w-4 h-4" /></button>
        </div>
      </div>
      <div className="space-y-3">
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Titre (optionnel)</label>
            <input value={data.title || ''} onChange={e => update('title', e.target.value)} className="input w-full mt-1" placeholder="Ex: Répondez aux questions suivantes :" />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Style</label>
            <select value={data.style} onChange={e => update('style', e.target.value)} className="input mt-1">
              <option value="decimal">1. 2. 3.</option>
              <option value="alpha">a. b. c.</option>
              <option value="roman">i. ii. iii.</option>
            </select>
          </div>
        </div>
        <div className="space-y-2">
          {(data.items || []).map((item, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="text-sm font-mono text-gray-500 w-8 text-right">{getPrefix(i)}</span>
              <input value={item} onChange={e => updateItem(i, e.target.value)} className="input flex-1" placeholder={`Élément ${i+1}...`} />
              <button onClick={() => removeItem(i)} className="text-red-400 hover:text-red-600 p-1"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
          <button onClick={addItem} className="flex items-center gap-1 text-amber-700 hover:text-amber-900 text-sm mt-1">
            <Plus className="w-4 h-4" /> Ajouter un élément
          </button>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Points:</label>
          <input type="number" value={data.points || 0} onChange={e => update('points', parseFloat(e.target.value) || 0)} className="input w-20" min="0" step="0.5" />
        </div>
      </div>
    </div>
  );
}
