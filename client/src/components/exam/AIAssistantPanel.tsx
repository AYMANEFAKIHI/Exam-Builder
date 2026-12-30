import { useState, useRef, useEffect } from 'react';
import { X, Send, Sparkles, Plus, Loader2, Bot, User, ShieldCheck } from 'lucide-react';
import {
  chatWithAssistant,
  generateQCMQuestions,
  generateTrueFalseStatements,
  generateFillInBlanks,
  type ChatMessage,
} from '../../services/aiService';
import AIValidatorPanel from './AIValidatorPanel';
import ShareVersionPanel from './ShareVersionPanel';
import type { ExamComponent } from '../../types';

interface Props {
  examTitle: string;
  examId?: string;
  components: ExamComponent[];
  onAddComponents: (components: ExamComponent[]) => void;
  onClose: () => void;
  onRestoreVersion?: () => void;
}

type Tab = 'chat' | 'generate' | 'tools' | 'share';
type GenType = 'qcm' | 'trueFalse' | 'fillInBlanks';

export default function AIAssistantPanel({ examTitle, examId, components, onAddComponents, onClose, onRestoreVersion }: Props) {
  const [tab, setTab] = useState<Tab>('chat');

  // Chat state
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content: `Bonjour ! Je suis votre assistant IA pour la création d'examens. Je peux vous aider à :\n• Générer des questions QCM, Vrai/Faux, ou à trous\n• Suggérer la structure de votre examen\n• Rédiger des énoncés professionnels\n\nDites-moi quel examen vous créez !`,
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);

  // Generate state
  const [genType, setGenType] = useState<GenType>('qcm');
  const [subject, setSubject] = useState('');
  const [topic, setTopic] = useState('');
  const [count, setCount] = useState(3);
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [language, setLanguage] = useState<'fr' | 'en' | 'ar'>('fr');
  const [genLoading, setGenLoading] = useState(false);
  const [genResult, setGenResult] = useState<string>('');

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // ── Chat ──────────────────────────────────────────────────────────────────

  const sendMessage = async () => {
    if (!chatInput.trim() || chatLoading) return;
    const userMsg: ChatMessage = { role: 'user', content: chatInput.trim() };
    const newMessages = [...messages, userMsg];
    setMessages(newMessages);
    setChatInput('');
    setChatLoading(true);

    try {
      const { text, components: generated } = await chatWithAssistant(newMessages, examTitle, components);
      setMessages(prev => [...prev, { role: 'assistant', content: text }]);

      if (generated && generated.length > 0) {
        onAddComponents(generated);
        setMessages(prev => [
          ...prev,
          {
            role: 'assistant',
            content: `✅ J'ai ajouté ${generated.length} composant(s) à votre examen ! Vous pouvez les voir et les modifier dans l'éditeur.`,
          },
        ]);
      }
    } catch (err: any) {
      setMessages(prev => [
        ...prev,
        { role: 'assistant', content: `❌ Erreur: ${err.message}` },
      ]);
    } finally {
      setChatLoading(false);
    }
  };

  // ── Generate ──────────────────────────────────────────────────────────────

  const handleGenerate = async () => {
    if (!subject.trim() || !topic.trim()) {
      setGenResult('⚠️ Veuillez renseigner la matière et le thème.');
      return;
    }
    setGenLoading(true);
    setGenResult('');

    try {
      let generated: ExamComponent[] = [];

      if (genType === 'qcm') {
        const qcms = await generateQCMQuestions(subject, topic, count, difficulty, language);
        generated = qcms.map((q, i) => ({
          id: `ai-qcm-${Date.now()}-${i}`,
          type: 'qcm' as const,
          order: components.length + i,
          question: q.question,
          options: q.options,
          multipleAnswers: false,
          points: q.points,
          latex: false,
          columns: 1 as const,
        }));
      } else if (genType === 'trueFalse') {
        const tf = await generateTrueFalseStatements(subject, topic, count, language);
        generated = [{
          id: `ai-tf-${Date.now()}`,
          type: 'trueFalse' as const,
          order: components.length,
          statements: tf.statements.map((s, i) => ({ id: `stmt-${i + 1}`, text: s.text, latex: false })),
          displayStyle: 'circles' as const,
          points: tf.points,
        }];
      } else if (genType === 'fillInBlanks') {
        const fib = await generateFillInBlanks(subject, topic, language);
        generated = [{
          id: `ai-fib-${Date.now()}`,
          type: 'fillInBlanks' as const,
          order: components.length,
          content: fib.content,
          points: fib.points,
          latex: false,
        }];
      }

      onAddComponents(generated);
      setGenResult(`✅ ${generated.length} composant(s) ajouté(s) à votre examen avec succès !`);
    } catch (err: any) {
      setGenResult(`❌ Erreur: ${err.message}`);
    } finally {
      setGenLoading(false);
    }
  };

  return (
    <div className="fixed right-0 top-0 h-full w-96 bg-white dark:bg-slate-900 shadow-2xl border-l border-gray-200 dark:border-slate-700 flex flex-col z-50">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-violet-600 to-indigo-600 text-white">
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5" />
          <span className="font-semibold text-sm">Assistant IA</span>
        </div>
        <button onClick={onClose} className="hover:bg-white/20 rounded p-1 transition">
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-slate-700">
        {([['chat', '💬'], ['generate', '⚡'], ['tools', '🛡️'], ['share', '🔗']] as [Tab, string][]).map(([key, label]) => (
          <button
            key={key}
            onClick={() => setTab(key)}
            className={`flex-1 py-2 text-xs font-semibold transition ${tab === key ? 'text-violet-600 border-b-2 border-violet-600' : 'text-gray-500 dark:text-gray-400 hover:text-gray-700'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* ── Chat Tab ── */}
      {tab === 'chat' && (
        <>
          <div className="flex-1 overflow-y-auto p-4 space-y-3">
            {messages.map((msg, i) => (
              <div key={i} className={`flex gap-2 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 ${msg.role === 'assistant' ? 'bg-violet-100 dark:bg-violet-900' : 'bg-indigo-100 dark:bg-indigo-900'}`}>
                  {msg.role === 'assistant'
                    ? <Bot className="w-4 h-4 text-violet-600 dark:text-violet-300" />
                    : <User className="w-4 h-4 text-indigo-600 dark:text-indigo-300" />
                  }
                </div>
                <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm whitespace-pre-wrap ${msg.role === 'assistant' ? 'bg-gray-100 dark:bg-slate-800 text-gray-800 dark:text-gray-200' : 'bg-violet-600 text-white'}`}>
                  {msg.content}
                </div>
              </div>
            ))}
            {chatLoading && (
              <div className="flex gap-2">
                <div className="w-7 h-7 rounded-full bg-violet-100 dark:bg-violet-900 flex items-center justify-center">
                  <Bot className="w-4 h-4 text-violet-600" />
                </div>
                <div className="bg-gray-100 dark:bg-slate-800 rounded-2xl px-3 py-2 flex items-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-violet-600" />
                  <span className="text-sm text-gray-500">Génération en cours...</span>
                </div>
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Chat input */}
          <div className="p-3 border-t border-gray-200 dark:border-slate-700">
            <div className="flex gap-2">
              <textarea
                value={chatInput}
                onChange={e => setChatInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                placeholder="Ex: Génère 3 QCM sur la photosynthèse..."
                rows={2}
                className="flex-1 resize-none rounded-lg border border-gray-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
              <button
                onClick={sendMessage}
                disabled={chatLoading || !chatInput.trim()}
                className="bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white rounded-lg px-3 py-2 transition"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-gray-400 mt-1">Entrée pour envoyer · Shift+Entrée pour nouvelle ligne</p>
          </div>
        </>
      )}

      {/* ── Generate Tab ── */}
      {tab === 'generate' && (
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          <p className="text-xs text-gray-500 dark:text-gray-400">Générez des composants directement dans votre examen.</p>

          {/* Type selector */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Type de composant</label>
            <div className="grid grid-cols-3 gap-1">
              {([['qcm', '☑️ QCM'], ['trueFalse', '✔/✘ V/F'], ['fillInBlanks', '📝 Trous']] as [GenType, string][]).map(([val, label]) => (
                <button
                  key={val}
                  onClick={() => setGenType(val)}
                  className={`py-1.5 rounded text-xs font-medium transition border ${genType === val ? 'bg-violet-600 text-white border-violet-600' : 'border-gray-300 dark:border-slate-600 text-gray-600 dark:text-gray-300 hover:border-violet-400'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Subject */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Matière *</label>
            <input
              value={subject}
              onChange={e => setSubject(e.target.value)}
              placeholder="Ex: Biologie, Mathématiques, Histoire..."
              className="w-full rounded-lg border border-gray-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          {/* Topic */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Thème / Chapitre *</label>
            <input
              value={topic}
              onChange={e => setTopic(e.target.value)}
              placeholder="Ex: La photosynthèse, Les fractions..."
              className="w-full rounded-lg border border-gray-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-violet-500"
            />
          </div>

          {/* Count (not for fillInBlanks) */}
          {genType !== 'fillInBlanks' && (
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">
                Nombre {genType === 'qcm' ? 'de questions' : "d'affirmations"}
              </label>
              <input
                type="number"
                min={1}
                max={10}
                value={count}
                onChange={e => setCount(Number(e.target.value))}
                className="w-full rounded-lg border border-gray-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
            </div>
          )}

          {/* Difficulty (QCM only) */}
          {genType === 'qcm' && (
            <div>
              <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Difficulté</label>
              <div className="grid grid-cols-3 gap-1">
                {([['easy', '🟢 Facile'], ['medium', '🟡 Moyen'], ['hard', '🔴 Difficile']] as ['easy' | 'medium' | 'hard', string][]).map(([val, label]) => (
                  <button
                    key={val}
                    onClick={() => setDifficulty(val)}
                    className={`py-1.5 rounded text-xs font-medium transition border ${difficulty === val ? 'bg-violet-600 text-white border-violet-600' : 'border-gray-300 dark:border-slate-600 text-gray-600 dark:text-gray-300 hover:border-violet-400'}`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Language */}
          <div>
            <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1">Langue de génération</label>
            <div className="grid grid-cols-3 gap-1">
              {([['fr', '🇫🇷 Français'], ['en', '🇬🇧 English'], ['ar', '🇲🇦 العربية']] as ['fr' | 'en' | 'ar', string][]).map(([val, label]) => (
                <button
                  key={val}
                  onClick={() => setLanguage(val)}
                  className={`py-1.5 rounded text-xs font-medium transition border ${language === val ? 'bg-violet-600 text-white border-violet-600' : 'border-gray-300 dark:border-slate-600 text-gray-600 dark:text-gray-300 hover:border-violet-400'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Generate button */}
          <button
            onClick={handleGenerate}
            disabled={genLoading}
            className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-700 hover:to-indigo-700 disabled:opacity-50 text-white font-semibold rounded-lg py-2.5 flex items-center justify-center gap-2 transition"
          >
            {genLoading
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Génération en cours...</>
              : <><Plus className="w-4 h-4" /> Générer et ajouter à l'examen</>
            }
          </button>

          {genResult && (
            <div className={`rounded-lg p-3 text-sm ${genResult.startsWith('✅') ? 'bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-300' : 'bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-300'}`}>
              {genResult}
            </div>
          )}
        </div>
      )}
      {/* ── Tools Tab ── */}
      {tab === 'tools' && (
        <div className="flex-1 overflow-y-auto p-4">
          <AIValidatorPanel
            examTitle={examTitle}
            components={components}
            onAddComponents={onAddComponents}
          />
        </div>
      )}

      {/* ── Share Tab ── */}
      {tab === 'share' && (
        <div className="flex-1 overflow-y-auto p-4">
          {examId ? (
            <ShareVersionPanel
              examId={examId}
              examTitle={examTitle}
              onRestoreVersion={onRestoreVersion || (() => {})}
            />
          ) : (
            <div className="text-center py-8 text-gray-400 text-sm">
              <p>💾 Sauvegardez d'abord votre examen</p>
              <p className="text-xs mt-1">Le partage est disponible après la première sauvegarde.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
