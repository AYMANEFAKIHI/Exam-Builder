import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useExamStore } from '../store/examStore';
import { ChevronRight, ChevronLeft, Sparkles, BookOpen, FileText, Zap, X } from 'lucide-react';

const TEMPLATES = [
  {
    id: 'bac-math', label: 'Bac Mathématiques', icon: '📐', description: 'Exercices, formules, repères graphiques',
    components: [
      { id: 'h-1', type: 'header', order: 0, examTitle: 'Examen de Mathématiques', academicYear: '2024-2025', semester: 'Semestre 1', duration: '2 heures', studentFields: { name: true, firstName: true, classGroup: true } },
      { id: 'ex-1', type: 'exerciseHeader', order: 1, exerciseNumber: 1, title: 'Analyse', points: 8 },
      { id: 'q-1', type: 'text', order: 2, content: 'Soit f une fonction définie sur ℝ. Répondez aux questions suivantes.', points: 0, latex: false },
      { id: 'sa-1', type: 'shortAnswer', order: 3, question: '1. Calculez la dérivée de f(x) = x² + 2x - 3.', lineCount: 3, points: 2, latex: true },
      { id: 'g-1', type: 'graphAxes', order: 4, xLabel: 'x', yLabel: 'y', xMin: -5, xMax: 5, yMin: -5, yMax: 5, gridStep: 1, width: 150, height: 150, instructions: '2. Tracez la courbe de f sur le repère ci-dessous.', points: 3 },
      { id: 'sc-1', type: 'scratchpad', order: 5, label: 'Espace de calcul', height: 120, gridStyle: 'squares' },
      { id: 'ex-2', type: 'exerciseHeader', order: 6, exerciseNumber: 2, title: 'Probabilités', points: 6 },
      { id: 'qcm-1', type: 'qcm', order: 7, question: 'Dans une urne contenant 3 boules rouges et 2 boules bleues, la probabilité de tirer une boule rouge est :', options: [{ id: 'o1', text: '2/5', isCorrect: false }, { id: 'o2', text: '3/5', isCorrect: true }, { id: 'o3', text: '1/2', isCorrect: false }, { id: 'o4', text: '3/2', isCorrect: false }], multipleAnswers: false, points: 2, latex: true, columns: 2 },
    ],
    tags: ['Mathématiques', 'Baccalauréat'],
  },
  {
    id: 'english-lang', label: 'Contrôle Anglais', icon: '🇬🇧', description: 'Compréhension, QCM, production écrite',
    components: [
      { id: 'h-1', type: 'header', order: 0, examTitle: 'English Language Test', academicYear: '2024-2025', semester: 'Term 1', duration: '1h30', studentFields: { name: true, firstName: true, classGroup: true } },
      { id: 'rp-1', type: 'readingPassage', order: 1, title: 'Reading Comprehension', content: 'Climate change is one of the most pressing issues of our time. Scientists around the world agree that human activities are the main cause of global warming. Rising temperatures, melting ice caps, and extreme weather events are just some of the consequences we face today.', source: 'Adapted from National Geographic, 2024', lineNumbering: true },
      { id: 'ex-1', type: 'exerciseHeader', order: 2, exerciseNumber: 1, title: 'Comprehension', points: 6 },
      { id: 'tf-1', type: 'trueFalse', order: 3, statements: [{ id: 's1', text: 'Human activities cause global warming.', latex: false }, { id: 's2', text: 'Ice caps are growing due to climate change.', latex: false }, { id: 's3', text: 'Extreme weather events are a consequence of climate change.', latex: false }], displayStyle: 'circles', points: 3 },
      { id: 'ex-2', type: 'exerciseHeader', order: 4, exerciseNumber: 2, title: 'Vocabulary', points: 4 },
      { id: 'wb-1', type: 'wordBank', order: 5, words: ['warming', 'consequences', 'scientists', 'activities', 'temperatures'], instruction: 'Fill in the blanks using the words from the box:', points: 2 },
      { id: 'fib-1', type: 'fillInBlanks', order: 6, content: '[Scientists] agree that human [activities] cause global [warming]. Rising [temperatures] have serious [consequences].', points: 2, latex: false },
      { id: 'ex-3', type: 'exerciseHeader', order: 7, exerciseNumber: 3, title: 'Written Production', points: 10 },
      { id: 'wa-1', type: 'writingArea', order: 8, lineCount: 15, lineStyle: 'ruled', points: 10 },
    ],
    tags: ['Anglais', 'Langue'],
  },
  {
    id: 'science-bio', label: 'Contrôle Sciences', icon: '🔬', description: 'QCM, vrai/faux, schémas',
    components: [
      { id: 'h-1', type: 'header', order: 0, examTitle: 'Contrôle de Sciences de la Vie et de la Terre', academicYear: '2024-2025', semester: 'Semestre 1', duration: '1 heure', studentFields: { name: true, firstName: true, classGroup: true } },
      { id: 'ex-1', type: 'exerciseHeader', order: 1, exerciseNumber: 1, title: 'Questions à Choix Multiples', points: 8 },
      { id: 'qcm-1', type: 'qcm', order: 2, question: 'La photosynthèse a lieu dans :', options: [{ id: 'o1', text: 'Les mitochondries', isCorrect: false }, { id: 'o2', text: 'Les chloroplastes', isCorrect: true }, { id: 'o3', text: 'Le noyau', isCorrect: false }, { id: 'o4', text: 'Le réticulum', isCorrect: false }], multipleAnswers: false, points: 2, latex: false, columns: 2 },
      { id: 'ex-2', type: 'exerciseHeader', order: 3, exerciseNumber: 2, title: 'Vrai ou Faux', points: 6 },
      { id: 'tf-1', type: 'trueFalse', order: 4, statements: [{ id: 's1', text: 'La chlorophylle absorbe la lumière pour produire de l\'énergie.', latex: false }, { id: 's2', text: 'Les animaux sont capables de photosynthèse.', latex: false }, { id: 's3', text: 'Le dioxyde de carbone est utilisé lors de la photosynthèse.', latex: false }], displayStyle: 'circles', points: 3 },
      { id: 'ex-3', type: 'exerciseHeader', order: 5, exerciseNumber: 3, title: 'Rédaction', points: 6 },
      { id: 'sa-1', type: 'shortAnswer', order: 6, question: 'Expliquez le rôle de la chlorophylle dans la photosynthèse.', lineCount: 4, points: 4, latex: false },
      { id: 'g-1', type: 'geometry', order: 7, gridType: 'squares', width: 100, height: 80, instructions: 'Faites un schéma annoté d\'un chloroplaste.', points: 2 },
    ],
    tags: ['Sciences', 'SVT'],
  },
  {
    id: 'history', label: 'Contrôle Histoire', icon: '📜', description: 'Frise, questions, rédaction',
    components: [
      { id: 'h-1', type: 'header', order: 0, examTitle: 'Contrôle d\'Histoire', academicYear: '2024-2025', semester: 'Semestre 1', duration: '1h30', studentFields: { name: true, firstName: true, classGroup: true } },
      { id: 'ex-1', type: 'exerciseHeader', order: 1, exerciseNumber: 1, title: 'Frise chronologique', points: 4 },
      { id: 'tl-1', type: 'timeline', order: 2, title: 'La Révolution française', startYear: 1789, endYear: 1799, events: [{ id: 'e1', date: '1789', label: '', showDate: true, showLabel: false }, { id: 'e2', date: '1791', label: '', showDate: true, showLabel: false }, { id: 'e3', date: '1793', label: '', showDate: true, showLabel: false }, { id: 'e4', date: '1799', label: '', showDate: true, showLabel: false }], points: 4 },
      { id: 'ex-2', type: 'exerciseHeader', order: 3, exerciseNumber: 2, title: 'Questions de cours', points: 8 },
      { id: 'ord-1', type: 'ordering', order: 4, question: 'Remettez ces événements dans l\'ordre chronologique :', items: [{ id: 'o1', text: 'Prise de la Bastille' }, { id: 'o2', text: 'Déclaration des droits de l\'Homme' }, { id: 'o3', text: 'Exécution de Louis XVI' }, { id: 'o4', text: 'Coup d\'état de Napoléon' }], points: 4 },
      { id: 'ex-3', type: 'exerciseHeader', order: 5, exerciseNumber: 3, title: 'Production écrite', points: 8 },
      { id: 'wa-1', type: 'writingArea', order: 6, lineCount: 20, lineStyle: 'ruled', points: 8 },
    ],
    tags: ['Histoire', 'Baccalauréat'],
  },
  {
    id: 'blank', label: 'Examen vierge', icon: '📄', description: 'Commencez avec un en-tête vide',
    components: [
      { id: 'h-1', type: 'header', order: 0, examTitle: '', academicYear: '2024-2025', semester: '', duration: '', studentFields: { name: true, firstName: true, classGroup: true } },
      { id: 'ex-1', type: 'exerciseHeader', order: 1, exerciseNumber: 1, title: '', points: 0 },
    ],
    tags: [],
  },
];

interface Props { onClose: () => void; }

export default function OnboardingWizard({ onClose }: Props) {
  const [step, setStep] = useState(0);
  const [selectedTemplate, setSelectedTemplate] = useState<typeof TEMPLATES[0] | null>(null);
  const [examTitle, setExamTitle] = useState('');
  const [creating, setCreating] = useState(false);
  const { createExam } = useExamStore();
  const navigate = useNavigate();

  const handleCreate = async () => {
    if (!selectedTemplate) return;
    setCreating(true);
    try {
      const title = examTitle.trim() || selectedTemplate.label;
      const components = selectedTemplate.components.map(c => ({ ...c, id: `${c.type}-${Date.now()}-${Math.random().toString(36).slice(2,6)}` }));
      const exam = await createExam({ title, components: components as any, tags: selectedTemplate.tags });
      localStorage.setItem('onboarding_done', '1');
      navigate(`/exam/${exam.id}`);
      onClose();
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden">
        {/* Header */}
        <div className="bg-gradient-to-r from-violet-600 to-indigo-600 px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Sparkles className="w-6 h-6 text-white" />
            <div>
              <h2 className="text-lg font-bold text-white">Bienvenue sur Exam Builder</h2>
              <p className="text-violet-200 text-sm">Créez votre premier examen en 2 étapes</p>
            </div>
          </div>
          <button onClick={onClose} className="text-white/70 hover:text-white transition p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Progress */}
        <div className="flex">
          {['Choisir un modèle', 'Nommer l\'examen'].map((label, i) => (
            <div key={i} className={`flex-1 h-1 ${i <= step ? 'bg-violet-500' : 'bg-gray-200 dark:bg-slate-700'} transition-all`} />
          ))}
        </div>

        <div className="p-6">
          {/* Step 0 — Template selection */}
          {step === 0 && (
            <div>
              <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">Choisissez un point de départ</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Un modèle pré-rempli que vous personnalisez, ou une page blanche.</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {TEMPLATES.map(t => (
                  <button key={t.id} onClick={() => setSelectedTemplate(t)}
                    className={`text-left p-4 rounded-xl border-2 transition ${selectedTemplate?.id === t.id ? 'border-violet-500 bg-violet-50 dark:bg-violet-900/20' : 'border-gray-200 dark:border-slate-700 hover:border-violet-300 dark:hover:border-violet-700'}`}>
                    <div className="flex items-center gap-3 mb-1">
                      <span className="text-2xl">{t.icon}</span>
                      <span className="font-semibold text-sm text-gray-900 dark:text-white">{t.label}</span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-400 ml-9">{t.description}</p>
                    {selectedTemplate?.id === t.id && (
                      <div className="mt-2 ml-9 flex flex-wrap gap-1">
                        {t.tags.map(tag => <span key={tag} className="text-xs bg-violet-100 dark:bg-violet-900/40 text-violet-700 dark:text-violet-300 px-2 py-0.5 rounded-full">{tag}</span>)}
                      </div>
                    )}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Step 1 — Name */}
          {step === 1 && selectedTemplate && (
            <div>
              <h3 className="text-base font-semibold text-gray-900 dark:text-white mb-1">Nommez votre examen</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">Vous pourrez le modifier à tout moment dans l'éditeur.</p>
              <input
                autoFocus
                value={examTitle}
                onChange={e => setExamTitle(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleCreate()}
                placeholder={selectedTemplate.label}
                className="w-full rounded-xl border-2 border-gray-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white px-4 py-3 text-base focus:outline-none focus:border-violet-500 mb-4"
              />
              <div className="bg-gray-50 dark:bg-slate-800 rounded-xl p-4">
                <p className="text-xs font-semibold text-gray-600 dark:text-gray-400 mb-2">Ce modèle contient :</p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedTemplate.components.map((c, i) => (
                    <span key={i} className="text-xs bg-white dark:bg-slate-700 border border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-full">
                      {c.type}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="flex justify-between items-center mt-6">
            <button onClick={step === 0 ? onClose : () => setStep(0)}
              className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200 transition">
              {step === 0 ? 'Ignorer' : <><ChevronLeft className="w-4 h-4" /> Retour</>}
            </button>

            {step === 0 ? (
              <button onClick={() => selectedTemplate && setStep(1)} disabled={!selectedTemplate}
                className="btn btn-primary flex items-center gap-2 disabled:opacity-40">
                Suivant <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button onClick={handleCreate} disabled={creating}
                className="btn btn-primary flex items-center gap-2 disabled:opacity-40">
                {creating ? 'Création...' : <><Zap className="w-4 h-4" /> Créer l'examen</>}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
