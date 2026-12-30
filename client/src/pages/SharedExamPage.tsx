import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { Download, FileText, AlertCircle } from 'lucide-react';
import api from '../lib/api';
import ExamPreview from '../components/exam/ExamPreview';
import { generatePDF } from '../utils/pdfGenerator';

export default function SharedExamPage() {
  const { token } = useParams<{ token: string }>();
  const { t } = useTranslation();
  const [exam, setExam] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) return;
    api.get(`/api/exams/public/${token}`)
      .then(r => setExam(r.data.data))
      .catch(() => setError(t('shared.notFoundDesc')))
      .finally(() => setLoading(false));
  }, [token]);

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-900">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-violet-600 mx-auto mb-4" />
        <p className="text-gray-500 dark:text-gray-400">{t('shared.loading')}</p>
      </div>
    </div>
  );

  if (error || !exam) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-slate-900">
      <div className="text-center max-w-md">
        <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
        <h1 className="text-xl font-bold text-gray-900 dark:text-white mb-2">{t('shared.notFound')}</h1>
        <p className="text-gray-500 dark:text-gray-400">{error || t('shared.notFoundDesc')}</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-100 dark:bg-slate-900">
      <div className="bg-white dark:bg-slate-800 shadow-sm border-b dark:border-slate-700 sticky top-0 z-10">
        <div className="max-w-4xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-violet-600 rounded-lg flex items-center justify-center">
              <FileText className="w-4 h-4 text-white" />
            </div>
            <div>
              <p className="font-semibold text-gray-900 dark:text-white text-sm">{exam.title}</p>
              <p className="text-xs text-gray-400">{t('shared.viewingShared')}</p>
            </div>
          </div>
          <button
            onClick={() => generatePDF(exam.title, exam.components, {})}
            className="flex items-center gap-2 bg-violet-600 hover:bg-violet-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition"
          >
            <Download className="w-4 h-4" />
            {t('editor.export')}
          </button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-8">
        <div className="bg-white dark:bg-slate-800 shadow-lg rounded-xl p-12">
          <ExamPreview title={exam.title} components={exam.components} />
        </div>
        <p className="text-center text-xs text-gray-400 mt-6">
          {t('shared.viewingShared')} · Exam Builder
        </p>
      </div>
    </div>
  );
}
