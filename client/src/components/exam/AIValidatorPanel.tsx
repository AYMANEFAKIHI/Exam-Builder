import { useState } from 'react';
import { ShieldCheck, Loader2, AlertTriangle, Info, XCircle, FileText, Copy, ChevronDown, ChevronUp } from 'lucide-react';
import { validateExam, generateAnswerKey, generateQuestionVariations, type ValidationResult, type AnswerKeyItem } from '../../services/aiService';
import type { ExamComponent } from '../../types';
import { toast } from 'react-toastify';

interface Props {
  examTitle: string;
  components: ExamComponent[];
  onAddComponents: (components: ExamComponent[]) => void;
}

type Tab = 'validate' | 'answerKey' | 'variations';

export default function AIValidatorPanel({ examTitle, components, onAddComponents }: Props) {
  const [tab, setTab] = useState<Tab>('validate');

  // Validation state
  const [validating, setValidating] = useState(false);
  const [validation, setValidation] = useState<ValidationResult | null>(null);

  // Answer key state
  const [genKey, setGenKey] = useState(false);
  const [answerKey, setAnswerKey] = useState<AnswerKeyItem[]>([]);

  // Variations state
  const [varLoading, setVarLoading] = useState(false);
  const [selectedQCMIndex, setSelectedQCMIndex] = useState<number>(0);
  const [varCount, setVarCount] = useState(2);
  const [varLanguage, setVarLanguage] = useState<'fr' | 'en' | 'ar'>('fr');
  const [variations, setVariations] = useState<any[]>([]);

  const qcmComponents = components.filter(c => c.type === 'qcm');

  const runValidation = async () => {
    setValidating(true);
    setValidation(null);
    try {
      const result = await validateExam(examTitle, components);
      setValidation(result);
    } catch (e: any) {
      toast.error('Erreur validation: ' + e.message);
    } finally {
      setValidating(false);
    }
  };

  const runAnswerKey = async () => {
    setGenKey(true);
    setAnswerKey([]);
    try {
      const key = await generateAnswerKey(examTitle, components);
      setAnswerKey(key);
    } catch (e: any) {
      toast.error('Erreur corrigé: ' + e.message);
    } finally {
      setGenKey(false);
    }
  };

  const runVariations = async () => {
    if (qcmComponents.length === 0) { toast.error('Aucune question QCM trouvée.'); return; }
    const qcm = qcmComponents[selectedQCMIndex] as any;
    setVarLoading(true);
    setVariations([]);
    try {
      const vars = await generateQuestionVariations(qcm.question, qcm.options, varCount, varLanguage);
      setVariations(vars);
    } catch (e: any) {
      toast.error('Erreur variantes: ' + e.message);
    } finally {
      setVarLoading(false);
    }
  };

  const addVariationsToExam = () => {
    const newComps: ExamComponent[] = variations.map((v, i) => ({
      id: `ai-var-${Date.now()}-${i}`,
      type: 'qcm' as const,
      order: components.length + i,
      question: v.question,
      options: v.options,
      multipleAnswers: false,
      points: v.points || 2,
      latex: false,
      columns: 1 as const,
    }));
    onAddComponents(newComps);
    toast.success(`${newComps.length} variante(s) ajoutée(s) !`);
  };

  const copyAnswerKey = () => {
    const text = answerKey.map(k => `Q${k.componentIndex + 1}. ${k.question}\n→ ${k.answer} [${k.points} pts]`).join('\n\n');
    navigator.clipboard.writeText(text);
    toast.success('Corrigé copié !');
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-gray-200 dark:border-slate-700 overflow-hidden">
      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800">
        {([
          ['validate', '🛡️ Valider', 'validate'],
          ['answerKey', '🗝️ Corrigé', 'answerKey'],
          ['variations', '🔄 Variantes', 'variations'],
        ] as [Tab, string, string][]).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex-1 py-2.5 text-xs font-semibold transition ${tab === key ? 'text-violet-600 border-b-2 border-violet-600 bg-white dark:bg-slate-900' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="p-4">

        {/* ── Validate Tab ── */}
        {tab === 'validate' && (
          <div className="space-y-4">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              L'IA analyse la qualité de votre examen : cohérence des points, réponses manquantes, équilibre...
            </p>
            <button
              onClick={runValidation}
              disabled={validating || components.length === 0}
              className="w-full bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white font-semibold rounded-lg py-2.5 flex items-center justify-center gap-2 transition text-sm"
            >
              {validating ? <><Loader2 className="w-4 h-4 animate-spin" /> Analyse en cours...</> : <><ShieldCheck className="w-4 h-4" /> Analyser l'examen</>}
            </button>

            {validation && (
              <div className="space-y-3">
                {/* Score */}
                <div className="flex items-center gap-3 p-3 rounded-lg bg-gray-50 dark:bg-slate-800">
                  <div className={`text-3xl font-black ${validation.score >= 80 ? 'text-green-600' : validation.score >= 60 ? 'text-amber-500' : 'text-red-500'}`}>
                    {validation.score}
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">Score qualité</p>
                    <div className="w-32 bg-gray-200 rounded-full h-2 mt-1">
                      <div className={`h-2 rounded-full ${validation.score >= 80 ? 'bg-green-500' : validation.score >= 60 ? 'bg-amber-400' : 'bg-red-500'}`} style={{ width: `${validation.score}%` }} />
                    </div>
                  </div>
                </div>

                {/* Issues */}
                {validation.issues.length > 0 && (
                  <div className="space-y-2">
                    {validation.issues.map((issue, i) => (
                      <div key={i} className={`flex gap-2 p-2.5 rounded-lg text-xs ${
                        issue.severity === 'error' ? 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300' :
                        issue.severity === 'warning' ? 'bg-amber-50 dark:bg-amber-900/20 text-amber-700 dark:text-amber-300' :
                        'bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'
                      }`}>
                        {issue.severity === 'error' ? <XCircle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" /> :
                         issue.severity === 'warning' ? <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" /> :
                         <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />}
                        <span>{issue.componentIndex !== undefined ? `Composant ${issue.componentIndex + 1}: ` : ''}{issue.message}</span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Suggestions */}
                {validation.suggestions.length > 0 && (
                  <div className="bg-violet-50 dark:bg-violet-900/20 rounded-lg p-3">
                    <p className="text-xs font-semibold text-violet-700 dark:text-violet-300 mb-1.5">💡 Suggestions</p>
                    {validation.suggestions.map((s, i) => (
                      <p key={i} className="text-xs text-violet-600 dark:text-violet-400">• {s}</p>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ── Answer Key Tab ── */}
        {tab === 'answerKey' && (
          <div className="space-y-4">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Génère automatiquement le corrigé de toutes les questions de votre examen.
            </p>
            <button
              onClick={runAnswerKey}
              disabled={genKey || components.length === 0}
              className="w-full bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white font-semibold rounded-lg py-2.5 flex items-center justify-center gap-2 transition text-sm"
            >
              {genKey ? <><Loader2 className="w-4 h-4 animate-spin" /> Génération...</> : <><FileText className="w-4 h-4" /> Générer le corrigé</>}
            </button>

            {answerKey.length > 0 && (
              <>
                <button onClick={copyAnswerKey} className="w-full flex items-center justify-center gap-2 text-xs text-violet-600 hover:text-violet-800 border border-violet-300 rounded-lg py-2 transition">
                  <Copy className="w-3.5 h-3.5" /> Copier le corrigé
                </button>
                <div className="space-y-2 max-h-80 overflow-y-auto">
                  {answerKey.map((item, i) => (
                    <div key={i} className="bg-gray-50 dark:bg-slate-800 rounded-lg p-3">
                      <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1 truncate">
                        Q{item.componentIndex + 1}. {item.question}
                      </p>
                      <p className="text-xs text-green-700 dark:text-green-400 font-medium">→ {item.answer}</p>
                      <p className="text-xs text-gray-400 mt-0.5">{item.points} pts</p>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* ── Variations Tab ── */}
        {tab === 'variations' && (
          <div className="space-y-4">
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Génère des variantes d'une question QCM pour éviter la triche entre étudiants.
            </p>

            {qcmComponents.length === 0 ? (
              <p className="text-xs text-amber-600 bg-amber-50 rounded-lg p-3">Ajoutez d'abord des questions QCM à votre examen.</p>
            ) : (
              <>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Question source</label>
                  <select
                    value={selectedQCMIndex}
                    onChange={e => setSelectedQCMIndex(Number(e.target.value))}
                    className="w-full rounded-lg border border-gray-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-violet-500"
                  >
                    {qcmComponents.map((c, i) => (
                      <option key={i} value={i}>Q{i + 1}: {(c as any).question?.slice(0, 50)}...</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Nb variantes</label>
                    <input type="number" min={1} max={5} value={varCount} onChange={e => setVarCount(Number(e.target.value))}
                      className="w-full rounded-lg border border-gray-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-xs px-3 py-2" />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Langue</label>
                    <select value={varLanguage} onChange={e => setVarLanguage(e.target.value as any)}
                      className="w-full rounded-lg border border-gray-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-xs px-3 py-2">
                      <option value="fr">Français</option>
                      <option value="en">English</option>
                      <option value="ar">العربية</option>
                    </select>
                  </div>
                </div>

                <button
                  onClick={runVariations}
                  disabled={varLoading}
                  className="w-full bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white font-semibold rounded-lg py-2.5 flex items-center justify-center gap-2 transition text-sm"
                >
                  {varLoading ? <><Loader2 className="w-4 h-4 animate-spin" /> Génération...</> : '🔄 Générer les variantes'}
                </button>

                {variations.length > 0 && (
                  <>
                    <button onClick={addVariationsToExam} className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-lg py-2 text-sm transition">
                      ➕ Ajouter {variations.length} variante(s) à l'examen
                    </button>
                    <div className="space-y-2 max-h-64 overflow-y-auto">
                      {variations.map((v, i) => (
                        <div key={i} className="bg-gray-50 dark:bg-slate-800 rounded-lg p-3">
                          <p className="text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Variante {i + 1}</p>
                          <p className="text-xs text-gray-600 dark:text-gray-400 mb-1.5">{v.question}</p>
                          {v.options?.map((opt: any, j: number) => (
                            <p key={j} className={`text-xs ${opt.isCorrect ? 'text-green-700 font-semibold' : 'text-gray-500'}`}>
                              {String.fromCharCode(65+j)}. {opt.text} {opt.isCorrect ? '✓' : ''}
                            </p>
                          ))}
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
