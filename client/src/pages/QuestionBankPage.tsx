import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Search, Plus, Trash2, BookOpen, X, Copy } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../lib/api';
import type { ExamComponent } from '../types';

interface BankItem {
  id: string;
  component: ExamComponent;
  tags: string[];
  difficulty: 'easy' | 'medium' | 'hard' | '';
  subject: string;
  usageCount: number;
  createdAt: string;
}

function DiffBadge({ diff }: { diff: string }) {
  const { t } = useTranslation();
  const map: Record<string, string> = {
    easy:   'bg-green-100  text-green-700  dark:bg-green-900/30  dark:text-green-300',
    medium: 'bg-amber-100  text-amber-700  dark:bg-amber-900/30  dark:text-amber-300',
    hard:   'bg-red-100    text-red-700    dark:bg-red-900/30    dark:text-red-300',
  };
  if (!diff) return null;
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${map[diff] || ''}`}>
      {t(`bank.difficulty.${diff}`)}
    </span>
  );
}

function typeLabel(type: string, t: (k: string) => string): string {
  const icons: Record<string, string> = {
    qcm: '☑️', trueFalse: '✔/✘', fillInBlanks: '📝', text: '📄', table: '📊',
    writingArea: '✏️', shortAnswer: '💬', wordBank: '📦', numberedList: '📋',
    readingPassage: '📖', mathFormula: '∑', graphAxes: '📈', geometry: '📐',
    ordering: '↕️', matching: '🔗', audio: '🎧', dictation: '🎤', rubric: '📊',
    selfAssessment: '🪞', qrCode: '🔲', scratchpad: '🖊️', conditionalSection: '⚡',
    timeline: '📜', image: '🖼️', header: '📋', exerciseHeader: '📌', pageBreak: '✂️',
  };
  const icon = icons[type] || '📄';
  const label = t(`bank.types.${type}`);
  return label && !label.startsWith('bank.') ? `${icon} ${label}` : `${icon} ${type}`;
}

function ComponentPreview({ component }: { component: ExamComponent }) {
  const { t } = useTranslation();
  const c = component as any;
  switch (c.type) {
    case 'qcm':
      return (
        <div>
          <p className="font-semibold text-sm text-gray-800 dark:text-gray-200 mb-1.5 line-clamp-2">{c.question}</p>
          <div className="space-y-1">
            {(c.options || []).slice(0, 3).map((opt: any, i: number) => (
              <p key={i} className={`text-xs flex items-center gap-1 ${opt.isCorrect ? 'text-green-700 dark:text-green-400 font-semibold' : 'text-gray-500 dark:text-gray-400'}`}>
                <span className={`w-4 h-4 border rounded flex-shrink-0 flex items-center justify-center text-[9px] ${opt.isCorrect ? 'border-green-500 bg-green-50 dark:bg-green-900/30' : 'border-gray-300'}`}>
                  {opt.isCorrect ? '✓' : String.fromCharCode(65 + i)}
                </span>
                <span className="line-clamp-1">{opt.text}</span>
              </p>
            ))}
            {(c.options || []).length > 3 && <p className="text-xs text-gray-400">+{c.options.length - 3} options</p>}
          </div>
          {c.points > 0 && <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1 font-medium">{c.points} {t('common.pts')}</p>}
        </div>
      );
    case 'trueFalse':
      return (
        <div>
          <p className="font-semibold text-sm text-gray-800 dark:text-gray-200 mb-1.5">{t('bank.types.trueFalse')}</p>
          {(c.statements || []).slice(0, 2).map((s: any, i: number) => (
            <p key={i} className="text-xs text-gray-600 dark:text-gray-400 flex items-start gap-1 mb-0.5">
              <span className="text-gray-400">{i + 1}.</span>
              <span className="line-clamp-1">{s.text}</span>
            </p>
          ))}
          {(c.statements || []).length > 2 && <p className="text-xs text-gray-400">+{c.statements.length - 2}</p>}
          {c.points > 0 && <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1 font-medium">{c.points} {t('common.pts')}</p>}
        </div>
      );
    case 'fillInBlanks':
      return (
        <div>
          <p className="text-sm text-gray-700 dark:text-gray-300 line-clamp-3 leading-relaxed">
            {(c.content || '').replace(/\[([^\]]+)\]/g, '___')}
          </p>
          {c.points > 0 && <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1 font-medium">{c.points} {t('common.pts')}</p>}
        </div>
      );
    case 'shortAnswer':
      return (
        <div>
          <p className="font-semibold text-sm text-gray-800 dark:text-gray-200 mb-1 line-clamp-2">{c.question}</p>
          <div className="space-y-1">
            {Array.from({ length: Math.min(c.lineCount || 2, 2) }).map((_, i) => (
              <div key={i} className="border-b border-gray-300 dark:border-slate-600 h-5" />
            ))}
          </div>
          {c.points > 0 && <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1 font-medium">{c.points} {t('common.pts')}</p>}
        </div>
      );
    case 'wordBank':
      return (
        <div>
          {c.instruction && <p className="text-xs italic text-gray-500 dark:text-gray-400 mb-1.5">{c.instruction}</p>}
          <div className="flex flex-wrap gap-1.5">
            {(c.words || []).slice(0, 6).map((w: string, i: number) => (
              <span key={i} className="border border-green-400 rounded-full px-2 py-0.5 text-xs text-green-700 dark:text-green-300 bg-green-50 dark:bg-green-900/20">{w}</span>
            ))}
            {(c.words || []).length > 6 && <span className="text-xs text-gray-400">+{c.words.length - 6}</span>}
          </div>
        </div>
      );
    case 'mathFormula':
      return (
        <div>
          <p className="font-mono text-sm bg-gray-100 dark:bg-slate-700 rounded px-2 py-1 line-clamp-1 text-gray-800 dark:text-gray-200">{c.formula}</p>
          {c.caption && <p className="text-xs text-gray-500 mt-1 italic">{c.caption}</p>}
          {c.points > 0 && <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1 font-medium">{c.points} {t('common.pts')}</p>}
        </div>
      );
    case 'ordering':
      return (
        <div>
          {c.question && <p className="font-semibold text-sm text-gray-800 dark:text-gray-200 mb-1 line-clamp-1">{c.question}</p>}
          {(c.items || []).slice(0, 3).map((item: any, i: number) => (
            <p key={i} className="text-xs text-gray-600 dark:text-gray-400 flex items-center gap-1 mb-0.5">
              <span className="w-4 h-4 bg-orange-100 dark:bg-orange-900/30 text-orange-700 rounded-full flex items-center justify-center text-[9px] font-bold">{i + 1}</span>
              <span className="line-clamp-1">{item.text}</span>
            </p>
          ))}
          {c.points > 0 && <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1 font-medium">{c.points} {t('common.pts')}</p>}
        </div>
      );
    case 'matching':
      return (
        <div>
          <div className="grid grid-cols-2 gap-2">
            <div>{(c.leftColumn || []).slice(0, 2).map((item: any, i: number) => (
              <p key={i} className="text-xs text-gray-600 dark:text-gray-400 line-clamp-1">{i + 1}. {item.text}</p>
            ))}</div>
            <div>{(c.rightColumn || []).slice(0, 2).map((item: any, i: number) => (
              <p key={i} className="text-xs text-gray-600 dark:text-gray-400 line-clamp-1">{String.fromCharCode(65 + i)}. {item.text}</p>
            ))}</div>
          </div>
          {c.points > 0 && <p className="text-xs text-indigo-600 dark:text-indigo-400 mt-1 font-medium">{c.points} {t('common.pts')}</p>}
        </div>
      );
    case 'rubric':
      return (
        <div>
          {c.title && <p className="font-semibold text-sm text-gray-800 dark:text-gray-200 mb-1">{c.title}</p>}
          <p className="text-xs text-gray-500 dark:text-gray-400">{(c.criteria || []).length} critères · {(c.levels || []).join(', ')}</p>
        </div>
      );
    case 'readingPassage':
      return (
        <div>
          {c.title && <p className="font-semibold text-sm text-gray-800 dark:text-gray-200 mb-1">{c.title}</p>}
          <p className="text-xs text-gray-600 dark:text-gray-400 line-clamp-3 font-serif leading-relaxed">{c.content}</p>
          {c.source && <p className="text-xs text-gray-400 italic mt-1">{c.source}</p>}
        </div>
      );
    case 'audio':
      return (
        <div className="flex items-center gap-2">
          <span className="text-2xl">🎧</span>
          <div>
            <p className="font-semibold text-sm text-gray-800 dark:text-gray-200">{c.audioLabel || t('bank.types.audio')}</p>
            <p className="text-xs text-gray-500 line-clamp-1">{c.instruction}</p>
          </div>
        </div>
      );
    case 'text':
      return <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-3">{c.content}</p>;
    case 'table':
      return <p className="text-sm text-gray-600 dark:text-gray-400">{t('bank.types.table')} {c.rows}×{c.columns}</p>;
    case 'writingArea':
      return <p className="text-sm text-gray-600 dark:text-gray-400">{t('bank.types.writingArea')} — {c.lineCount} lignes</p>;
    case 'geometry':
      return <p className="text-sm text-gray-600 dark:text-gray-400">{t('bank.types.geometry')} — {c.gridType}</p>;
    case 'graphAxes':
      return <p className="text-sm text-gray-600 dark:text-gray-400">{t('bank.types.graphAxes')} {c.xLabel || 'x'}/{c.yLabel || 'y'} [{c.xMin},{c.xMax}]</p>;
    case 'dictation':
      return <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2">🎤 {c.instruction}</p>;
    default:
      return <p className="text-sm text-gray-500 capitalize">{c.type}</p>;
  }
}

export default function QuestionBankPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [questions, setQuestions] = useState<BankItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterDiff, setFilterDiff] = useState('');
  const [filterSubject, setFilterSubject] = useState('');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());

  useEffect(() => { fetchQuestions(); }, []);

  const fetchQuestions = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/question-bank');
      const items = (data.data || []).map((q: any) => ({
        id: q.id,
        component: typeof q.component === 'string' ? JSON.parse(q.component) : q.component,
        tags: typeof q.tags === 'string' ? JSON.parse(q.tags) : q.tags || [],
        difficulty: q.difficulty || '',
        subject: q.subject || '',
        usageCount: q.usage_count || 0,
        createdAt: q.created_at,
      }));
      setQuestions(items);
    } catch {
      toast.error(t('bank.errorLoad'));
    } finally {
      setLoading(false);
    }
  };

  const deleteQuestion = async (id: string) => {
    if (!confirm(t('bank.confirmDelete'))) return;
    try {
      await api.delete(`/api/question-bank/${id}`);
      setQuestions(prev => prev.filter(q => q.id !== id));
      toast.success(t('bank.deleted'));
    } catch {
      toast.error(t('bank.errorDelete'));
    }
  };

  const deleteSelected = async () => {
    if (!confirm(t('bank.confirmDeleteMultiple', { count: selectedIds.size }))) return;
    try {
      await Promise.all([...selectedIds].map(id => api.delete(`/api/question-bank/${id}`)));
      setQuestions(prev => prev.filter(q => !selectedIds.has(q.id)));
      setSelectedIds(new Set());
      toast.success(t('bank.deletedMultiple', { count: selectedIds.size }));
    } catch {
      toast.error(t('bank.errorDelete'));
    }
  };

  const addToNewExam = async (items: BankItem[]) => {
    try {
      const components = items.map((item, i) => ({
        ...item.component,
        id: `bank-${Date.now()}-${i}`,
        order: i,
      }));
      const { data } = await api.post('/api/exams', {
        title: `${t('bank.title')} — ${new Date().toLocaleDateString()}`,
        components,
        tags: [],
      });
      navigate(`/exam/${data.data.id}`);
      toast.success(t('bank.examCreated'));
    } catch {
      toast.error(t('bank.errorCreate'));
    }
  };

  const copyToClipboard = (item: BankItem) => {
    navigator.clipboard.writeText(JSON.stringify(item.component, null, 2));
    toast.success(t('bank.copied'));
  };

  const allSubjects = Array.from(new Set(questions.map(q => q.subject).filter(Boolean)));
  const allTypes = Array.from(new Set(questions.map(q => q.component.type).filter(Boolean)));

  const filtered = questions.filter(q => {
    const comp = q.component as any;
    const text = (comp.question || comp.content || comp.title || comp.formula || '').toLowerCase();
    const matchSearch = !search || text.includes(search.toLowerCase()) ||
      q.subject.toLowerCase().includes(search.toLowerCase()) ||
      q.tags.some(tag => tag.toLowerCase().includes(search.toLowerCase()));
    const matchType = !filterType || q.component.type === filterType;
    const matchDiff = !filterDiff || q.difficulty === filterDiff;
    const matchSubj = !filterSubject || q.subject === filterSubject;
    return matchSearch && matchType && matchDiff && matchSubj;
  });

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const s = new Set(prev);
      s.has(id) ? s.delete(id) : s.add(id);
      return s;
    });
  };

  const toggleSelectAll = () => {
    if (selectedIds.size === filtered.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(filtered.map(q => q.id)));
  };

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-6 h-6 text-indigo-600" />
            {t('bank.title')}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {questions.length} {t('bank.subtitle')}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          {selectedIds.size > 0 && (
            <>
              <button onClick={() => addToNewExam(filtered.filter(q => selectedIds.has(q.id)))}
                className="btn btn-primary flex items-center gap-2 text-sm">
                <Plus className="w-4 h-4" /> {t('bank.createExam')} ({selectedIds.size})
              </button>
              <button onClick={deleteSelected}
                className="btn flex items-center gap-2 text-sm bg-red-600 hover:bg-red-700 text-white">
                <Trash2 className="w-4 h-4" /> {t('bank.delete')} ({selectedIds.size})
              </button>
            </>
          )}
        </div>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder={t('bank.search')}
            className="w-full pl-10 pr-8 py-2 rounded-lg border border-gray-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          {search && <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"><X className="w-4 h-4" /></button>}
        </div>
        <select value={filterType} onChange={e => setFilterType(e.target.value)}
          className="border border-gray-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500">
          <option value="">{t('bank.allTypes')}</option>
          {allTypes.map(tp => <option key={tp} value={tp}>{typeLabel(tp, t)}</option>)}
        </select>
        <select value={filterDiff} onChange={e => setFilterDiff(e.target.value)}
          className="border border-gray-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500">
          <option value="">{t('bank.allDifficulties')}</option>
          <option value="easy">{t('bank.difficulty.easy')}</option>
          <option value="medium">{t('bank.difficulty.medium')}</option>
          <option value="hard">{t('bank.difficulty.hard')}</option>
        </select>
        <select value={filterSubject} onChange={e => setFilterSubject(e.target.value)}
          className="border border-gray-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-indigo-500">
          <option value="">{t('bank.allSubjects')}</option>
          {allSubjects.map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        {(filterType || filterDiff || filterSubject) && (
          <button onClick={() => { setFilterType(''); setFilterDiff(''); setFilterSubject(''); }}
            className="btn btn-secondary text-sm flex items-center gap-1">
            <X className="w-3.5 h-3.5" /> {t('bank.reset')}
          </button>
        )}
      </div>

      {/* Select all bar */}
      {filtered.length > 0 && (
        <div className="flex items-center gap-3 mb-3 px-1">
          <input type="checkbox" checked={selectedIds.size === filtered.length && filtered.length > 0}
            onChange={toggleSelectAll} className="rounded" />
          <span className="text-sm text-gray-600 dark:text-gray-400">
            {selectedIds.size > 0
              ? `${selectedIds.size} ${t('bank.selected')}`
              : `${t('bank.selectAll')} (${filtered.length})`}
          </span>
        </div>
      )}

      {/* Content */}
      {loading ? (
        <div className="text-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mx-auto mb-4" />
          <p className="text-gray-500 dark:text-gray-400">{t('bank.loading')}</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-2xl shadow border border-dashed border-gray-300 dark:border-slate-600">
          <BookOpen className="w-16 h-16 text-gray-200 dark:text-slate-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            {questions.length === 0 ? t('bank.empty') : t('bank.noResults')}
          </h3>
          <p className="text-gray-500 dark:text-gray-400 text-sm max-w-sm mx-auto">
            {questions.length === 0 ? t('bank.emptyDesc') : t('bank.noResultsDesc')}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(item => (
            <div key={item.id}
              className={`group bg-white dark:bg-slate-800 rounded-xl shadow border transition-all ${selectedIds.has(item.id) ? 'border-indigo-400 ring-2 ring-indigo-200 dark:ring-indigo-900' : 'border-gray-100 dark:border-slate-700 hover:border-indigo-200 hover:shadow-md'}`}>
              {/* Card header */}
              <div className="flex items-center justify-between px-4 pt-3 pb-2 border-b border-gray-100 dark:border-slate-700">
                <div className="flex items-center gap-2">
                  <input type="checkbox" checked={selectedIds.has(item.id)}
                    onChange={() => toggleSelect(item.id)} className="rounded" />
                  <span className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 px-2 py-0.5 rounded-full">
                    {typeLabel(item.component.type, t)}
                  </span>
                  <DiffBadge diff={item.difficulty} />
                </div>
                <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button onClick={() => copyToClipboard(item)} title={t('bank.copyJson')}
                    className="p-1.5 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded transition">
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => addToNewExam([item])} title={t('bank.createExamFromThis')}
                    className="p-1.5 text-gray-400 hover:text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded transition">
                    <Plus className="w-3.5 h-3.5" />
                  </button>
                  <button onClick={() => deleteQuestion(item.id)} title={t('bank.deleteQuestion')}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              {/* Preview */}
              <div className="px-4 py-3">
                <ComponentPreview component={item.component} />
              </div>
              {/* Footer */}
              <div className="px-4 pb-3">
                {item.subject && (
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1.5">📚 {item.subject}</p>
                )}
                {item.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1 mb-2">
                    {item.tags.map((tag, i) => (
                      <span key={i} className="text-xs bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-full">{tag}</span>
                    ))}
                  </div>
                )}
                <div className="flex items-center justify-between text-xs text-gray-400 dark:text-gray-500 pt-2 border-t border-gray-100 dark:border-slate-700">
                  <span>{t('bank.usedTimes', { count: item.usageCount })}</span>
                  <span>{new Date(item.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
