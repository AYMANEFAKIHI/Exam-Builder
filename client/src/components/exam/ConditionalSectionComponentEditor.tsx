import { ConditionalSectionComponent } from '../../types';
import { X, Copy } from 'lucide-react';

interface Props { data: ConditionalSectionComponent; onChange: (d: ConditionalSectionComponent) => void; onDelete: () => void; onDuplicate: () => void; }

export default function ConditionalSectionComponentEditor({ data, onChange, onDelete, onDuplicate }: Props) {
  const update = (f: string, v: any) => onChange({ ...data, [f]: v });
  return (
    <div className="border-2 border-fuchsia-300 rounded-lg p-5 bg-fuchsia-50 dark:bg-fuchsia-900/10 dark:border-fuchsia-700">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2"><span className="text-lg">⚡</span><h3 className="font-semibold dark:text-white">Section conditionnelle (AU CHOIX)</h3></div>
        <div className="flex gap-1">
          <button onClick={onDuplicate} className="p-1.5 text-blue-500 hover:bg-blue-100 rounded"><Copy className="w-4 h-4" /></button>
          <button onClick={onDelete} className="p-1.5 text-red-500 hover:bg-red-100 rounded"><X className="w-4 h-4" /></button>
        </div>
      </div>
      <div className="space-y-3">
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Consigne globale</label>
          <input value={data.instruction} onChange={e => update('instruction', e.target.value)} className="input w-full mt-1" placeholder="Ex: Traitez l'un des deux sujets au choix" />
        </div>
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Séparateur</label>
          <div className="flex gap-2 mt-1">
            {['OU', 'OR', 'أو'].map(s => (
              <button key={s} onClick={() => update('separator', s)} className={`px-4 py-1.5 rounded-full font-bold text-sm border-2 transition ${data.separator === s ? 'bg-fuchsia-600 text-white border-fuchsia-600' : 'border-gray-300 text-gray-600 hover:border-fuchsia-400'}`}>{s}</button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-white dark:bg-slate-800 border rounded-lg p-3">
            <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase mb-2 block">Sujet A</label>
            <input value={data.leftTitle} onChange={e => update('leftTitle', e.target.value)} className="input w-full mb-2" placeholder="Titre du sujet A" />
            <div className="flex items-center gap-2">
              <label className="text-xs text-gray-600 dark:text-gray-400">Points:</label>
              <input type="number" value={data.leftPoints} onChange={e => update('leftPoints', parseFloat(e.target.value))} className="input w-20" min="0" step="0.5" />
            </div>
          </div>
          <div className="bg-white dark:bg-slate-800 border rounded-lg p-3">
            <label className="text-xs font-bold text-gray-600 dark:text-gray-400 uppercase mb-2 block">Sujet B</label>
            <input value={data.rightTitle} onChange={e => update('rightTitle', e.target.value)} className="input w-full mb-2" placeholder="Titre du sujet B" />
            <div className="flex items-center gap-2">
              <label className="text-xs text-gray-600 dark:text-gray-400">Points:</label>
              <input type="number" value={data.rightPoints} onChange={e => update('rightPoints', parseFloat(e.target.value))} className="input w-20" min="0" step="0.5" />
            </div>
          </div>
        </div>
        <div className="bg-fuchsia-100 dark:bg-fuchsia-900/20 border border-fuchsia-300 rounded-lg p-3 text-center">
          <p className="text-xs text-fuchsia-700 dark:text-fuchsia-300 font-semibold mb-1">{data.instruction}</p>
          <div className="flex items-center justify-center gap-4">
            <span className="text-sm font-bold">{data.leftTitle || 'Sujet A'} ({data.leftPoints}pts)</span>
            <span className="text-xl font-black text-fuchsia-600 border-2 border-fuchsia-400 rounded-full w-10 h-10 flex items-center justify-center">{data.separator}</span>
            <span className="text-sm font-bold">{data.rightTitle || 'Sujet B'} ({data.rightPoints}pts)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
