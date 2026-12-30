import { RubricComponent, RubricCriterion } from '../../types';
import { X, Plus, Trash2, Copy } from 'lucide-react';

interface Props { data: RubricComponent; onChange: (d: RubricComponent) => void; onDelete: () => void; onDuplicate: () => void; }

export default function RubricComponentEditor({ data, onChange, onDelete, onDuplicate }: Props) {
  const update = (f: string, v: any) => onChange({ ...data, [f]: v });
  const updateLevel = (i: number, v: string) => { const l = [...data.levels]; l[i] = v; update('levels', l); };
  const addLevel = () => update('levels', [...data.levels, `Niveau ${data.levels.length + 1}`]);
  const removeLevel = (i: number) => update('levels', data.levels.filter((_, idx) => idx !== i));
  const addCriterion = () => update('criteria', [...data.criteria, { id: `c-${Date.now()}`, label: '', maxPoints: 2, descriptors: data.levels.map(() => '') }]);
  const updateCriterion = (i: number, field: keyof RubricCriterion, v: any) => {
    const c = [...data.criteria]; c[i] = { ...c[i], [field]: v }; update('criteria', c);
  };
  const updateDescriptor = (ci: number, li: number, v: string) => {
    const c = [...data.criteria]; const d = [...c[ci].descriptors]; d[li] = v; c[ci] = { ...c[ci], descriptors: d }; update('criteria', c);
  };
  const removeCriterion = (i: number) => update('criteria', data.criteria.filter((_, idx) => idx !== i));

  return (
    <div className="border-2 border-rose-300 rounded-lg p-5 bg-rose-50 dark:bg-rose-900/10 dark:border-rose-700">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2"><span className="text-lg">📊</span><h3 className="font-semibold dark:text-white">Grille de correction (Rubric)</h3></div>
        <div className="flex gap-1">
          <button onClick={onDuplicate} className="p-1.5 text-blue-500 hover:bg-blue-100 rounded"><Copy className="w-4 h-4" /></button>
          <button onClick={onDelete} className="p-1.5 text-red-500 hover:bg-red-100 rounded"><X className="w-4 h-4" /></button>
        </div>
      </div>
      <div className="space-y-3">
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Titre</label>
          <input value={data.title || ''} onChange={e => update('title', e.target.value)} className="input w-full mt-1" placeholder="Ex: Grille d'évaluation de la production écrite" />
        </div>
        <div>
          <div className="flex justify-between items-center mb-2">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Niveaux ({data.levels.length})</label>
            <button onClick={addLevel} className="text-xs text-rose-600 hover:text-rose-800"><Plus className="w-3 h-3 inline" /> Ajouter</button>
          </div>
          <div className="flex gap-2 flex-wrap">
            {data.levels.map((l, i) => (
              <div key={i} className="flex items-center gap-1 bg-white dark:bg-slate-700 border rounded-lg px-2 py-1">
                <input value={l} onChange={e => updateLevel(i, e.target.value)} className="bg-transparent text-sm w-20 dark:text-white" />
                {data.levels.length > 2 && <button onClick={() => removeLevel(i)} className="text-red-400"><X className="w-3 h-3" /></button>}
              </div>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead>
              <tr className="bg-rose-100 dark:bg-rose-900/30">
                <th className="border p-2 text-left">Critère</th>
                <th className="border p-2 text-center w-16">Pts max</th>
                {data.levels.map((l, i) => <th key={i} className="border p-2 text-center min-w-[80px]">{l}</th>)}
                <th className="border p-2 w-8"></th>
              </tr>
            </thead>
            <tbody>
              {data.criteria.map((c, ci) => (
                <tr key={c.id} className="hover:bg-rose-50 dark:hover:bg-rose-900/10">
                  <td className="border p-1"><input value={c.label} onChange={e => updateCriterion(ci, 'label', e.target.value)} className="w-full bg-transparent text-sm dark:text-white" placeholder="Critère..." /></td>
                  <td className="border p-1 text-center"><input type="number" value={c.maxPoints} onChange={e => updateCriterion(ci, 'maxPoints', parseFloat(e.target.value))} className="w-12 bg-transparent text-center text-sm dark:text-white" min="0" step="0.5" /></td>
                  {data.levels.map((_, li) => (
                    <td key={li} className="border p-1"><input value={c.descriptors[li] || ''} onChange={e => updateDescriptor(ci, li, e.target.value)} className="w-full bg-transparent text-xs dark:text-white" placeholder="Descripteur..." /></td>
                  ))}
                  <td className="border p-1"><button onClick={() => removeCriterion(ci)} className="text-red-400 hover:text-red-600"><Trash2 className="w-3 h-3" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <button onClick={addCriterion} className="flex items-center gap-1 text-rose-700 hover:text-rose-900 text-sm">
          <Plus className="w-4 h-4" /> Ajouter un critère
        </button>
      </div>
    </div>
  );
}
