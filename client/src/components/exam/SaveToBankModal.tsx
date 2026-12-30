import { useState } from 'react';
import { BookOpen, X, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import api from '../../lib/api';
import { toast } from 'react-toastify';
import type { ExamComponent } from '../../types';

interface Props {
  component: ExamComponent;
  onClose: () => void;
}

export default function SaveToBankModal({ component, onClose }: Props) {
  const { t } = useTranslation();
  const [subject, setSubject] = useState('');
  const [difficulty, setDifficulty] = useState<'easy' | 'medium' | 'hard'>('medium');
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const addTag = () => {
    const tag = tagInput.trim();
    if (tag && !tags.includes(tag)) setTags(prev => [...prev, tag]);
    setTagInput('');
  };

  const removeTag = (tag: string) => setTags(prev => prev.filter(x => x !== tag));

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.post('/api/question-bank', {
        component,
        tags: [...tags, subject].filter(Boolean),
        difficulty,
        subject,
      });
      toast.success(t('saveToBank.saved'));
      onClose();
    } catch {
      toast.error(t('saveToBank.error'));
    } finally {
      setSaving(false);
    }
  };

  const difficultyOptions: ['easy' | 'medium' | 'hard', string, string][] = [
    ['easy', '🟢', t('saveToBank.easy')],
    ['medium', '🟡', t('saveToBank.medium')],
    ['hard', '🔴', t('saveToBank.hard')],
  ];

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100 dark:border-slate-700">
          <h3 className="font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-600" />
            {t('saveToBank.title')}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="bg-indigo-50 dark:bg-indigo-900/20 rounded-lg px-3 py-2">
            <p className="text-xs text-indigo-600 dark:text-indigo-400 font-semibold">
              {t(`bank.types.${(component as any).type}`) || (component as any).type}
            </p>
            {(component as any).question && (
              <p className="text-xs text-gray-600 dark:text-gray-400 mt-0.5 line-clamp-2">
                {(component as any).question}
              </p>
            )}
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">
              {t('saveToBank.subject')}
            </label>
            <input value={subject} onChange={e => setSubject(e.target.value)}
              placeholder="Ex: Mathématiques, Anglais..."
              className="input w-full" />
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              {t('saveToBank.difficulty')}
            </label>
            <div className="grid grid-cols-3 gap-2">
              {difficultyOptions.map(([val, icon, label]) => (
                <button key={val} onClick={() => setDifficulty(val)}
                  className={`py-2 rounded-lg text-sm font-medium border-2 transition ${difficulty === val ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300' : 'border-gray-200 dark:border-slate-600 text-gray-600 dark:text-gray-400 hover:border-indigo-300'}`}>
                  {icon} {label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              {t('saveToBank.tags')}
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2 min-h-[28px]">
              {tags.map(tag => (
                <span key={tag} className="flex items-center gap-1 px-2 py-0.5 bg-indigo-100 dark:bg-indigo-900/30 text-indigo-700 dark:text-indigo-300 rounded-full text-xs">
                  {tag}
                  <button onClick={() => removeTag(tag)} className="hover:text-red-500">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input value={tagInput} onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addTag()}
                placeholder={t('dashboard.addTag')}
                className="input flex-1 text-sm" />
              <button onClick={addTag} className="btn btn-secondary text-sm px-3">
                {t('common.add')}
              </button>
            </div>
          </div>
        </div>

        <div className="flex gap-3 px-5 py-4 border-t border-gray-100 dark:border-slate-700">
          <button onClick={onClose} className="btn btn-secondary flex-1">{t('saveToBank.cancel')}</button>
          <button onClick={handleSave} disabled={saving}
            className="btn btn-primary flex-1 flex items-center justify-center gap-2 disabled:opacity-40">
            <Save className="w-4 h-4" />
            {saving ? t('common.loading') : t('saveToBank.save')}
          </button>
        </div>
      </div>
    </div>
  );
}
