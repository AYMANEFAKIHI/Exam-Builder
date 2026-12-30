import { ReadingPassageComponent } from '../../types';
import { X, Copy } from 'lucide-react';

interface Props { data: ReadingPassageComponent; onChange: (d: ReadingPassageComponent) => void; onDelete: () => void; onDuplicate: () => void; }

export default function ReadingPassageComponentEditor({ data, onChange, onDelete, onDuplicate }: Props) {
  const update = (f: string, v: any) => onChange({ ...data, [f]: v });
  const lineCount = (data.content || '').split('\n').length;
  return (
    <div className="border-2 border-teal-300 rounded-lg p-5 bg-teal-50 dark:bg-teal-900/10 dark:border-teal-700">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2"><span className="text-lg">📖</span><h3 className="font-semibold dark:text-white">Texte de lecture</h3></div>
        <div className="flex gap-1">
          <button onClick={onDuplicate} className="p-1.5 text-blue-500 hover:bg-blue-100 rounded"><Copy className="w-4 h-4" /></button>
          <button onClick={onDelete} className="p-1.5 text-red-500 hover:bg-red-100 rounded"><X className="w-4 h-4" /></button>
        </div>
      </div>
      <div className="space-y-3">
        <div className="flex gap-3">
          <div className="flex-1">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Titre du texte</label>
            <input value={data.title || ''} onChange={e => update('title', e.target.value)} className="input w-full mt-1" placeholder="Ex: Le réchauffement climatique" />
          </div>
        </div>
        <div>
          <div className="flex justify-between items-center mb-1">
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Contenu du texte</label>
            <label className="flex items-center gap-2 text-xs text-gray-600">
              <input type="checkbox" checked={data.lineNumbering} onChange={e => update('lineNumbering', e.target.checked)} />
              Numérotation des lignes
            </label>
          </div>
          <textarea value={data.content} onChange={e => update('content', e.target.value)}
            className="input w-full min-h-[160px] font-serif leading-7" placeholder="Collez ou tapez le texte ici..." />
          <p className="text-xs text-gray-400 mt-1">{lineCount} ligne(s)</p>
        </div>
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Source / Référence</label>
          <input value={data.source || ''} onChange={e => update('source', e.target.value)} className="input w-full mt-1" placeholder="Ex: Le Monde, 2024 / Victor Hugo, Les Misérables" />
        </div>
        <div className="bg-white dark:bg-slate-800 rounded-lg border border-teal-200 p-4">
          <p className="text-xs text-gray-400 mb-2">Aperçu dans l'examen</p>
          <div className="border border-gray-300 rounded p-3 bg-gray-50">
            {data.title && <p className="font-bold text-center mb-2 underline">{data.title}</p>}
            <div className="flex gap-3">
              {data.lineNumbering && (
                <div className="text-xs text-gray-400 select-none leading-7">
                  {Array.from({ length: Math.max(lineCount, 3) }).map((_, i) => <div key={i}>{i+1}</div>)}
                </div>
              )}
              <p className="text-sm leading-7 whitespace-pre-wrap flex-1 font-serif">{data.content || 'Le texte apparaîtra ici...'}</p>
            </div>
            {data.source && <p className="text-xs text-right text-gray-500 mt-2 italic">{data.source}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
