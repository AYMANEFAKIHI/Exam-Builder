import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Plus, Layout, Trash2, Globe, Lock, Search, X, Star, Check } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../lib/api';
import { useExamStore } from '../store/examStore';

interface Template {
  id: string;
  name: string;
  description?: string;
  headerComponent: any;
  isPublic: boolean;
  usageCount: number;
  createdAt: string;
  userId: string;
}

function TemplateCard({ template, currentUserId, onApply, onDelete, onTogglePublic }: {
  template: Template;
  currentUserId: string;
  onApply: (t: Template) => void;
  onDelete: (id: string) => void;
  onTogglePublic: (t: Template) => void;
}) {
  const { t } = useTranslation();
  const isOwner = template.userId === currentUserId;
  const h = template.headerComponent || {};

  return (
    <div className="group bg-white dark:bg-slate-800 rounded-xl shadow border border-gray-100 dark:border-slate-700 hover:border-indigo-300 dark:hover:border-indigo-700 hover:shadow-lg transition-all overflow-hidden">
      <div className="bg-gray-50 dark:bg-slate-900 border-b border-gray-100 dark:border-slate-700 p-4">
        <div className="bg-white dark:bg-slate-800 rounded-lg border border-gray-200 dark:border-slate-600 p-3 shadow-sm">
          <div className="text-center border-b border-gray-300 dark:border-slate-500 pb-2 mb-2">
            <p className="font-bold text-xs text-gray-800 dark:text-gray-200 truncate">{h.examTitle || template.name}</p>
            <div className="flex justify-center gap-3 mt-1 text-[10px] text-gray-500 dark:text-gray-400 flex-wrap">
              {h.academicYear && <span>📅 {h.academicYear}</span>}
              {h.semester && <span>📚 {h.semester}</span>}
              {h.duration && <span>⏱ {h.duration}</span>}
            </div>
          </div>
          <div className="flex gap-3 text-[10px] text-gray-400 dark:text-gray-500">
            {h.studentFields?.name && <span>{t('templates.studentName')}: ___________</span>}
            {h.studentFields?.firstName && <span>{t('templates.studentFirstName')}: ________</span>}
            {h.studentFields?.classGroup && <span>{t('templates.studentClass')}: _________</span>}
          </div>
          {h.noteBene && (
            <div className="mt-2 border border-red-300 bg-red-50 dark:bg-red-900/20 rounded px-2 py-1">
              <p className="text-[10px] text-red-600 dark:text-red-400 font-semibold line-clamp-1">⚠️ {h.noteBene}</p>
            </div>
          )}
        </div>
      </div>

      <div className="p-4">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-semibold text-sm text-gray-900 dark:text-white flex-1">{template.name}</h3>
          <div className="flex items-center gap-1 flex-shrink-0">
            {template.isPublic
              ? <span className="flex items-center gap-1 text-xs text-emerald-600 dark:text-emerald-400"><Globe className="w-3 h-3" /> {t('templates.public')}</span>
              : <span className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400"><Lock className="w-3 h-3" /> {t('templates.private')}</span>
            }
          </div>
        </div>

        {template.description && (
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-3 line-clamp-2">{template.description}</p>
        )}

        <div className="flex flex-wrap gap-1 mb-3">
          {h.academicYear && <span className="text-xs bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded-full">{h.academicYear}</span>}
          {h.semester && <span className="text-xs bg-purple-50 dark:bg-purple-900/20 text-purple-600 dark:text-purple-400 px-2 py-0.5 rounded-full">{h.semester}</span>}
          {h.duration && <span className="text-xs bg-amber-50 dark:bg-amber-900/20 text-amber-600 dark:text-amber-400 px-2 py-0.5 rounded-full">⏱ {h.duration}</span>}
          {h.studentFields?.name && <span className="text-xs bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-full">{t('templates.studentName')}</span>}
          {h.studentFields?.classGroup && <span className="text-xs bg-gray-100 dark:bg-slate-700 text-gray-600 dark:text-gray-300 px-2 py-0.5 rounded-full">{t('templates.studentClass')}</span>}
        </div>

        <div className="flex items-center justify-between text-xs text-gray-400 dark:text-gray-500 mb-3">
          <span>{t('templates.usedTimes', { count: template.usageCount })}</span>
          <span>{new Date(template.createdAt).toLocaleDateString()}</span>
        </div>

        <div className="flex gap-2">
          <button onClick={() => onApply(template)}
            className="flex-1 btn btn-primary text-xs flex items-center justify-center gap-1 py-1.5">
            <Check className="w-3.5 h-3.5" /> {t('templates.use')}
          </button>
          {isOwner && (
            <>
              <button onClick={() => onTogglePublic(template)}
                title={template.isPublic ? t('templates.makePrivate') : t('templates.makePublic')}
                className="p-1.5 text-gray-400 hover:text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-lg transition">
                {template.isPublic ? <Lock className="w-4 h-4" /> : <Globe className="w-4 h-4" />}
              </button>
              <button onClick={() => onDelete(template.id)} title={t('templates.delete')}
                className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition">
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function CreateTemplateModal({ onClose, onCreated }: { onClose: () => void; onCreated: () => void }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    name: '',
    description: '',
    examTitle: '',
    academicYear: '2025-2026',
    semester: 'Semestre 1',
    duration: '2 heures',
    institution: '',
    noteBene: '',
    isPublic: false,
    fields: { name: true, firstName: true, classGroup: true, group: false, date: false },
  });
  const [saving, setSaving] = useState(false);

  const update = (field: string, value: any) => setForm(prev => ({ ...prev, [field]: value }));
  const updateField = (field: string, value: boolean) => setForm(prev => ({ ...prev, fields: { ...prev.fields, [field]: value } }));

  const handleSave = async () => {
    if (!form.name.trim()) { toast.error(t('templates.name') + ' *'); return; }
    setSaving(true);
    try {
      const headerComponent = {
        id: `header-${Date.now()}`,
        type: 'header',
        order: 0,
        examTitle: form.examTitle || form.name,
        academicYear: form.academicYear,
        semester: form.semester,
        duration: form.duration,
        institution: form.institution,
        noteBene: form.noteBene,
        studentFields: {
          name: form.fields.name,
          firstName: form.fields.firstName,
          classGroup: form.fields.classGroup,
          group: form.fields.group,
          date: form.fields.date,
        },
      };
      await api.post('/api/templates', { name: form.name, description: form.description, headerComponent, isPublic: form.isPublic });
      toast.success(t('templates.created'));
      onCreated();
      onClose();
    } catch {
      toast.error(t('templates.errorCreate'));
    } finally {
      setSaving(false);
    }
  };

  const studentFieldOptions: [string, string][] = [
    ['name', t('templates.studentName')],
    ['firstName', t('templates.studentFirstName')],
    ['classGroup', t('templates.studentClass')],
    ['group', t('templates.studentNumber')],
    ['date', t('common.date')],
  ];

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-slate-700">
          <h2 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Layout className="w-5 h-5 text-indigo-600" /> {t('templates.createTitle')}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 p-1">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          <div className="grid grid-cols-2 gap-4">
            <div className="col-span-2">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">{t('templates.name')} *</label>
              <input value={form.name} onChange={e => update('name', e.target.value)} className="input w-full" />
            </div>
            <div className="col-span-2">
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-1">{t('templates.description')}</label>
              <input value={form.description} onChange={e => update('description', e.target.value)} className="input w-full" />
            </div>
          </div>

          <div>
            <h3 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3 pb-2 border-b border-gray-100 dark:border-slate-700">
              {t('templates.preview')}
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">{t('templates.examTitle')}</label>
                <input value={form.examTitle} onChange={e => update('examTitle', e.target.value)} className="input w-full text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">{t('templates.academicYear')}</label>
                <input value={form.academicYear} onChange={e => update('academicYear', e.target.value)} className="input w-full text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">{t('templates.semester')}</label>
                <select value={form.semester} onChange={e => update('semester', e.target.value)} className="input w-full text-sm">
                  <option>Semestre 1</option>
                  <option>Semestre 2</option>
                  <option>Trimestre 1</option>
                  <option>Trimestre 2</option>
                  <option>Trimestre 3</option>
                  <option>{t('templates.normalSession')}</option>
                  <option>{t('templates.catchupSession')}</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">{t('templates.duration')}</label>
                <select value={form.duration} onChange={e => update('duration', e.target.value)} className="input w-full text-sm">
                  <option>30 min</option>
                  <option>1 heure</option>
                  <option>1h30</option>
                  <option>2 heures</option>
                  <option>2h30</option>
                  <option>3 heures</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">{t('templates.institution')}</label>
                <input value={form.institution} onChange={e => update('institution', e.target.value)} className="input w-full text-sm" />
              </div>
              <div className="col-span-2">
                <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1">{t('templates.noteBene')}</label>
                <input value={form.noteBene} onChange={e => update('noteBene', e.target.value)} className="input w-full text-sm" />
              </div>
            </div>
          </div>

          {/* Student fields */}
          <div>
            <h3 className="text-sm font-bold text-gray-700 dark:text-gray-300 mb-3 pb-2 border-b border-gray-100 dark:border-slate-700">
              Champs étudiant
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {studentFieldOptions.map(([key, label]) => (
                <label key={key} className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox"
                    checked={form.fields[key as keyof typeof form.fields]}
                    onChange={e => updateField(key, e.target.checked)}
                    className="rounded text-indigo-600" />
                  <span className="text-sm text-gray-700 dark:text-gray-300">{label}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Live preview */}
          <div className="bg-white dark:bg-slate-900 rounded-lg border border-gray-200 dark:border-slate-600 p-4 shadow-inner">
            <div className="text-center border-b border-gray-300 dark:border-slate-500 pb-3 mb-3">
              {form.institution && <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">{form.institution}</p>}
              <p className="font-bold text-sm text-gray-800 dark:text-gray-200">{form.examTitle || form.name || '...'}</p>
              <div className="flex justify-center gap-4 mt-2 text-xs text-gray-600 dark:text-gray-400 flex-wrap">
                {form.academicYear && <span>{form.academicYear}</span>}
                {form.semester && <span>{form.semester}</span>}
                {form.duration && <span>{form.duration}</span>}
              </div>
            </div>
            <div className="flex flex-wrap gap-4 text-xs text-gray-600 dark:text-gray-400">
              {form.fields.name && <span>{t('templates.studentName')}: _________</span>}
              {form.fields.firstName && <span>{t('templates.studentFirstName')}: _________</span>}
              {form.fields.classGroup && <span>{t('templates.studentClass')}: _________</span>}
              {form.fields.group && <span>{t('templates.studentNumber')}: ________</span>}
              {form.fields.date && <span>{t('common.date')}: _________</span>}
            </div>
            {form.noteBene && (
              <div className="mt-3 border border-red-300 dark:border-red-700 bg-red-50 dark:bg-red-900/20 rounded px-3 py-1.5">
                <p className="text-xs text-red-700 dark:text-red-400 font-semibold">⚠️ {form.noteBene}</p>
              </div>
            )}
          </div>

          {/* Visibility toggle */}
          <div className="flex items-center justify-between p-3 bg-gray-50 dark:bg-slate-700/50 rounded-lg">
            <div>
              <p className="text-sm font-semibold text-gray-700 dark:text-gray-300">{t('templates.isPublic')}</p>
              <p className="text-xs text-gray-500 dark:text-gray-400">{t('templates.isPublicDesc')}</p>
            </div>
            <label className="relative inline-flex items-center cursor-pointer">
              <input type="checkbox" checked={form.isPublic} onChange={e => update('isPublic', e.target.checked)} className="sr-only peer" />
              <div className="w-10 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-indigo-600"></div>
            </label>
          </div>
        </div>

        <div className="flex gap-3 px-6 py-4 border-t border-gray-100 dark:border-slate-700">
          <button onClick={onClose} className="btn btn-secondary flex-1">{t('templates.cancel')}</button>
          <button onClick={handleSave} disabled={saving || !form.name.trim()}
            className="btn btn-primary flex-1 disabled:opacity-40">
            {saving ? t('common.loading') : t('templates.save')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function TemplatesPage() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { createExam } = useExamStore();

  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<'all' | 'mine' | 'public'>('all');
  const [showCreate, setShowCreate] = useState(false);
  const [currentUserId, setCurrentUserId] = useState('');

  useEffect(() => {
    fetchTemplates();
    const uid = localStorage.getItem('userId') || '';
    setCurrentUserId(uid);
  }, []);

  const fetchTemplates = async () => {
    setLoading(true);
    try {
      const { data } = await api.get('/api/templates');
      const items = (data.data || []).map((tmpl: any) => ({
        id: tmpl.id,
        name: tmpl.name,
        description: tmpl.description || '',
        headerComponent: typeof tmpl.header_component === 'string' ? JSON.parse(tmpl.header_component) : tmpl.header_component,
        isPublic: Boolean(tmpl.is_public),
        usageCount: tmpl.usage_count || 0,
        createdAt: tmpl.created_at,
        userId: tmpl.user_id || '',
      }));
      setTemplates(items);
    } catch {
      toast.error(t('templates.errorLoad'));
    } finally {
      setLoading(false);
    }
  };

  const handleApply = async (template: Template) => {
    try {
      const exam = await createExam({
        title: template.headerComponent?.examTitle || template.name,
        components: [{ ...template.headerComponent, id: `header-${Date.now()}`, order: 0 }],
        tags: [],
      });
      await api.put(`/api/templates/${template.id}`, { usageCount: template.usageCount + 1 }).catch(() => {});
      navigate(`/exam/${exam.id}`);
      toast.success(t('templates.applied'));
    } catch {
      toast.error(t('templates.errorApply'));
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm(t('templates.confirmDelete'))) return;
    try {
      await api.delete(`/api/templates/${id}`);
      setTemplates(prev => prev.filter(tmpl => tmpl.id !== id));
      toast.success(t('templates.deleted'));
    } catch {
      toast.error(t('templates.errorDelete'));
    }
  };

  const handleTogglePublic = async (template: Template) => {
    try {
      await api.put(`/api/templates/${template.id}`, { isPublic: !template.isPublic });
      setTemplates(prev => prev.map(tmpl => tmpl.id === template.id ? { ...tmpl, isPublic: !tmpl.isPublic } : tmpl));
      toast.success(template.isPublic ? t('templates.updated') : t('templates.updated'));
    } catch {
      toast.error(t('common.error'));
    }
  };

  const filtered = templates.filter(tmpl => {
    const matchSearch = !search || tmpl.name.toLowerCase().includes(search.toLowerCase()) ||
      (tmpl.description || '').toLowerCase().includes(search.toLowerCase());
    const matchFilter = filter === 'all' || (filter === 'mine' && tmpl.userId === currentUserId) || (filter === 'public' && tmpl.isPublic);
    return matchSearch && matchFilter;
  });

  const myTemplates = filtered.filter(tmpl => tmpl.userId === currentUserId);
  const publicTemplates = filtered.filter(tmpl => tmpl.isPublic && tmpl.userId !== currentUserId);

  return (
    <div>
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Layout className="w-6 h-6 text-indigo-600" />
            {t('templates.title')}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            {templates.length} {t('templates.subtitle')}
          </p>
        </div>
        <button onClick={() => setShowCreate(true)} className="btn btn-primary flex items-center gap-2">
          <Plus className="w-5 h-5" /> {t('templates.create')}
        </button>
      </div>

      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input value={search} onChange={e => setSearch(e.target.value)}
            placeholder={t('templates.search')}
            className="w-full pl-10 pr-8 py-2 rounded-lg border border-gray-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500" />
          {search && <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"><X className="w-4 h-4" /></button>}
        </div>
        <div className="flex gap-1 bg-gray-100 dark:bg-slate-700 rounded-lg p-1">
          {([
            ['all', t('common.filter')],
            ['mine', t('templates.myTemplates')],
            ['public', t('templates.publicTemplates')],
          ] as [string, string][]).map(([val, label]) => (
            <button key={val} onClick={() => setFilter(val as any)}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition ${filter === val ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm' : 'text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200'}`}>
              {label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="text-center py-16">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-indigo-600 mx-auto mb-4" />
          <p className="text-gray-500 dark:text-gray-400">{t('templates.loading')}</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 bg-white dark:bg-slate-800 rounded-2xl shadow border border-dashed border-gray-300 dark:border-slate-600">
          <Layout className="w-16 h-16 text-gray-200 dark:text-slate-600 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-2">
            {templates.length === 0 ? t('templates.empty') : t('common.noResults')}
          </h3>
          <p className="text-gray-500 dark:text-gray-400 text-sm max-w-sm mx-auto mb-5">
            {templates.length === 0 ? t('templates.emptyDesc') : t('templates.emptyPublic')}
          </p>
          {templates.length === 0 && (
            <button onClick={() => setShowCreate(true)} className="btn btn-primary">
              ✨ {t('templates.create')}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          {(filter === 'all' || filter === 'mine') && myTemplates.length > 0 && (
            <div>
              <h2 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Star className="w-4 h-4" /> {t('templates.myTemplates')} ({myTemplates.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {myTemplates.map(tmpl => (
                  <TemplateCard key={tmpl.id} template={tmpl} currentUserId={currentUserId}
                    onApply={handleApply} onDelete={handleDelete} onTogglePublic={handleTogglePublic} />
                ))}
              </div>
            </div>
          )}
          {(filter === 'all' || filter === 'public') && publicTemplates.length > 0 && (
            <div>
              <h2 className="text-sm font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <Globe className="w-4 h-4" /> {t('templates.publicTemplates')} ({publicTemplates.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {publicTemplates.map(tmpl => (
                  <TemplateCard key={tmpl.id} template={tmpl} currentUserId={currentUserId}
                    onApply={handleApply} onDelete={handleDelete} onTogglePublic={handleTogglePublic} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {showCreate && (
        <CreateTemplateModal onClose={() => setShowCreate(false)} onCreated={fetchTemplates} />
      )}
    </div>
  );
}
