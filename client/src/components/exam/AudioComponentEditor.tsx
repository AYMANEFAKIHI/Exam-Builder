import { AudioComponent } from '../../types';
import { X, Copy, Volume2 } from 'lucide-react';

interface Props { data: AudioComponent; onChange: (d: AudioComponent) => void; onDelete: () => void; onDuplicate: () => void; }

export default function AudioComponentEditor({ data, onChange, onDelete, onDuplicate }: Props) {
  const update = (f: string, v: any) => onChange({ ...data, [f]: v });
  return (
    <div className="border-2 border-sky-300 rounded-lg p-5 bg-sky-50 dark:bg-sky-900/10 dark:border-sky-700">
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-2"><Volume2 className="w-5 h-5 text-sky-600" /><h3 className="font-semibold dark:text-white">Exercice audio / Dictée</h3></div>
        <div className="flex gap-1">
          <button onClick={onDuplicate} className="p-1.5 text-blue-500 hover:bg-blue-100 rounded"><Copy className="w-4 h-4" /></button>
          <button onClick={onDelete} className="p-1.5 text-red-500 hover:bg-red-100 rounded"><X className="w-4 h-4" /></button>
        </div>
      </div>
      <div className="space-y-3">
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Consigne pour l'étudiant</label>
          <textarea value={data.instruction} onChange={e => update('instruction', e.target.value)} className="input w-full min-h-[70px] mt-1"
            placeholder="Ex: Écoutez l'enregistrement et répondez aux questions..." />
        </div>
        <div>
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Étiquette de la piste audio</label>
          <input value={data.audioLabel || ''} onChange={e => update('audioLabel', e.target.value)} className="input w-full mt-1" placeholder="Ex: Document 1 — Entretien radio" />
        </div>
        <div className="flex gap-4 items-center">
          <div>
            <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Écoutes autorisées:</label>
            <select value={data.listensAllowed} onChange={e => update('listensAllowed', parseInt(e.target.value))} className="ml-2 border rounded px-2 py-1 text-sm dark:bg-slate-700 dark:text-white">
              <option value={1}>1 fois</option><option value={2}>2 fois</option><option value={3}>3 fois</option><option value={0}>Illimité</option>
            </select>
          </div>
          <label className="flex items-center gap-2 text-sm text-gray-700 dark:text-gray-300">
            <input type="checkbox" checked={data.transcriptHidden} onChange={e => update('transcriptHidden', e.target.checked)} />
            Masquer la transcription
          </label>
        </div>
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium text-gray-700 dark:text-gray-300">Points:</label>
          <input type="number" value={data.points || 0} onChange={e => update('points', parseFloat(e.target.value) || 0)} className="input w-20" min="0" step="0.5" />
        </div>
        <div className="bg-white dark:bg-slate-800 border border-sky-200 rounded-lg p-4 flex items-center gap-4">
          <div className="w-12 h-12 bg-sky-100 rounded-full flex items-center justify-center flex-shrink-0">
            <Volume2 className="w-6 h-6 text-sky-600" />
          </div>
          <div>
            <p className="font-semibold text-sm text-gray-800 dark:text-gray-200">🎧 {data.audioLabel || 'Document audio'}</p>
            <p className="text-xs text-gray-500">{data.listensAllowed === 0 ? 'Écoutes illimitées' : `${data.listensAllowed} écoute(s) autorisée(s)`}</p>
            <p className="text-xs text-gray-400 mt-1 italic">{data.instruction}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
