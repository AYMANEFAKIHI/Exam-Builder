import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useExamStore } from '../store/examStore';
import { Plus, FileText, Calendar, Trash2, Copy, Search, Tag, FolderOpen, X } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'react-toastify';
import OnboardingWizard from '../components/OnboardingWizard';

export default function DashboardPage() {
  const { exams, loading, fetchExams, deleteExam, duplicateExam } = useExamStore();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const [search, setSearch] = useState('');
  const [activeFolder, setActiveFolder] = useState<string>('all');
  const [showTagModal, setShowTagModal] = useState<string | null>(null);
  const [showWizard, setShowWizard] = useState(false);

  useEffect(() => {
    fetchExams();
  }, [fetchExams]);

  // Show wizard automatically for first-time users
  useEffect(() => {
    const done = localStorage.getItem('onboarding_done');
    if (!done && !loading) {
      // Small delay so dashboard loads first
      const t = setTimeout(() => setShowWizard(true), 600);
      return () => clearTimeout(t);
    }
  }, [loading]);

  // Collect all unique tags across exams (used as "folders")
  const allTags = Array.from(new Set(exams.flatMap(e => e.tags || [])));

  const filtered = exams.filter(exam => {
    const matchSearch = exam.title.toLowerCase().includes(search.toLowerCase()) ||
      (exam.tags || []).some(t => t.toLowerCase().includes(search.toLowerCase()));
    const matchFolder = activeFolder === 'all' || (exam.tags || []).includes(activeFolder);
    return matchSearch && matchFolder;
  });

  const handleDelete = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    if (confirm(t('dashboard.confirmDelete'))) await deleteExam(id);
  };

  const handleDuplicate = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    const dup = await duplicateExam(id);
    navigate(`/exam/${dup.id}`);
  };

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-8">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{t('dashboard.title')}</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">{t('dashboard.subtitle')}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => setShowWizard(true)}
            className="btn btn-secondary flex items-center gap-2 whitespace-nowrap text-sm"
          >
            ✨ Depuis un modèle
          </button>
          <button
            onClick={() => navigate('/exam/new')}
            className="btn btn-primary flex items-center gap-2 whitespace-nowrap"
          >
            <Plus className="w-5 h-5" />
            {t('dashboard.createNew')}
          </button>
        </div>
      </div>

      {/* Search + Folder bar */}
      <div className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Rechercher un examen ou un tag..."
            className="w-full pl-10 pr-4 py-2 rounded-lg border border-gray-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Folder pills */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setActiveFolder('all')}
            className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium transition ${activeFolder === 'all' ? 'bg-primary-600 text-white' : 'bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-slate-600'}`}
          >
            <FolderOpen className="w-3.5 h-3.5" />
            Tous ({exams.length})
          </button>
          {allTags.map(tag => (
            <button
              key={tag}
              onClick={() => setActiveFolder(tag === activeFolder ? 'all' : tag)}
              className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-sm font-medium transition ${activeFolder === tag ? 'bg-primary-600 text-white' : 'bg-primary-50 dark:bg-primary-900/20 text-primary-700 dark:text-primary-300 hover:bg-primary-100'}`}
            >
              <Tag className="w-3 h-3" />
              {tag}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto" />
          <p className="text-gray-600 dark:text-gray-400 mt-4">{t('dashboard.loading')}</p>
        </div>
      ) : filtered.length === 0 && exams.length === 0 ? (
        /* Empty state */
        <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-2xl shadow border border-dashed border-gray-300 dark:border-slate-600">
          <div className="w-20 h-20 bg-primary-50 dark:bg-primary-900/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText className="w-10 h-10 text-primary-600" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">Aucun examen pour l'instant</h3>
          <p className="text-gray-500 dark:text-gray-400 mb-6 max-w-sm mx-auto">
            Créez votre premier examen en quelques minutes. Choisissez vos composants, ajoutez vos questions, exportez en PDF.
          </p>
          <button onClick={() => navigate('/exam/new')} className="btn btn-primary">
            ✨ Créer mon premier examen
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-gray-500 dark:text-gray-400">
          Aucun résultat pour « {search} »
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filtered.map((exam) => (
            <div
              key={exam.id}
              onClick={() => navigate(`/exam/${exam.id}`)}
              className="group bg-white dark:bg-slate-800 rounded-xl shadow hover:shadow-lg transition-all cursor-pointer border border-gray-100 dark:border-slate-700 hover:border-primary-300 dark:hover:border-primary-700 overflow-hidden"
            >
              {/* Color accent top bar based on first tag */}
              <div className={`h-1 w-full ${exam.tags?.[0] ? 'bg-primary-500' : 'bg-gray-200 dark:bg-slate-600'}`} />

              <div className="p-5">
                <div className="flex justify-between items-start gap-2 mb-3">
                  <h3 className="text-base font-semibold text-gray-900 dark:text-white leading-snug flex-1 line-clamp-2">
                    {exam.title}
                  </h3>
                  {/* Action buttons — visible on hover */}
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                    <button
                      onClick={(e) => handleDuplicate(e, exam.id)}
                      title="Dupliquer"
                      className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-900/20 rounded transition"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); setShowTagModal(exam.id); }}
                      title="Gérer les tags"
                      className="p-1.5 text-gray-400 hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded transition"
                    >
                      <Tag className="w-4 h-4" />
                    </button>
                    <button
                      onClick={(e) => handleDelete(e, exam.id)}
                      title="Supprimer"
                      className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs text-gray-500 dark:text-gray-400 mb-3">
                  <span className="flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5" />
                    {exam.components.length} composants
                  </span>
                  <span className="font-semibold text-primary-600 dark:text-primary-400">
                    {exam.totalPoints} pts
                  </span>
                </div>

                {exam.tags && exam.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mb-3">
                    {exam.tags.map((tag, idx) => (
                      <span key={idx} className="px-2 py-0.5 bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 text-xs rounded-full">
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500 pt-3 border-t border-gray-100 dark:border-slate-700">
                  <Calendar className="w-3.5 h-3.5" />
                  {t('dashboard.updated')} {format(new Date(exam.updatedAt), 'dd MMM yyyy')}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Tag Manager Modal */}
      {showTagModal && (
        <TagModal
          exam={exams.find(e => e.id === showTagModal)!}
          onClose={() => setShowTagModal(null)}
        />
      )}

      {/* Onboarding Wizard */}
      {showWizard && <OnboardingWizard onClose={() => { setShowWizard(false); localStorage.setItem('onboarding_done', '1'); }} />}
    </div>
  );
}

// ── Tag Manager Modal ─────────────────────────────────────────────────────────
function TagModal({ exam, onClose }: { exam: any; onClose: () => void }) {
  const { updateExam } = useExamStore();
  const [tags, setTags] = useState<string[]>(exam.tags || []);
  const [input, setInput] = useState('');

  const addTag = () => {
    const t = input.trim();
    if (t && !tags.includes(t)) setTags([...tags, t]);
    setInput('');
  };

  const removeTag = (tag: string) => setTags(tags.filter(t => t !== tag));

  const save = async () => {
    await updateExam(exam.id, { tags });
    toast.success('Tags mis à jour !');
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold dark:text-white">📁 Gérer les tags</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-5 h-5" />
          </button>
        </div>
        <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
          Les tags servent de dossiers pour organiser vos examens.
        </p>

        {/* Current tags */}
        <div className="flex flex-wrap gap-2 mb-4 min-h-[36px]">
          {tags.map(tag => (
            <span key={tag} className="flex items-center gap-1 px-3 py-1 bg-primary-100 dark:bg-primary-900/30 text-primary-700 dark:text-primary-300 rounded-full text-sm">
              {tag}
              <button onClick={() => removeTag(tag)} className="hover:text-red-500 ml-1">
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
          {tags.length === 0 && <span className="text-sm text-gray-400">Aucun tag</span>}
        </div>

        {/* Add tag */}
        <div className="flex gap-2 mb-4">
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && addTag()}
            placeholder="Ex: Mathématiques, Terminale..."
            className="flex-1 rounded-lg border border-gray-300 dark:border-slate-600 dark:bg-slate-700 dark:text-white text-sm px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
          />
          <button onClick={addTag} className="btn btn-primary text-sm px-4">
            Ajouter
          </button>
        </div>

        <div className="flex gap-2 justify-end">
          <button onClick={onClose} className="btn btn-secondary text-sm">Annuler</button>
          <button onClick={save} className="btn btn-primary text-sm">Enregistrer</button>
        </div>
      </div>
    </div>
  );
}
