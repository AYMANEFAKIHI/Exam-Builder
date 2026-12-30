import { OrderingComponent } from '../../types';
import { X, Plus, Trash2, Copy, ArrowUpDown } from 'lucide-react';

interface Props { data: OrderingComponent; onChange: (d: OrderingComponent) => void; onDelete: () => void; onDuplicate: () => void; }

export default function OrderingComponentEditor({ data, onChange, onDelete, onDuplicate }: Props) {
  const update = (f: string, v: any) => onChange({ ...data, [f]: v });
  const addItem = () => update('items', [...(data.items || []), { id: `item-${Date.now()}`, text: '' }]);
  const updateItem = (i: number, text: string) => { const items = [...data.items]; items[i] = { ...items[i], text }; update('items', items); };
  const removeItem = (i: number) => update('items', data.items.filter((_, idx) => idx !== i));

  return (
    <div className="border-2 border-orange-300 rounded-lg p-5 bg-orange-50 dark:bg-orange-900/10 dark:border-orange-700">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2"><ArrowUpDown className="w-5 h-5 text-orange-600" /><h3 className="font-semibold dark:text-white">Remise en ordre</h3></div>
        <div className="flex gap-1">
          <button onClick={onDuplicate} className="p-1.5 text-blue-500 hover:bg-blue-100 rounded"><Copy className="w-4 h-4" /></button>
          <button onClick={onDelete} className="p-1.5 text-red-500 hover:bg-red-100 rounded"><X className="w-4 h-4" /></button>
        </div>
      </div>
      <div className="space-y-3">
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Consigne</label>
          <textarea value={data.question || ''} onChange={e => update('question', e.target.value)} className="input w-full min-h-[60px] mt-1" placeholder="Ex: Remettez les étapes dans le bon ordre..." />
        </div>
        <p className="text-xs text-gray-500 dark:text-gray-400">Entrez les éléments dans le <strong>bon ordre</strong>. Ils seront mélangés dans l'examen.</p>
        <div className="space-y-2">
          {(data.items || []).map((item, i) => (
            <div key={item.id} className="flex items-center gap-2">
              <span className="w-6 h-6 bg-orange-200 text-orange-800 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0">{i+1}</span>
              <input value={item.text} onChange={e => updateItem(i, e.target.value)} className="input flex-1" placeholder={`Étape ${i+1}...`} />
              <button onClick={() => removeItem(i)} className="text-red-400 hover:text-red-600 p-1"><Trash2 className="w-4 h-4" /></button>
            </div>
          ))}
          <button onClick={addItem} className="flex items-center gap-1 text-orange-700 hover:text-orange-900 text-sm">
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
