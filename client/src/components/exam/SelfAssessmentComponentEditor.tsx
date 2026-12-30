import { SelfAssessmentComponent } from '../../types';
import { X, Plus, Trash2, Copy } from 'lucide-react';

interface Props { data: SelfAssessmentComponent; onChange: (d: SelfAssessmentComponent) => void; onDelete: () => void; onDuplicate: () => void; }

export default function SelfAssessmentComponentEditor({ data, onChange, onDelete, onDuplicate }: Props) {
  const update = (f: string, v: any) => onChange({ ...data, [f]: v });
  const addCriterion = () => update('criteria', [...data.criteria, { id: `c-${Date.now()}`, label: '' }]);
  const updateCriterion = (i: number, label: string) => { const c = [...data.criteria]; c[i] = { ...c[i], label }; update('criteria', c); };
  const removeCriterion = (i: number) => update('criteria', data.criteria.filter((_, idx) => idx !== i));
  const addLevel = () => update('levels', [...data.levels, '']);
  const updateLevel = (i: number, v: string) => { const l = [...data.levels]; l[i] = v; update('levels', l); };
  const removeLevel = (i: number) => update('levels', data.levels.filter((_, idx) => idx !== i));

  return (
    <div className="border-2 border-cyan-300 rounded-lg p-5 bg-cyan-50 dark:bg-cyan-900/10 dark:border-cyan-700">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2"><span className="text-lg">🪞</span><h3 className="font-semibold dark:text-white">Grille d'auto-évaluation</h3></div>
        <div className="flex gap-1">
          <button onClick={onDuplicate} className="p-1.5 text-blue-500 hover:bg-blue-100 rounded"><Copy className="w-4 h-4" /></button>
          <button onClick={onDelete} className="p-1.5 text-red-500 hover:bg-red-100 rounded"><X className="w-4 h-4" /></button>
        </div>
      </div>
      <div className="space-y-3">
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Titre</label>
          <input value={data.title || ''} onChange={e => update('title', e.target.value)} className="input w-full mt-1" placeholder="Ex: Évaluez votre travail" />
        </div>
        <div className="flex gap-4">
          <div className="flex-1">
            <div className="flex justify-between items-center mb-1">
              <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Niveaux</label>
              <button onClick={addLevel} className="text-xs text-cyan-600"><Plus className="w-3 h-3 inline" /> Ajouter</button>
            </div>
            <div className="flex flex-wrap gap-2">
              {data.levels.map((l, i) => (
                <div key={i} className="flex items-center gap-1 bg-white dark:bg-slate-700 border rounded-lg px-2 py-1">
                  <input value={l} onChange={e => updateLevel(i, e.target.value)} className="bg-transparent text-xs w-16 dark:text-white" />
                  {data.levels.length > 2 && <button onClick={() => removeLevel(i)} className="text-red-400"><X className="w-3 h-3" /></button>}
                </div>
              ))}
            </div>
          </div>
        </div>
        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Critères</label>
            <button onClick={addCriterion} className="text-xs text-cyan-600"><Plus className="w-3 h-3 inline" /> Ajouter</button>
          </div>
          <div className="space-y-2">
            {data.criteria.map((c, i) => (
              <div key={c.id} className="flex items-center gap-2">
                <input value={c.label} onChange={e => updateCriterion(i, e.target.value)} className="input flex-1" placeholder={`Critère ${i+1}...`} />
                <button onClick={() => removeCriterion(i)} className="text-red-400 hover:text-red-600 p-1"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs border-collapse">
            <thead><tr className="bg-cyan-100 dark:bg-cyan-900/30">
              <th className="border p-2 text-left">Je suis capable de...</th>
              {data.levels.map((l, i) => <th key={i} className="border p-2 text-center">{l}</th>)}
            </tr></thead>
            <tbody>
              {data.criteria.map((c, i) => (
                <tr key={c.id} className="hover:bg-cyan-50 dark:hover:bg-cyan-900/10">
                  <td className="border p-2">{c.label || `Critère ${i+1}`}</td>
                  {data.levels.map((_, li) => <td key={li} className="border p-2 text-center">○</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
