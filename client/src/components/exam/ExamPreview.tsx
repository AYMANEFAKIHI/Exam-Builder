import { ExamComponent } from '../../types';
import LatexRenderer from './LatexRenderer';
import React, { useState, ReactElement } from 'react';
import { DndContext, closestCenter } from '@dnd-kit/core';
import { arrayMove, SortableContext, useSortable, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical, Volume2, QrCode } from 'lucide-react';
import katex from 'katex';
import type { CSSProperties } from 'react';

interface ExamPreviewProps {
  title: string;
  components: ExamComponent[];
  onOrderChange?: (components: ExamComponent[]) => void;
  studentMode?: boolean; // hides answers, shows blank spaces
}

function SortableItem({ component, renderComponent }: { component: ExamComponent; renderComponent: (c: ExamComponent) => ReactElement }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: component.id });
  const style: CSSProperties = { transform: CSS.Transform.toString(transform), transition, opacity: isDragging ? 0.5 : 1, position: 'relative' };
  return (
    <div ref={setNodeRef} style={style} {...attributes} className="mb-3">
      <div {...listeners} className="absolute -left-8 top-4 cursor-move text-gray-300 hover:text-gray-500 select-none">
        <GripVertical className="w-5 h-5" />
      </div>
      {renderComponent(component)}
    </div>
  );
}

function pts(n: number | undefined) {
  if (!n) return null;
  return <span className="text-xs font-semibold text-indigo-600 whitespace-nowrap ml-3">({n} pts)</span>;
}

export default function ExamPreview({ components, onOrderChange, studentMode = false }: ExamPreviewProps) {
  const [items, setItems] = useState(components);
  React.useEffect(() => { setItems(components); }, [components]);

  const handleDragEnd = (event: any) => {
    const { active, over } = event;
    if (active.id !== over?.id) {
      const oi = items.findIndex(i => i.id === active.id);
      const ni = items.findIndex(i => i.id === over.id);
      const newItems = arrayMove(items, oi, ni);
      setItems(newItems);
      if (onOrderChange) onOrderChange(newItems);
    }
  };

  const renderComponent = (component: ExamComponent): ReactElement => {
    const c = component as any;

    switch (component.type) {

      // ── Existing components ──────────────────────────────────────────────────

      case 'header':
        return (
          <div className="border-b-2 border-gray-800 pb-4 mb-6">
            <h1 className="text-xl font-bold text-center mb-3">{c.examTitle}</h1>
            <div className="flex justify-between text-sm">
              <div>
                <p><strong>Année:</strong> {c.academicYear}</p>
                <p><strong>Semestre:</strong> {c.semester}</p>
              </div>
              <div><p><strong>Durée:</strong> {c.duration}</p></div>
            </div>
            <div className="mt-3 flex flex-wrap gap-4 text-sm border-t pt-3">
              {c.studentFields?.name && <span>Nom: _________________</span>}
              {c.studentFields?.firstName && <span>Prénom: ______________</span>}
              {c.studentFields?.classGroup && <span>Classe: _______________</span>}
            </div>
            {c.noteBene?.trim() && (
              <div className="mt-3 border-2 border-red-500 rounded bg-red-50 p-2 flex items-center gap-2">
                <span className="text-red-600 font-bold">⚠️</span>
                <span className="font-bold text-red-700 text-sm">{c.noteBene}</span>
              </div>
            )}
          </div>
        );

      case 'exerciseHeader':
        return (
          <div className="mt-5 mb-3 bg-indigo-50 border-l-4 border-indigo-500 px-4 py-2 flex justify-between items-center rounded-r-lg">
            <h2 className="text-base font-bold text-indigo-900">Exercice {c.exerciseNumber}{c.title ? ` : ${c.title}` : ''}</h2>
            <span className="text-sm font-bold text-indigo-600">/ {c.points} pts</span>
          </div>
        );

      case 'text':
        return (
          <div className="mb-3 flex justify-between items-start">
            {c.latex ? <div className="flex-1 min-w-0"><LatexRenderer content={c.content} /></div>
              : <p className="flex-1 whitespace-pre-wrap break-words text-sm">{c.content}</p>}
            {pts(c.points)}
          </div>
        );

      case 'qcm':
        return (
          <div className="mb-4">
            <div className="flex justify-between items-start mb-2">
              {c.latex ? <div className="flex-1 font-semibold text-sm"><LatexRenderer content={c.question} /></div>
                : <p className="flex-1 font-semibold text-sm">{c.question}</p>}
              {pts(c.points)}
            </div>
            <div className={`ml-3 ${c.columns === 2 ? 'grid grid-cols-2 gap-1' : 'space-y-1'}`}>
              {c.options?.map((opt: any, i: number) => (
                <div key={opt.id} className="flex items-start gap-2 text-sm">
                  <span className="w-4 h-4 border border-gray-400 rounded-sm flex-shrink-0 mt-0.5" />
                  <span className="font-medium text-gray-500 flex-shrink-0">{String.fromCharCode(65+i)}.</span>
                  {opt.latex ? <div className="min-w-0"><LatexRenderer content={opt.text} /></div>
                    : <span className="break-words">{opt.text}</span>}
                </div>
              ))}
            </div>
          </div>
        );

      case 'trueFalse':
        return (
          <div className="mb-4">
            <div className="flex justify-between items-center mb-2">
              <p className="font-semibold text-sm">Vrai ou Faux</p>
              {pts(c.points)}
            </div>
            <table className="w-full border-collapse text-sm">
              <thead><tr className="bg-gray-50">
                <th className="border border-gray-300 p-1.5 text-left">Énoncé</th>
                <th className="border border-gray-300 p-1.5 text-center w-16">Vrai</th>
                <th className="border border-gray-300 p-1.5 text-center w-16">Faux</th>
              </tr></thead>
              <tbody>
                {c.statements?.map((stmt: any, i: number) => (
                  <tr key={stmt.id}>
                    <td className="border border-gray-300 p-1.5">{i+1}. {stmt.text}</td>
                    <td className="border border-gray-300 p-1.5 text-center">{c.displayStyle === 'circles' ? '○' : 'V'}</td>
                    <td className="border border-gray-300 p-1.5 text-center">{c.displayStyle === 'circles' ? '○' : 'F'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'fillInBlanks':
        return (
          <div className="mb-3 flex justify-between items-start">
            {c.latex
              ? <div className="flex-1"><LatexRenderer content={(c.content||'').replace(/\[([^\]]+)\]/g,'___________')} /></div>
              : <p className="flex-1 text-sm leading-loose">{(c.content||'').replace(/\[([^\]]+)\]/g,'___________')}</p>}
            {pts(c.points)}
          </div>
        );

      case 'writingArea':
        return (
          <div className="mb-4">
            <div className="flex justify-between items-center mb-1">
              <p className="text-xs text-gray-400 italic">Zone de rédaction ({c.lineCount} lignes)</p>
              {pts(c.points)}
            </div>
            <div className="space-y-0">
              {Array.from({ length: c.lineCount || 5 }).map((_, i) => (
                <div key={i} className={`h-7 border-b ${c.lineStyle === 'grid' ? 'border-gray-200' : 'border-gray-300'}`} />
              ))}
            </div>
          </div>
        );

      case 'table':
        return (
          <div className="mb-4">
            {c.points > 0 && <div className="text-right mb-1">{pts(c.points)}</div>}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-sm" style={{ tableLayout: 'fixed' }}>
                <thead><tr>
                  {(c.headers||[]).map((h: string, i: number) => (
                    <th key={i} className="border border-gray-400 p-2 bg-gray-100 font-semibold text-left">{h}</th>
                  ))}
                </tr></thead>
                <tbody>
                  {(c.data||[]).map((row: string[], ri: number) => (
                    <tr key={ri}>
                      {row.map((cell: string, ci: number) => (
                        <td key={ci} className="border border-gray-400 p-2">{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'image':
        return (
          <div className="mb-4 text-center">
            {c.imageUrl && <img src={c.imageUrl} alt={c.caption||''} className="max-w-full mx-auto border border-gray-200 rounded" style={{ width: c.width ? `${c.width}px` : 'auto' }} />}
            {c.caption && <p className="text-xs text-gray-500 mt-1 italic">{c.caption}</p>}
          </div>
        );

      case 'geometry': {
        const gW = Math.min((c.width||100)*2.5, 500);
        const gH = (c.height||100)*2.5;
        const grids: Record<string, string> = {
          millimeter: `<defs><pattern id="sg" width="3.78" height="3.78" patternUnits="userSpaceOnUse"><path d="M3.78 0L0 0 0 3.78" fill="none" stroke="#d1d5db" stroke-width="0.3"/></pattern><pattern id="grid" width="37.8" height="37.8" patternUnits="userSpaceOnUse"><rect width="37.8" height="37.8" fill="url(#sg)"/><path d="M37.8 0L0 0 0 37.8" fill="none" stroke="#9ca3af" stroke-width="0.5"/></pattern></defs><rect width="100%" height="100%" fill="url(#grid)"/>`,
          squares: `<defs><pattern id="sq" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0L0 0 0 20" fill="none" stroke="#d1d5db" stroke-width="0.5"/></pattern></defs><rect width="100%" height="100%" fill="url(#sq)"/>`,
          dots: `<defs><pattern id="dp" width="15" height="15" patternUnits="userSpaceOnUse"><circle cx="7.5" cy="7.5" r="1" fill="#94a3b8"/></pattern></defs><rect width="100%" height="100%" fill="url(#dp)"/>`,
          isometric: `<defs><pattern id="iso" width="28" height="48" patternUnits="userSpaceOnUse"><path d="M14 0L0 24L14 48L28 24Z" fill="none" stroke="#d1d5db" stroke-width="0.5"/></pattern></defs><rect width="100%" height="100%" fill="url(#iso)"/>`,
        };
        return (
          <div className="mb-4">
            {c.instructions && <p className="text-sm italic text-gray-600 mb-2">{c.instructions}</p>}
            <div className="flex justify-between items-center mb-1">{c.points > 0 && pts(c.points)}</div>
            <svg width={gW} height={gH} className="border border-gray-400 bg-white" dangerouslySetInnerHTML={{ __html: grids[c.gridType] || grids.squares }} />
          </div>
        );
      }

      case 'timeline': {
        const events = c.events || [];
        const tlW = 500; const spacing = events.length > 1 ? tlW / (events.length + 1) : tlW / 2;
        return (
          <div className="mb-4">
            {c.title && <p className="font-semibold text-sm mb-2">{c.title}</p>}
            <svg width="100%" viewBox={`0 0 ${tlW+40} 130`} className="overflow-visible">
              <line x1="20" y1="65" x2={tlW+20} y2="65" stroke="#6366f1" strokeWidth="2.5" />
              <polygon points={`${tlW+20},65 ${tlW+10},60 ${tlW+10},70`} fill="#6366f1" />
              {events.map((ev: any, i: number) => {
                const x = 20 + (i+1)*spacing;
                const top = i%2===0;
                return (
                  <g key={ev.id}>
                    <line x1={x} y1="65" x2={x} y2={top?42:88} stroke="#6366f1" strokeWidth="1.5" />
                    <circle cx={x} cy="65" r="5" fill="#6366f1" />
                    <text x={x} y={top?35:102} textAnchor="middle" fontSize="11" fill="#374151">{ev.showDate ? ev.date : '____'}</text>
                    <text x={x} y={top?22:115} textAnchor="middle" fontSize="10" fill="#6b7280">{ev.showLabel ? ev.label : '________'}</text>
                  </g>
                );
              })}
            </svg>
          </div>
        );
      }

      case 'matching': {
        const left = c.leftColumn || [];
        const shuffled = c.shuffleRight ? [...(c.rightColumn||[])].sort(()=>Math.random()-0.5) : (c.rightColumn||[]);
        return (
          <div className="mb-4">
            {c.title && <p className="font-semibold text-sm mb-2">{c.title}</p>}
            {c.points > 0 && <div className="text-right mb-1">{pts(c.points)}</div>}
            <table className="w-full border-collapse text-sm">
              <thead><tr className="bg-gray-50">
                <th className="border border-gray-300 p-2 text-left">Colonne A</th>
                <th className="border border-gray-300 p-2 text-center w-16">Rép.</th>
                <th className="border border-gray-300 p-2 text-left">Colonne B</th>
              </tr></thead>
              <tbody>
                {left.map((item: any, i: number) => (
                  <tr key={item.id}>
                    <td className="border border-gray-300 p-2"><strong>{i+1}.</strong> {item.text}</td>
                    <td className="border border-gray-300 p-2 text-center text-gray-400">____</td>
                    <td className="border border-gray-300 p-2"><strong>{String.fromCharCode(65+i)}.</strong> {(shuffled[i] as any)?.text||''}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      case 'pageBreak':
        return (
          <div className="my-4 flex items-center gap-2">
            <div className="flex-1 border-t-2 border-dashed border-orange-300" />
            <span className="text-xs text-orange-400 font-medium px-2">✂ Saut de page</span>
            <div className="flex-1 border-t-2 border-dashed border-orange-300" />
          </div>
        );

      // ── New components ─────────────────────────────────────────────────────

      case 'wordBank':
        return (
          <div className="mb-4 border-2 border-green-300 rounded-lg p-3 bg-green-50">
            {c.instruction && <p className="text-xs italic text-green-800 mb-2">{c.instruction}</p>}
            <div className="flex flex-wrap gap-2">
              {(c.words||[]).filter(Boolean).map((w: string, i: number) => (
                <span key={i} className="border border-green-500 rounded-full px-3 py-0.5 text-sm bg-white text-green-800">{w}</span>
              ))}
            </div>
            {c.points > 0 && <div className="text-right mt-1">{pts(c.points)}</div>}
          </div>
        );

      case 'shortAnswer':
        return (
          <div className="mb-4">
            <div className="flex justify-between items-start mb-2">
              {c.latex ? <div className="flex-1 font-semibold text-sm"><LatexRenderer content={c.question} /></div>
                : <p className="flex-1 font-semibold text-sm">{c.question}</p>}
              {pts(c.points)}
            </div>
            {Array.from({ length: c.lineCount||2 }).map((_,i) => (
              <div key={i} className="border-b border-gray-400 h-8 mb-1" />
            ))}
          </div>
        );

      case 'numberedList': {
        const getPrefix = (i: number) => {
          if (c.style==='alpha') return `${String.fromCharCode(97+i)}.`;
          if (c.style==='roman') return ['i.','ii.','iii.','iv.','v.','vi.','vii.','viii.','ix.','x.'][i]||`${i+1}.`;
          return `${i+1}.`;
        };
        return (
          <div className="mb-4">
            {c.title && <p className="font-semibold text-sm mb-1">{c.title}</p>}
            {(c.items||[]).map((item: string, i: number) => (
              <div key={i} className="flex gap-2 text-sm mb-1">
                <span className="font-mono text-gray-500 w-6 flex-shrink-0">{getPrefix(i)}</span>
                <span>{item}</span>
              </div>
            ))}
            {c.points > 0 && <div className="text-right">{pts(c.points)}</div>}
          </div>
        );
      }

      case 'readingPassage': {
        const lines = (c.content||'').split('\n');
        return (
          <div className="mb-4 border-2 border-teal-300 rounded-lg p-4 bg-teal-50">
            {c.title && <p className="font-bold text-center underline mb-3 text-sm">{c.title}</p>}
            <div className="flex gap-3">
              {c.lineNumbering && (
                <div className="text-xs text-gray-400 leading-7 select-none min-w-[20px] text-right">
                  {lines.map((_: any, i: number) => <div key={i}>{i+1}</div>)}
                </div>
              )}
              <p className="text-sm leading-7 whitespace-pre-wrap font-serif flex-1">{c.content}</p>
            </div>
            {c.source && <p className="text-right text-xs text-gray-500 mt-2 italic">{c.source}</p>}
          </div>
        );
      }

      case 'mathFormula': {
        let rendered = c.formula||'';
        try { rendered = katex.renderToString(c.formula||'', { displayMode: true, throwOnError: false, output: 'html' }); } catch {}
        return (
          <div className="mb-4 text-center py-4 px-6 bg-purple-50 border border-purple-200 rounded-lg">
            {c.points > 0 && <div className="text-right mb-1">{pts(c.points)}</div>}
            <div dangerouslySetInnerHTML={{ __html: rendered }} />
            {c.caption && <p className="text-xs text-gray-500 mt-2 italic">{c.caption}</p>}
          </div>
        );
      }

      case 'graphAxes': {
        const gW=320; const gH=240; const pad=40;
        const xMin=c.xMin??-5; const xMax=c.xMax??5;
        const yMin=c.yMin??-5; const yMax=c.yMax??5;
        const xRange=xMax-xMin; const yRange=yMax-yMin;
        const toX=(x:number)=>pad+((x-xMin)/xRange)*(gW-2*pad);
        const toY=(y:number)=>gH-pad-((y-yMin)/yRange)*(gH-2*pad);
        const step=c.gridStep||1;
        const gridLines: ReactElement[] = [];
        for(let x=Math.ceil(xMin/step)*step;x<=xMax;x+=step){
          gridLines.push(<line key={`gx${x}`} x1={toX(x)} y1={pad} x2={toX(x)} y2={gH-pad} stroke="#e5e7eb" strokeWidth="0.5"/>);
          if(Math.abs(x)>0.001) gridLines.push(<text key={`tx${x}`} x={toX(x)} y={toY(0)+16} textAnchor="middle" fontSize="9" fill="#9ca3af">{x}</text>);
        }
        for(let y=Math.ceil(yMin/step)*step;y<=yMax;y+=step){
          gridLines.push(<line key={`gy${y}`} x1={pad} y1={toY(y)} x2={gW-pad} y2={toY(y)} stroke="#e5e7eb" strokeWidth="0.5"/>);
          if(Math.abs(y)>0.001) gridLines.push(<text key={`ty${y}`} x={toX(0)-6} y={toY(y)+4} textAnchor="end" fontSize="9" fill="#9ca3af">{y}</text>);
        }
        return (
          <div className="mb-4">
            {c.instructions && <p className="text-sm italic text-gray-600 mb-2">{c.instructions}</p>}
            {c.points > 0 && <div className="text-right mb-1">{pts(c.points)}</div>}
            <svg width={gW} height={gH} className="border border-gray-300 bg-white rounded">
              <defs><marker id="arr" markerWidth="8" markerHeight="8" refX="6" refY="3" orient="auto"><path d="M0,0 L0,6 L9,3 z" fill="#374151"/></marker></defs>
              {gridLines}
              <line x1={toX(xMin)} y1={toY(0)} x2={toX(xMax)} y2={toY(0)} stroke="#374151" strokeWidth="1.5" markerEnd="url(#arr)"/>
              <line x1={toX(0)} y1={toY(yMin)} x2={toX(0)} y2={toY(yMax)} stroke="#374151" strokeWidth="1.5" markerEnd="url(#arr)"/>
              <text x={toX(xMax)+8} y={toY(0)+4} fontSize="11" fill="#374151" fontWeight="bold">{c.xLabel||'x'}</text>
              <text x={toX(0)} y={toY(yMax)-8} fontSize="11" fill="#374151" fontWeight="bold" textAnchor="middle">{c.yLabel||'y'}</text>
              <text x={toX(0)-8} y={toY(0)+14} fontSize="9" fill="#9ca3af" textAnchor="middle">0</text>
            </svg>
          </div>
        );
      }

      case 'ordering': {
        const shuffled = [...(c.items||[])].sort(()=>Math.random()-0.5);
        return (
          <div className="mb-4">
            {c.question && <p className="font-semibold text-sm mb-2">{c.question}</p>}
            {c.points > 0 && <div className="text-right mb-1">{pts(c.points)}</div>}
            <table className="w-full border-collapse text-sm">
              <thead><tr className="bg-gray-50">
                <th className="border border-gray-300 p-2 text-center w-12">N°</th>
                <th className="border border-gray-300 p-2 text-left">Élément</th>
              </tr></thead>
              <tbody>
                {shuffled.map((item:any,i:number)=>(
                  <tr key={i}>
                    <td className="border border-gray-300 p-2 text-center text-gray-400">____</td>
                    <td className="border border-gray-300 p-2">{item.text}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }

      case 'audio':
        return (
          <div className="mb-4 border-2 border-sky-300 rounded-xl p-4 bg-sky-50 flex items-center gap-4">
            <div className="w-12 h-12 bg-sky-200 rounded-full flex items-center justify-center flex-shrink-0">
              <Volume2 className="w-6 h-6 text-sky-700" />
            </div>
            <div className="flex-1">
              <p className="font-semibold text-sm text-sky-900">{c.audioLabel||'Document audio'}</p>
              <p className="text-xs text-sky-600">{c.listensAllowed===0?'Écoutes illimitées':`${c.listensAllowed} écoute(s) autorisée(s)`}</p>
              <p className="text-xs text-gray-600 italic mt-1">{c.instruction}</p>
            </div>
            {c.points > 0 && pts(c.points)}
          </div>
        );

      case 'qrCode':
        return (
          <div className="mb-4 text-center">
            <div className="inline-block border-2 border-gray-300 rounded-lg p-4 bg-white">
              <QrCode className="w-16 h-16 text-gray-400 mx-auto mb-2" />
              {c.url && <p className="text-xs text-gray-500 break-all max-w-[200px] mx-auto">{c.url}</p>}
            </div>
            {c.caption && <p className="text-xs text-gray-500 mt-1 italic">{c.caption}</p>}
          </div>
        );

      case 'rubric':
        return (
          <div className="mb-4">
            {c.title && <p className="font-semibold text-sm mb-2">{c.title}</p>}
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-xs">
                <thead><tr className="bg-rose-50">
                  <th className="border border-gray-300 p-2 text-left min-w-[120px]">Critère</th>
                  <th className="border border-gray-300 p-2 text-center w-14">/Pts</th>
                  {(c.levels||[]).map((l:string,i:number)=><th key={i} className="border border-gray-300 p-2 text-center min-w-[80px]">{l}</th>)}
                </tr></thead>
                <tbody>
                  {(c.criteria||[]).map((cr:any)=>(
                    <tr key={cr.id}>
                      <td className="border border-gray-300 p-2 font-semibold">{cr.label}</td>
                      <td className="border border-gray-300 p-2 text-center">{cr.maxPoints}</td>
                      {(c.levels||[]).map((_:any,li:number)=><td key={li} className="border border-gray-300 p-2 text-xs text-gray-600">{cr.descriptors?.[li]||''}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );

      case 'scratchpad': {
        const bgStyle = c.gridStyle==='dots'
          ? 'radial-gradient(circle,#94a3b8 1px,transparent 1px) 0 0/20px 20px'
          : c.gridStyle==='squares'
          ? 'repeating-linear-gradient(0deg,transparent,transparent 19px,#e2e8f0 19px,#e2e8f0 20px),repeating-linear-gradient(90deg,transparent,transparent 19px,#e2e8f0 19px,#e2e8f0 20px)'
          : 'none';
        return (
          <div className="mb-4 border-2 border-dashed border-slate-300 rounded-lg p-3" style={{ minHeight: Math.min(c.height||160,120), background: bgStyle }}>
            <p className="text-xs text-slate-400 italic">{c.label||'Espace de calcul'}</p>
          </div>
        );
      }

      case 'conditionalSection':
        return (
          <div className="mb-4 border-2 border-fuchsia-400 rounded-xl p-4 bg-fuchsia-50">
            <p className="font-bold text-center text-fuchsia-800 mb-3 text-sm">{c.instruction}</p>
            <div className="flex items-center gap-3">
              <div className="flex-1 border border-fuchsia-300 rounded-lg p-3 text-center bg-white">
                <p className="font-bold text-sm">{c.leftTitle||'Sujet A'}</p>
                <p className="text-xs text-gray-500">/{c.leftPoints} pts</p>
              </div>
              <div className="w-10 h-10 border-2 border-fuchsia-500 rounded-full flex items-center justify-center font-black text-fuchsia-700 text-xs flex-shrink-0">{c.separator}</div>
              <div className="flex-1 border border-fuchsia-300 rounded-lg p-3 text-center bg-white">
                <p className="font-bold text-sm">{c.rightTitle||'Sujet B'}</p>
                <p className="text-xs text-gray-500">/{c.rightPoints} pts</p>
              </div>
            </div>
          </div>
        );

      case 'selfAssessment':
        return (
          <div className="mb-4">
            {c.title && <p className="font-semibold text-sm mb-2">{c.title}</p>}
            <table className="w-full border-collapse text-xs">
              <thead><tr className="bg-cyan-50">
                <th className="border border-gray-300 p-2 text-left">Je suis capable de...</th>
                {(c.levels||[]).map((l:string,i:number)=><th key={i} className="border border-gray-300 p-2 text-center">{l}</th>)}
              </tr></thead>
              <tbody>
                {(c.criteria||[]).map((cr:any)=>(
                  <tr key={cr.id}>
                    <td className="border border-gray-300 p-2">{cr.label}</td>
                    {(c.levels||[]).map((_:any,li:number)=><td key={li} className="border border-gray-300 p-2 text-center text-gray-400">○</td>)}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );

      case 'dictation':
        return (
          <div className="mb-4">
            <div className="flex justify-between items-center mb-2">
              <div className="flex items-center gap-2">
                <span className="text-base">🎤</span>
                <p className="font-semibold text-sm italic">{c.instruction}</p>
              </div>
              {pts(c.points)}
            </div>
            {Array.from({ length: Math.min(c.lineCount||10, 8) }).map((_,i)=>(
              <div key={i} className="border-b border-gray-300 h-8 mb-0.5" />
            ))}
            {(c.lineCount||10) > 8 && <p className="text-xs text-gray-400 mt-1">+ {(c.lineCount||10)-8} lignes supplémentaires</p>}
          </div>
        );

      default:
        return <div className="text-xs text-gray-300 italic p-2">Composant: {(component as any).type}</div>;
    }
  };

  return (
    <div className="bg-white p-8 shadow-lg rounded-lg max-w-4xl mx-auto overflow-hidden">
      <DndContext collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={items.map(i => i.id)} strategy={verticalListSortingStrategy}>
          <div className="prose max-w-none relative overflow-hidden w-full">
            {items.map((component) => (
              <SortableItem key={component.id} component={component} renderComponent={renderComponent} />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
