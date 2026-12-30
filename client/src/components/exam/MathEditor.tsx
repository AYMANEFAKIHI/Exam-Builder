import { useState, useRef } from 'react';
import katex from 'katex';

interface Props {
  value: string;
  onChange: (latex: string) => void;
  placeholder?: string;
}

// Common math symbols palette
const SYMBOLS = [
  // Fractions & roots
  { label: '½', insert: '\\frac{a}{b}', display: '\\frac{a}{b}' },
  { label: '√', insert: '\\sqrt{x}', display: '\\sqrt{x}' },
  { label: '∛', insert: '\\sqrt[3]{x}', display: '\\sqrt[3]{x}' },
  { label: 'xⁿ', insert: 'x^{n}', display: 'x^{n}' },
  { label: 'xₙ', insert: 'x_{n}', display: 'x_{n}' },
  // Integrals & sums
  { label: '∫', insert: '\\int_{a}^{b}', display: '\\int_{a}^{b}' },
  { label: '∑', insert: '\\sum_{i=1}^{n}', display: '\\sum_{i=1}^{n}' },
  { label: '∏', insert: '\\prod_{i=1}^{n}', display: '\\prod_{i=1}^{n}' },
  { label: 'lim', insert: '\\lim_{x \\to \\infty}', display: '\\lim_{x \\to \\infty}' },
  // Greek
  { label: 'α', insert: '\\alpha', display: '\\alpha' },
  { label: 'β', insert: '\\beta', display: '\\beta' },
  { label: 'γ', insert: '\\gamma', display: '\\gamma' },
  { label: 'δ', insert: '\\delta', display: '\\delta' },
  { label: 'π', insert: '\\pi', display: '\\pi' },
  { label: 'θ', insert: '\\theta', display: '\\theta' },
  { label: 'λ', insert: '\\lambda', display: '\\lambda' },
  { label: 'μ', insert: '\\mu', display: '\\mu' },
  { label: 'σ', insert: '\\sigma', display: '\\sigma' },
  { label: 'Ω', insert: '\\Omega', display: '\\Omega' },
  // Logic & sets
  { label: '∈', insert: '\\in', display: '\\in' },
  { label: '∉', insert: '\\notin', display: '\\notin' },
  { label: '⊂', insert: '\\subset', display: '\\subset' },
  { label: '∪', insert: '\\cup', display: '\\cup' },
  { label: '∩', insert: '\\cap', display: '\\cap' },
  { label: '∀', insert: '\\forall', display: '\\forall' },
  { label: '∃', insert: '\\exists', display: '\\exists' },
  { label: '→', insert: '\\rightarrow', display: '\\rightarrow' },
  { label: '⟺', insert: '\\Leftrightarrow', display: '\\Leftrightarrow' },
  // Comparison
  { label: '≤', insert: '\\leq', display: '\\leq' },
  { label: '≥', insert: '\\geq', display: '\\geq' },
  { label: '≠', insert: '\\neq', display: '\\neq' },
  { label: '≈', insert: '\\approx', display: '\\approx' },
  { label: '∞', insert: '\\infty', display: '\\infty' },
  // Vectors & matrices
  { label: 'vec', insert: '\\vec{v}', display: '\\vec{v}' },
  { label: '|x|', insert: '|x|', display: '|x|' },
  { label: '‖v‖', insert: '\\|v\\|', display: '\\|v\\|' },
  { label: 'mat', insert: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}', display: '\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}' },
  // Trig
  { label: 'sin', insert: '\\sin(x)', display: '\\sin(x)' },
  { label: 'cos', insert: '\\cos(x)', display: '\\cos(x)' },
  { label: 'tan', insert: '\\tan(x)', display: '\\tan(x)' },
  { label: 'log', insert: '\\log_{a}(x)', display: '\\log_{a}(x)' },
  { label: 'ln', insert: '\\ln(x)', display: '\\ln(x)' },
];

function renderKatex(latex: string): string {
  if (!latex) return '';
  try {
    return katex.renderToString(latex, { throwOnError: false, output: 'html', displayMode: true });
  } catch {
    return `<span style="color:red;font-size:12px;">Erreur LaTeX</span>`;
  }
}

export default function MathEditor({ value, onChange, placeholder = '\\frac{a}{b}' }: Props) {
  const [showPalette, setShowPalette] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const insertAtCursor = (text: string) => {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const newVal = value.slice(0, start) + text + value.slice(end);
    onChange(newVal);
    // Restore cursor after React re-render
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(start + text.length, start + text.length);
    });
  };

  const preview = renderKatex(value);

  return (
    <div className="border border-gray-300 dark:border-slate-600 rounded-lg overflow-hidden">
      {/* Symbol palette toggle */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-gray-50 dark:bg-slate-800 border-b border-gray-200 dark:border-slate-700">
        <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">Éditeur LaTeX</span>
        <button
          type="button"
          onClick={() => setShowPalette(!showPalette)}
          className="text-xs text-violet-600 hover:text-violet-800 font-medium"
        >
          {showPalette ? 'Masquer symboles' : '∑ Insérer symbole'}
        </button>
      </div>

      {/* Symbol palette */}
      {showPalette && (
        <div className="p-2 bg-white dark:bg-slate-900 border-b border-gray-200 dark:border-slate-700 max-h-32 overflow-y-auto">
          <div className="flex flex-wrap gap-1">
            {SYMBOLS.map((sym, i) => (
              <button
                key={i}
                type="button"
                onClick={() => insertAtCursor(sym.insert)}
                title={sym.insert}
                className="px-2 py-1 bg-gray-100 dark:bg-slate-700 hover:bg-violet-100 dark:hover:bg-violet-900/30 rounded text-sm transition border border-gray-200 dark:border-slate-600 text-gray-800 dark:text-gray-200"
              >
                {sym.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* LaTeX textarea */}
      <textarea
        ref={textareaRef}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        rows={3}
        className="w-full px-3 py-2 font-mono text-sm bg-white dark:bg-slate-900 dark:text-white resize-none focus:outline-none focus:ring-2 focus:ring-violet-500 border-b border-gray-200 dark:border-slate-700"
      />

      {/* Live preview */}
      <div className="px-3 py-2 bg-gray-50 dark:bg-slate-800 min-h-[48px]">
        <span className="text-xs text-gray-400 block mb-1">Aperçu :</span>
        {value ? (
          <div
            className="overflow-x-auto"
            dangerouslySetInnerHTML={{ __html: preview }}
          />
        ) : (
          <span className="text-gray-300 dark:text-gray-600 text-sm italic">Tapez du LaTeX ci-dessus...</span>
        )}
      </div>
    </div>
  );
}
