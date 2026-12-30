import { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { generateAnswerSheet } from '../utils/answerSheetGenerator';
import { useExamStore } from '../store/examStore';
import { DndContext, closestCenter } from '@dnd-kit/core';
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import TextComponentEditor from '../components/exam/TextComponentEditor';
import TableComponentEditor from '../components/exam/TableComponentEditor';
import QCMComponentEditor from '../components/exam/QCMComponentEditor';
import ImageComponentEditor from '../components/exam/ImageComponentEditor';
import TrueFalseComponentEditor from '../components/exam/TrueFalseComponentEditor';
import FillInBlanksComponentEditor from '../components/exam/FillInBlanksComponentEditor';
import WritingAreaComponentEditor from '../components/exam/WritingAreaComponentEditor';
import ExerciseHeaderComponentEditor from '../components/exam/ExerciseHeaderComponentEditor';
import HeaderComponentEditor from '../components/exam/HeaderComponentEditor';
import PageBreakComponentEditor from '../components/exam/PageBreakComponentEditor';
import GeometryComponentEditor from '../components/exam/GeometryComponentEditor';
import TimelineComponentEditor from '../components/exam/TimelineComponentEditor';
import MatchingComponentEditor from '../components/exam/MatchingComponentEditor';
import WordBankComponentEditor from '../components/exam/WordBankComponentEditor';
import ShortAnswerComponentEditor from '../components/exam/ShortAnswerComponentEditor';
import NumberedListComponentEditor from '../components/exam/NumberedListComponentEditor';
import ReadingPassageComponentEditor from '../components/exam/ReadingPassageComponentEditor';
import MathFormulaComponentEditor from '../components/exam/MathFormulaComponentEditor';
import GraphAxesComponentEditor from '../components/exam/GraphAxesComponentEditor';
import OrderingComponentEditor from '../components/exam/OrderingComponentEditor';
import AudioComponentEditor from '../components/exam/AudioComponentEditor';
import QRCodeComponentEditor from '../components/exam/QRCodeComponentEditor';
import RubricComponentEditor from '../components/exam/RubricComponentEditor';
import ScratchpadComponentEditor from '../components/exam/ScratchpadComponentEditor';
import ConditionalSectionComponentEditor from '../components/exam/ConditionalSectionComponentEditor';
import SelfAssessmentComponentEditor from '../components/exam/SelfAssessmentComponentEditor';
import DictationComponentEditor from '../components/exam/DictationComponentEditor';
import ExamPreview from '../components/exam/ExamPreview';
import type { ExamComponent, ComponentType } from '../types';
import { Save, Download, Plus, Scissors, Grid3X3, Clock, Link2, Sparkles, Undo2, Redo2, Eye, EyeOff, BookOpen, BarChart2 } from 'lucide-react';
import ExamSummary from '../components/exam/ExamSummary';
import AIAssistantPanel from '../components/exam/AIAssistantPanel';
import ShareVersionPanel from '../components/exam/ShareVersionPanel';
import { generatePDF } from '../utils/pdfGenerator';
import { toast } from 'react-toastify';
import { exportToDocx } from '../utils/docxExporter';

const AUTO_SAVE_KEY = 'exam_builder_autosave';
// A4 page height in px at 96dpi: 297mm * (96/25.4) ≈ 1122px, with 56px top+bottom padding (112px total) → 1010px content
const A4_CONTENT_HEIGHT = 1010;

export default function ExamBuilderPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { currentExam, fetchExam, createExam, updateExam, setCurrentExam, updateComponents, undo, redo, pushHistory } = useExamStore();

  const [title, setTitle] = useState(t('editor.untitled'));
  const [components, setComponents] = useState<ExamComponent[]>([]);
  const [showExportOptions, setShowExportOptions] = useState(false);
  const [hidePoints, setHidePoints] = useState(false);
  const [watermark, setWatermark] = useState('');
  const [autoNumbering, setAutoNumbering] = useState(true);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [showAI, setShowAI] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  // A4 page markers
  const [pageMarkers, setPageMarkers] = useState<number[]>([]);
  const canvasRef = useRef<HTMLDivElement>(null);

  // ── Auto-save ────────────────────────────────────────────────────────────
  const autoSave = useCallback(() => {
    localStorage.setItem(AUTO_SAVE_KEY, JSON.stringify({ id: id || 'new', title, components, savedAt: new Date().toISOString() }));
    setLastSaved(new Date());
  }, [id, title, components]);

  useEffect(() => { const i = setInterval(autoSave, 30000); return () => clearInterval(i); }, [autoSave]);
  useEffect(() => { const t = setTimeout(autoSave, 2000); return () => clearTimeout(t); }, [title, components, autoSave]);

  useEffect(() => {
    const saved = localStorage.getItem(AUTO_SAVE_KEY);
    if (saved && (!id || id === 'new')) {
      try {
        const p = JSON.parse(saved);
        if (p.id === (id || 'new') && p.components?.length > 0 && Date.now() - new Date(p.savedAt).getTime() < 86400000) {
          if (window.confirm(`Restaurer le brouillon du ${new Date(p.savedAt).toLocaleString()} ?`)) {
            setTitle(p.title); setComponents(p.components);
          }
        }
      } catch {}
    }
  }, []);

  useEffect(() => {
    if (id && id !== 'new') fetchExam(id);
    else { setCurrentExam(null); setComponents([]); setTitle(t('editor.untitled')); }
  }, [id]);

  useEffect(() => {
    if (currentExam) { setTitle(currentExam.title); setComponents(currentExam.components || []); }
  }, [currentExam]);

  // ── A4 page boundary detector ────────────────────────────────────────────
  useEffect(() => {
    if (!canvasRef.current) return;
    const observer = new ResizeObserver(() => computePageMarkers());
    observer.observe(canvasRef.current);
    computePageMarkers();
    return () => observer.disconnect();
  }, [components]);

  const computePageMarkers = () => {
    if (!canvasRef.current) return;
    const children = canvasRef.current.querySelectorAll('[data-component]');
    const markers: number[] = [];
    let accHeight = 0;
    let pageNum = 1;
    children.forEach((el) => {
      const rect = el.getBoundingClientRect();
      const parentRect = canvasRef.current!.getBoundingClientRect();
      const relTop = rect.top - parentRect.top + canvasRef.current!.scrollTop;
      const h = rect.height;
      // If component crosses a page boundary
      if (accHeight + h > pageNum * A4_CONTENT_HEIGHT) {
        markers.push(pageNum * A4_CONTENT_HEIGHT);
        pageNum++;
      }
      accHeight = relTop + h;
    });
    setPageMarkers(markers);
  };

  // ── Keyboard shortcuts ───────────────────────────────────────────────────
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
        e.preventDefault();
        const prev = undo();
        if (prev) { setComponents(prev); updateComponents(prev); toast.info('↩ Annulé'); }
        else toast.info('Rien à annuler');
      }
      if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || (e.shiftKey && e.key === 'z'))) {
        e.preventDefault();
        const next = redo();
        if (next) { setComponents(next); updateComponents(next); toast.info('↪ Rétabli'); }
        else toast.info('Rien à rétablir');
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 's') {
        e.preventDefault(); handleSave();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [undo, redo]);

  // ── Helpers ──────────────────────────────────────────────────────────────
  const applyComponents = (newComps: ExamComponent[]) => {
    pushHistory(components);
    setComponents(newComps);
    updateComponents(newComps);
  };

  const handleSave = async () => {
    try {
      if (!currentExam || id === 'new') {
        const exam = await createExam({ title, components });
        navigate(`/exam/${exam.id}`);
      } else {
        await updateExam(currentExam.id, { title, components });
      }
    } catch {}
  };

  const handleExportPDF = async () => {
    if (components.length === 0) { alert(t('editor.addComponentsAlert')); return; }
    await generatePDF(title, components, { hidePoints, watermark, autoNumbering });
  };

  const handleExportDocx = async () => {
    if (components.length === 0) { alert(t('editor.addComponentsAlert')); return; }
    try {
      await exportToDocx(title, components);
      toast.success('Document Word exporté !');
    } catch (e) {
      toast.error('Erreur lors de l\'export Word');
    }
  };

  const addComponent = (type: ComponentType) => {
    const newC = createDefaultComponent(type);
    applyComponents([...components, newC]);
  };

  const totalPoints = components.reduce((sum, c) => sum + (('points' in c && c.points) ? c.points : 0), 0);

  return (
    <div className={showAI ? 'pr-96' : ''}>
      {/* ── Toolbar ── */}
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <div className="flex-1 min-w-[min(100%,18rem)]">
          <input
            type="text"
            value={title}
            onChange={e => setTitle(e.target.value)}
            className="text-2xl font-bold text-gray-900 dark:text-white border-b-2 border-transparent hover:border-gray-300 focus:border-primary-500 outline-none w-full bg-transparent"
            placeholder={t('editor.examTitle')}
          />
          <div className="flex items-center gap-4 mt-1">
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {t('editor.totalPoints')}: <span className="font-semibold">{totalPoints}</span>
            </p>
            {lastSaved && (
              <p className="text-xs text-green-600 dark:text-green-400">
                ✓ Sauvegardé {lastSaved.toLocaleTimeString()}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {/* Undo/Redo */}
          <button onClick={() => { const p = undo(); if (p) { setComponents(p); updateComponents(p); } }} title="Annuler (Ctrl+Z)" className="btn btn-secondary p-2">
            <Undo2 className="w-4 h-4" />
          </button>
          <button onClick={() => { const n = redo(); if (n) { setComponents(n); updateComponents(n); } }} title="Rétablir (Ctrl+Y)" className="btn btn-secondary p-2">
            <Redo2 className="w-4 h-4" />
          </button>

          {/* Preview toggle */}
          <button
            onClick={() => setShowPreview(!showPreview)}
            title={showPreview ? 'Masquer prévisualisation' : 'Prévisualisation côte à côte'}
            className={`btn p-2 ${showPreview ? 'bg-emerald-600 text-white hover:bg-emerald-700' : 'btn-secondary'}`}
          >
            {showPreview ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>

          <button onClick={handleSave} className="btn btn-primary flex items-center gap-2">
            <Save className="w-4 h-4" />
            {t('editor.save')}
          </button>

          {currentExam?.id && (
            <button onClick={() => navigate(`/exam/${currentExam.id}/stats`)}
              className="btn btn-secondary flex items-center gap-2" title="Statistiques">
              <BarChart2 className="w-4 h-4" />
              <span className="hidden sm:inline">Stats</span>
            </button>
          )}

          <button
            onClick={() => setShowAI(!showAI)}
            className={`btn flex items-center gap-2 ${showAI ? 'bg-violet-600 text-white hover:bg-violet-700' : 'bg-gradient-to-r from-violet-500 to-indigo-500 text-white hover:from-violet-600 hover:to-indigo-600'}`}
          >
            <Sparkles className="w-4 h-4" />
            IA
          </button>

          {currentExam?.id && (
            <button
              onClick={() => setShowShare(!showShare)}
              className={`btn flex items-center gap-2 ${showShare ? 'bg-violet-600 text-white hover:bg-violet-700' : 'btn-secondary'}`}
              title="Partager / Versions"
            >
              <Link2 className="w-4 h-4" />
              <span className="hidden sm:inline">{t('editor.shareVersion')}</span>
            </button>
          )}

          {/* Export dropdown */}
          <div className="relative">
            <button onClick={() => setShowExportOptions(!showExportOptions)} className="btn btn-secondary flex items-center gap-2">
              <Download className="w-4 h-4" />
              {t('editor.export')}
            </button>
            {showExportOptions && (
              <div className="absolute right-0 mt-2 w-72 bg-white dark:bg-slate-800 rounded-xl shadow-2xl border dark:border-slate-700 p-4 z-50">
                <h4 className="font-semibold mb-3 dark:text-white">{t('editor.exportOptions')}</h4>
                <div className="space-y-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={autoNumbering} onChange={e => setAutoNumbering(e.target.checked)} className="rounded" />
                    <span className="text-sm dark:text-gray-300">{t('editor.autoNumbering')}</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={hidePoints} onChange={e => setHidePoints(e.target.checked)} className="rounded" />
                    <span className="text-sm dark:text-gray-300">{t('editor.practiceMode')}</span>
                  </label>
                  <div>
                    <label className="text-sm font-medium text-gray-700 dark:text-gray-300">{t('editor.watermark')}</label>
                    <select value={watermark} onChange={e => setWatermark(e.target.value)} className="mt-1 block w-full rounded-md border-gray-300 dark:border-slate-600 dark:bg-slate-700 dark:text-white text-sm">
                      <option value="">Aucun</option>
                      <option value="BROUILLON">BROUILLON</option>
                      <option value="CONFIDENTIEL">CONFIDENTIEL</option>
                      <option value="COPIE">COPIE</option>
                      <option value="NE PAS DIFFUSER">NE PAS DIFFUSER</option>
                    </select>
                  </div>
                  <div className="flex gap-2 pt-2">
                    <button onClick={() => { handleExportPDF(); setShowExportOptions(false); }} className="btn btn-primary flex-1 text-sm flex items-center justify-center gap-1">
                      <Download className="w-3.5 h-3.5" /> PDF
                    </button>
                    <button onClick={() => { handleExportDocx(); setShowExportOptions(false); }} className="btn btn-secondary flex-1 text-sm flex items-center justify-center gap-1">
                      <BookOpen className="w-3.5 h-3.5" /> Word
                    </button>
                  </div>
                  <button
                    onClick={() => { generateAnswerSheet(title, components); setShowExportOptions(false); }}
                    className="w-full btn btn-secondary text-sm flex items-center justify-center gap-1 mt-1"
                  >
                    📝 Feuille de réponses
                  </button>
                </div>
              </div>
            )}
          </div>

          <button
            onClick={async () => { const { generateCorrectionGrid } = await import('../utils/pdfGenerator'); await generateCorrectionGrid(title, components); }}
            className="btn btn-secondary flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Barème
          </button>
        </div>
      </div>

      {/* ── Main layout ── */}
      <div className={`grid gap-6 ${showPreview ? 'grid-cols-1 lg:grid-cols-5' : 'grid-cols-1 lg:grid-cols-4'}`}>
        {/* Component Toolbar */}
        <div className="lg:col-span-1">
          <div className="card dark:bg-slate-800 sticky top-4 max-h-[calc(100vh-8rem)] overflow-y-auto">
            <h3 className="text-sm font-semibold mb-3 dark:text-white">{t('editor.addComponents')}</h3>
            <ComponentToolbar addComponent={addComponent} t={t} />
          </div>
        </div>

        {/* Exam Canvas */}
        <div className={showPreview ? 'lg:col-span-2' : 'lg:col-span-3'}>
          <div className="relative">
            <div ref={canvasRef} className="bg-white rounded-lg shadow-lg p-8 min-h-screen relative" style={{ width: '100%', maxWidth: '794px', margin: '0 auto' }}>
              {/* A4 page boundary lines */}
              {pageMarkers.map((y, i) => (
                <div
                  key={i}
                  className="absolute left-0 right-0 pointer-events-none z-10"
                  style={{ top: `${y + 56}px` }}
                >
                  <div className="border-t-2 border-dashed border-red-400 opacity-60 relative">
                    <span className="absolute right-2 -top-3 text-[10px] text-red-400 bg-white dark:bg-slate-900 px-1 font-medium">
                      ── Page {i + 1} / {i + 2} ──
                    </span>
                  </div>
                </div>
              ))}

              {components.length === 0 ? (
                <div className="text-center py-16">
                  <p className="text-gray-400 text-lg mb-2">Cliquez sur un composant pour commencer</p>
                  <p className="text-gray-300 text-sm">ou utilisez l'assistant IA ✨</p>
                </div>
              ) : (
                <DndContext collisionDetection={closestCenter} onDragEnd={({ active, over }) => {
                  if (over && active.id !== over.id) {
                    const oi = components.findIndex(i => i.id === active.id);
                    const ni = components.findIndex(i => i.id === over.id);
                    applyComponents(arrayMove(components, oi, ni));
                  }
                }}>
                  <SortableContext items={components.map(i => i.id)} strategy={verticalListSortingStrategy}>
                    <div className="space-y-4">
                      {components.map((component, index) => (
                        <div key={component.id} data-component={component.id}>
                          <SortableEditorItem
                            component={component}
                            updateComponent={(updated) => {
                              const newC = [...components]; newC[index] = updated;
                              applyComponents(newC);
                            }}
                            deleteComponent={() => applyComponents(components.filter((_, i) => i !== index))}
                            duplicateComponent={() => {
                              const c = components[index];
                              applyComponents([...components, { ...c, id: `${c.type}-${Date.now()}` }]);
                            }}
                          />
                        </div>
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              )}
            </div>
          </div>
        </div>

        {/* Live Preview Panel */}
        {showPreview && (
          <div className="lg:col-span-2">
            <div className="sticky top-4">
              <div className="flex items-center gap-2 mb-3">
                <Eye className="w-4 h-4 text-emerald-600" />
                <h3 className="text-sm font-semibold text-emerald-700 dark:text-emerald-400">Prévisualisation A4</h3>
              </div>
              <div className="bg-gray-100 dark:bg-slate-900 rounded-lg p-3 max-h-[calc(100vh-10rem)] overflow-y-auto">
                <div className="bg-white shadow-lg rounded" style={{ transform: 'scale(0.75)', transformOrigin: 'top center', width: '133.3%', marginLeft: '-16.65%' }}>
                  <div className="p-8">
                    <ExamPreview title={title} components={components} />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <ExamSummary components={components} />

      {/* AI Panel */}
      {showAI && (
        <AIAssistantPanel
          examTitle={title}
          examId={currentExam?.id}
          components={components}
          onAddComponents={(newComps) => {
            applyComponents([...components, ...newComps]);
            toast.success(`✨ ${newComps.length} composant(s) IA ajouté(s) !`);
          }}
          onRestoreVersion={() => { if (currentExam?.id) fetchExam(currentExam.id); }}
          onClose={() => setShowAI(false)}
        />
      )}

      {/* Share / Versions Panel */}
      {showShare && currentExam?.id && (
        <div className="fixed top-0 right-0 h-full w-80 z-50 shadow-2xl flex flex-col">
          <div className="flex items-center justify-between px-4 py-3 bg-violet-600 text-white">
            <span className="font-semibold text-sm flex items-center gap-2">
              <Link2 className="w-4 h-4" /> {t('editor.shareVersion')}
            </span>
            <button onClick={() => setShowShare(false)} className="hover:bg-violet-700 rounded p-1 transition">
              ✕
            </button>
          </div>
          <div className="flex-1 overflow-y-auto bg-white dark:bg-slate-900 p-4">
            <ShareVersionPanel
              examId={currentExam.id}
              examTitle={title}
              onRestoreVersion={() => { fetchExam(currentExam.id); setShowShare(false); }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

// ── Component Toolbar (extracted) ─────────────────────────────────────────────
function ComponentToolbar({ addComponent, t }: { addComponent: (type: ComponentType) => void; t: any }) {
  const items: [ComponentType, string, string?][] = [
    ['header', t('editor.header')],
    ['text', t('editor.text')],
    ['table', t('editor.table')],
    ['qcm', t('editor.qcm')],
    ['image', t('editor.image')],
  ];
  const advanced: [ComponentType, string][] = [
    ['exerciseHeader', t('editor.exerciseHeader')],
    ['trueFalse', t('editor.trueFalse')],
    ['fillInBlanks', t('editor.fillBlanks')],
    ['writingArea', t('editor.writingArea')],
    ['matching', t('editor.matching')],
  ];
  return (
    <div className="space-y-1.5">
      {items.map(([type, label]) => (
        <button key={type} onClick={() => addComponent(type)} className="w-full btn btn-secondary text-left flex items-center gap-2 text-sm hover:bg-primary-50 dark:hover:bg-slate-700">
          <Plus className="w-3.5 h-3.5 flex-shrink-0" /> {label}
        </button>
      ))}
      <hr className="my-2 border-gray-200 dark:border-slate-600" />
      <p className="text-[10px] font-bold text-gray-500 uppercase px-1">Avancé</p>
      {advanced.map(([type, label]) => (
        <button key={type} onClick={() => addComponent(type)} className="w-full btn btn-secondary text-left flex items-center gap-2 text-sm hover:bg-primary-50 dark:hover:bg-slate-700">
          <Plus className="w-3.5 h-3.5 flex-shrink-0" /> {label}
        </button>
      ))}
      <hr className="my-2 border-gray-200 dark:border-slate-600" />
      <p className="text-[10px] font-bold text-blue-600 uppercase px-1">📝 Langues</p>
      {([['wordBank','📦 Banque de mots'],['shortAnswer','✏️ Réponse courte'],['readingPassage','📖 Texte de lecture'],['dictation','🎤 Dictée'],['audio','🎧 Audio']] as [ComponentType, string][]).map(([type, label]) => (
        <button key={type} onClick={() => addComponent(type)} className="w-full btn btn-secondary text-left flex items-center gap-2 text-sm hover:bg-blue-50 dark:hover:bg-slate-700">
          <Plus className="w-3.5 h-3.5 flex-shrink-0" /> {label}
        </button>
      ))}
      <hr className="my-2 border-gray-200 dark:border-slate-600" />
      <p className="text-[10px] font-bold text-purple-600 uppercase px-1">🔢 Maths / Sciences</p>
      {([['mathFormula','∑ Formule mathématique'],['graphAxes','📈 Repère graphique'],['scratchpad','🖊️ Brouillon/calcul']] as [ComponentType, string][]).map(([type, label]) => (
        <button key={type} onClick={() => addComponent(type)} className="w-full btn btn-secondary text-left flex items-center gap-2 text-sm hover:bg-purple-50 dark:hover:bg-slate-700">
          <Plus className="w-3.5 h-3.5 flex-shrink-0" /> {label}
        </button>
      ))}
      <hr className="my-2 border-gray-200 dark:border-slate-600" />
      <p className="text-[10px] font-bold text-orange-600 uppercase px-1">🧩 Exercices</p>
      {([['numberedList','📋 Liste numérotée'],['ordering','↕️ Remise en ordre'],['conditionalSection','⚡ Au choix (OU)']] as [ComponentType, string][]).map(([type, label]) => (
        <button key={type} onClick={() => addComponent(type)} className="w-full btn btn-secondary text-left flex items-center gap-2 text-sm hover:bg-orange-50 dark:hover:bg-slate-700">
          <Plus className="w-3.5 h-3.5 flex-shrink-0" /> {label}
        </button>
      ))}
      <hr className="my-2 border-gray-200 dark:border-slate-600" />
      <p className="text-[10px] font-bold text-rose-600 uppercase px-1">📊 Évaluation</p>
      {([['rubric','📊 Grille de correction'],['selfAssessment','🪞 Auto-évaluation'],['qrCode','🔲 Code QR']] as [ComponentType, string][]).map(([type, label]) => (
        <button key={type} onClick={() => addComponent(type)} className="w-full btn btn-secondary text-left flex items-center gap-2 text-sm hover:bg-rose-50 dark:hover:bg-slate-700">
          <Plus className="w-3.5 h-3.5 flex-shrink-0" /> {label}
        </button>
      ))}
      <button onClick={() => addComponent('geometry')} className="w-full btn btn-secondary text-left flex items-center gap-2 text-sm text-green-700 dark:text-green-400 hover:bg-green-50">
        <Grid3X3 className="w-3.5 h-3.5" /> Géométrie
      </button>
      <hr className="my-2 border-gray-200 dark:border-slate-600" />
      <p className="text-[10px] font-bold text-amber-600 uppercase px-1">📜 Histoire</p>
      <button onClick={() => addComponent('timeline')} className="w-full btn btn-secondary text-left flex items-center gap-2 text-sm text-amber-700 dark:text-amber-400 hover:bg-amber-50">
        <Clock className="w-3.5 h-3.5" /> Frise chronologique
      </button>
      <hr className="my-2 border-gray-200 dark:border-slate-600" />
      <p className="text-[10px] font-bold text-gray-500 uppercase px-1">Mise en page</p>
      <button onClick={() => addComponent('pageBreak')} className="w-full btn btn-secondary text-left flex items-center gap-2 text-sm text-orange-700 dark:text-orange-400 hover:bg-orange-50">
        <Scissors className="w-3.5 h-3.5" /> Saut de page
      </button>
    </div>
  );
}

// ── createDefaultComponent ────────────────────────────────────────────────────
function createDefaultComponent(type: ComponentType, order = 0): ExamComponent {
  const base = { id: `${type}-${Date.now()}`, type, order };
  switch (type) {
    case 'header': return { ...base, type: 'header', examTitle: '', academicYear: '', semester: '', duration: '', studentFields: { name: true, firstName: true, classGroup: true } };
    case 'text': return { ...base, type: 'text', content: '', points: 0, latex: false };
    case 'table': return { ...base, type: 'table', rows: 3, columns: 3, headers: ['Colonne 1', 'Colonne 2', 'Colonne 3'], data: [['','',''],['','',''],['','','']], points: 0 };
    case 'qcm': return { ...base, type: 'qcm', question: '', options: [{id:'opt-1',text:'',isCorrect:false},{id:'opt-2',text:'',isCorrect:false},{id:'opt-3',text:'',isCorrect:false},{id:'opt-4',text:'',isCorrect:false}], multipleAnswers: false, points: 0, latex: false, columns: 1 };
    case 'image': return { ...base, type: 'image', imageUrl: '', caption: '' };
    case 'trueFalse': return { ...base, type: 'trueFalse', statements: [{id:'stmt-1',text:'',latex:false},{id:'stmt-2',text:'',latex:false},{id:'stmt-3',text:'',latex:false}], displayStyle: 'circles', points: 0 };
    case 'fillInBlanks': return { ...base, type: 'fillInBlanks', content: '', points: 0, latex: false };
    case 'writingArea': return { ...base, type: 'writingArea', lineCount: 10, lineStyle: 'ruled', points: 0 };
    case 'exerciseHeader': return { ...base, type: 'exerciseHeader', exerciseNumber: 1, title: '', points: 0 };
    case 'pageBreak': return { ...base, type: 'pageBreak' };
    case 'geometry': return { ...base, type: 'geometry', gridType: 'millimeter', width: 150, height: 100, instructions: '', points: 0 };
    case 'timeline': return { ...base, type: 'timeline', title: '', startYear: 1789, endYear: 1815, events: [{id:'event-1',date:'1789',label:'',showDate:true,showLabel:false},{id:'event-2',date:'1799',label:'',showDate:false,showLabel:true}], points: 0 };
    case 'matching': return { ...base, type: 'matching', title: '', instructions: 'Reliez les éléments de gauche à ceux de droite', leftColumn: [{id:'left-1',text:''},{id:'left-2',text:''},{id:'left-3',text:''}], rightColumn: [{id:'right-1',text:''},{id:'right-2',text:''},{id:'right-3',text:''}], shuffleRight: true, points: 0 };
    case 'wordBank': return { ...base, type: 'wordBank', words: ['mot1', 'mot2', 'mot3'], instruction: 'Utilisez les mots suivants pour compléter les phrases :', points: 0 };
    case 'shortAnswer': return { ...base, type: 'shortAnswer', question: '', lineCount: 2, points: 0, latex: false };
    case 'numberedList': return { ...base, type: 'numberedList', items: ['', '', ''], style: 'decimal', points: 0 };
    case 'readingPassage': return { ...base, type: 'readingPassage', title: '', content: '', source: '', lineNumbering: true };
    case 'mathFormula': return { ...base, type: 'mathFormula', formula: '', caption: '', points: 0 };
    case 'graphAxes': return { ...base, type: 'graphAxes', xLabel: 'x', yLabel: 'y', xMin: -5, xMax: 5, yMin: -5, yMax: 5, gridStep: 1, width: 150, height: 150, instructions: '', points: 0 };
    case 'ordering': return { ...base, type: 'ordering', question: '', items: [{ id: 'o-1', text: '' }, { id: 'o-2', text: '' }, { id: 'o-3', text: '' }], points: 0 };
    case 'audio': return { ...base, type: 'audio', instruction: 'Écoutez le document et répondez aux questions.', listensAllowed: 2, transcriptHidden: true, audioLabel: 'Document audio', points: 0 };
    case 'qrCode': return { ...base, type: 'qrCode', url: '', caption: 'Scannez pour accéder au document', size: 80 };
    case 'rubric': return { ...base, type: 'rubric', title: 'Grille d\'évaluation', criteria: [{ id: 'r-1', label: 'Contenu', maxPoints: 4, descriptors: ['Insuffisant', 'Satisfaisant', 'Bien'] }, { id: 'r-2', label: 'Langue', maxPoints: 3, descriptors: ['Insuffisant', 'Satisfaisant', 'Bien'] }], levels: ['Insuffisant', 'Satisfaisant', 'Bien'] };
    case 'scratchpad': return { ...base, type: 'scratchpad', label: 'Espace de calcul / Brouillon', height: 160, gridStyle: 'squares' };
    case 'conditionalSection': return { ...base, type: 'conditionalSection', instruction: 'Traitez l\'un des deux sujets au choix', separator: 'OU', leftTitle: 'Sujet A', rightTitle: 'Sujet B', leftPoints: 5, rightPoints: 5 };
    case 'selfAssessment': return { ...base, type: 'selfAssessment', title: 'Auto-évaluation', criteria: [{ id: 's-1', label: 'Je comprends le cours' }, { id: 's-2', label: 'Je sais résoudre les exercices' }], levels: ['😕 Pas encore', '🙂 En progrès', '😊 Oui !'], points: 0 };
    case 'dictation': return { ...base, type: 'dictation', instruction: 'Écrivez sous la dictée de votre professeur.', lineCount: 10, points: 0 };
    case 'twoColumn': return { ...base, type: 'twoColumn', leftComponents: [], rightComponents: [] };
    case 'diagramLabeling': return { ...base, type: 'diagramLabeling', imageUrl: '', zones: [], points: 0 };
    default: return { ...base, type: 'text' as const, content: '', points: 0, latex: false };
  }
}

// ── SortableEditorItem ────────────────────────────────────────────────────────
interface SEIProps { component: ExamComponent; updateComponent: (u: ExamComponent) => void; deleteComponent: () => void; duplicateComponent: () => void; }

function SortableEditorItem({ component, updateComponent, deleteComponent, duplicateComponent }: SEIProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: component.id });
  const style = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1, position: 'relative' as const };

  function renderEditor() {
    const props = { data: component as any, onChange: updateComponent, onDelete: deleteComponent, onDuplicate: duplicateComponent };
    switch (component.type) {
      case 'header': return <HeaderComponentEditor {...props} />;
      case 'exerciseHeader': return <ExerciseHeaderComponentEditor {...props} />;
      case 'text': return <TextComponentEditor {...props} />;
      case 'table': return <TableComponentEditor {...props} />;
      case 'qcm': return <QCMComponentEditor {...props} />;
      case 'image': return <ImageComponentEditor {...props} />;
      case 'trueFalse': return <TrueFalseComponentEditor {...props} />;
      case 'fillInBlanks': return <FillInBlanksComponentEditor {...props} />;
      case 'writingArea': return <WritingAreaComponentEditor {...props} />;
      case 'pageBreak': return <PageBreakComponentEditor {...props} />;
      case 'geometry': return <GeometryComponentEditor {...props} />;
      case 'timeline': return <TimelineComponentEditor {...props} />;
      case 'matching': return <MatchingComponentEditor {...props} />;
      case 'wordBank': return <WordBankComponentEditor {...props} />;
      case 'shortAnswer': return <ShortAnswerComponentEditor {...props} />;
      case 'numberedList': return <NumberedListComponentEditor {...props} />;
      case 'readingPassage': return <ReadingPassageComponentEditor {...props} />;
      case 'mathFormula': return <MathFormulaComponentEditor {...props} />;
      case 'graphAxes': return <GraphAxesComponentEditor {...props} />;
      case 'ordering': return <OrderingComponentEditor {...props} />;
      case 'audio': return <AudioComponentEditor {...props} />;
      case 'qrCode': return <QRCodeComponentEditor {...props} />;
      case 'rubric': return <RubricComponentEditor {...props} />;
      case 'scratchpad': return <ScratchpadComponentEditor {...props} />;
      case 'conditionalSection': return <ConditionalSectionComponentEditor {...props} />;
      case 'selfAssessment': return <SelfAssessmentComponentEditor {...props} />;
      case 'dictation': return <DictationComponentEditor {...props} />;
      default: return <div />;
    }
  }

  return (
    <div ref={setNodeRef} style={style} {...attributes} className="mb-2">
      <div {...listeners} className="absolute -left-6 top-4 cursor-move text-gray-300 hover:text-gray-500 select-none">⠿</div>
      {renderEditor()}
    </div>
  );
}
