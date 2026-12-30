import { useState } from 'react';
import { BookOpen } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import SaveToBankModal from './SaveToBankModal';
import type { ExamComponent } from '../../types';

interface Props {
  component: ExamComponent;
}

export default function SaveToBankButton({ component }: Props) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);

  const questionTypes = ['qcm', 'trueFalse', 'fillInBlanks', 'shortAnswer', 'ordering',
    'matching', 'wordBank', 'readingPassage', 'mathFormula', 'graphAxes',
    'geometry', 'audio', 'dictation', 'rubric', 'selfAssessment', 'text', 'table', 'writingArea',
    'numberedList', 'conditionalSection', 'scratchpad', 'selfAssessment', 'qrCode'];

  if (!questionTypes.includes((component as any).type)) return null;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        title={t('saveToBank.buttonTitle')}
        className="p-1.5 text-indigo-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 rounded transition"
      >
        <BookOpen className="w-4 h-4" />
      </button>
      {open && (
        <SaveToBankModal component={component} onClose={() => setOpen(false)} />
      )}
    </>
  );
}
