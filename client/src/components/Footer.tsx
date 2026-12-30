import { Linkedin, GraduationCap, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export default function Footer() {
  const { t } = useTranslation();

  return (
    <footer className="bg-slate-900 text-slate-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">

          {/* Logo */}
          <div className="flex items-center space-x-2 rtl:space-x-reverse">
            <GraduationCap className="w-6 h-6 text-indigo-400" />
            <span className="text-lg font-semibold text-white">ExamBuilder</span>
          </div>

          {/* Team Credits */}
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-4 text-sm text-center">
            <span className="text-slate-400">{t('footer.developedBy')}</span>
            <div className="flex items-center gap-3 flex-wrap justify-center">
              <a
                href="https://www.linkedin.com/in/aymane-fakihi-9a3435335/"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center space-x-1 rtl:space-x-reverse text-indigo-400 hover:text-indigo-300 transition-colors font-medium"
              >
                <span>Aymane Fakihi</span>
                <Linkedin className="w-3.5 h-3.5" />
              </a>
            </div>
          </div>

          {/* Copyright */}
          <div className="text-sm text-slate-400">
            © {new Date().getFullYear()} ExamBuilder — {t('footer.rights')}
          </div>
        </div>

        {/* Bottom bar */}
        <div className="mt-6 pt-6 border-t border-slate-800">
          <div className="flex flex-col sm:flex-row justify-center items-center gap-2 sm:gap-0 sm:space-x-6 rtl:sm:space-x-reverse text-xs text-slate-500">
            <span>🎓 {t('footer.education')}</span>
            <span className="hidden sm:block">•</span>
            <span>📄 {t('footer.pdfExport')}</span>
            <span className="hidden sm:block">•</span>
            <span className="flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-violet-400" />
              <span className="text-violet-400 font-medium">{t('footer.aiPowered')}</span>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
