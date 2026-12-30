import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { BarChart2, Plus, Trash2, Download, ArrowLeft, TrendingUp, Users, Award, AlertTriangle } from 'lucide-react';
import api from '../lib/api';
import { toast } from 'react-toastify';

interface StudentScore {
  id: string;
  name: string;
  score: number;
}

export default function ExamStatsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [examTitle, setExamTitle] = useState('');
  const [totalPoints, setTotalPoints] = useState(0);
  const [students, setStudents] = useState<StudentScore[]>([]);
  const [newName, setNewName] = useState('');
  const [newScore, setNewScore] = useState('');
  const [saving, setSaving] = useState(false);
  const saveTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Load exam + scores from API ───────────────────────────────────────────
  useEffect(() => {
    if (!id) return;
    // Load exam info
    api.get(`/api/exams/${id}`).then(r => {
      const exam = r.data.data;
      setExamTitle(exam.title);
      setTotalPoints(exam.totalPoints || exam.total_points || 0);
    }).catch(() => toast.error("Impossible de charger l'examen"));

    // Load saved scores from DB
    api.get(`/api/exams/${id}/scores`).then(r => {
      const rows = r.data.data || [];
      setStudents(rows.map((row: any) => ({
        id: row.id,
        name: row.student_name,
        score: parseFloat(row.score),
      })));
    }).catch(() => {
      // Fallback: try localStorage for backwards compatibility
      const saved = localStorage.getItem(`exam_stats_${id}`);
      if (saved) {
        try { setStudents(JSON.parse(saved)); } catch { /* ignore */ }
      }
    });
  }, [id]);

  // ── Auto-save scores to DB whenever students change ───────────────────────
  useEffect(() => {
    if (!id || students.length === 0) return;
    if (saveTimeout.current) clearTimeout(saveTimeout.current);
    saveTimeout.current = setTimeout(async () => {
      setSaving(true);
      try {
        await api.post(`/api/exams/${id}/scores`, {
          students: students.map(s => ({ name: s.name, score: s.score })),
        });
        // Also keep localStorage as backup
        localStorage.setItem(`exam_stats_${id}`, JSON.stringify(students));
      } catch {
        // Silent fail — data still in localStorage
      } finally {
        setSaving(false);
      }
    }, 1000);
    return () => { if (saveTimeout.current) clearTimeout(saveTimeout.current); };
  }, [students, id]);

  // ── Add / remove / edit ───────────────────────────────────────────────────
  const addStudent = () => {
    const n = newName.trim();
    const s = parseFloat(newScore);
    if (!n || isNaN(s) || s < 0 || s > totalPoints) {
      toast.error(`Entrez un nom et une note valide (0–${totalPoints})`);
      return;
    }
    setStudents(prev => [...prev, { id: Date.now().toString(), name: n, score: s }]);
    setNewName('');
    setNewScore('');
  };

  const removeStudent = (sid: string) => setStudents(prev => prev.filter(s => s.id !== sid));

  const updateScore = (sid: string, score: number) =>
    setStudents(prev => prev.map(s => s.id === sid ? { ...s, score: Math.max(0, Math.min(totalPoints, score)) } : s));

  // ── Statistics ────────────────────────────────────────────────────────────
  const scores = students.map(s => s.score);
  const avg = scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : 0;
  const maxScore = scores.length ? Math.max(...scores) : 0;
  const minScore = scores.length ? Math.min(...scores) : 0;
  const passing = students.filter(s => s.score >= totalPoints * 0.5).length;
  const passingRate = students.length ? (passing / students.length) * 100 : 0;
  const barMax = scores.length ? Math.max(...scores, 1) : totalPoints;

  // ── Export CSV ────────────────────────────────────────────────────────────
  const exportCSV = () => {
    const rows = [
      ['Nom', 'Note', `Total`, '% Score'],
      ...students.sort((a, b) => b.score - a.score)
        .map(s => [s.name, s.score, totalPoints, ((s.score / totalPoints) * 100).toFixed(1) + '%']),
      [],
      ['Moyenne', avg.toFixed(2), totalPoints, ((avg / totalPoints) * 100).toFixed(1) + '%'],
      ['Max', maxScore, totalPoints, ((maxScore / totalPoints) * 100).toFixed(1) + '%'],
      ['Min', minScore, totalPoints, ((minScore / totalPoints) * 100).toFixed(1) + '%'],
      ['Taux de réussite', '', '', passingRate.toFixed(1) + '%'],
    ];
    const csv = rows.map(r => r.join(',')).join('\n');
    const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `${examTitle}_stats.csv`; a.click();
    URL.revokeObjectURL(url);
    toast.success('Export CSV téléchargé !');
  };

  return (
    <div className="max-w-5xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <button onClick={() => navigate(`/exam/${id}`)} className="p-2 hover:bg-gray-100 dark:hover:bg-slate-700 rounded-lg transition">
          <ArrowLeft className="w-5 h-5 text-gray-600 dark:text-gray-400" />
        </button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            Statistiques
            {saving && <span className="text-xs text-gray-400 font-normal">Sauvegarde...</span>}
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">{examTitle} · Total : {totalPoints} pts</p>
        </div>
        <button onClick={exportCSV} disabled={students.length === 0}
          className="btn btn-secondary flex items-center gap-2 disabled:opacity-40">
          <Download className="w-4 h-4" /> Export CSV
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Left: Input + student list */}
        <div className="lg:col-span-1 space-y-4">
          <div className="card dark:bg-slate-800">
            <h3 className="font-semibold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
              <Users className="w-4 h-4" /> Saisir les notes
            </h3>
            <div className="space-y-2 mb-3">
              <input value={newName} onChange={e => setNewName(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && addStudent()}
                placeholder="Nom de l'étudiant..."
                className="input w-full text-sm" />
              <div className="flex gap-2">
                <input type="number" value={newScore} onChange={e => setNewScore(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && addStudent()}
                  placeholder={`Note / ${totalPoints}`} min={0} max={totalPoints} step={0.5}
                  className="input flex-1 text-sm" />
                <button onClick={addStudent} className="btn btn-primary px-3">
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="space-y-1.5 max-h-72 overflow-y-auto">
              {students.length === 0 && (
                <p className="text-xs text-gray-400 text-center py-4">Aucun étudiant encore</p>
              )}
              {[...students].sort((a, b) => b.score - a.score).map(s => (
                <div key={s.id} className="flex items-center gap-2 bg-gray-50 dark:bg-slate-700 rounded-lg px-3 py-1.5">
                  <span className="text-sm flex-1 font-medium truncate dark:text-white">{s.name}</span>
                  <input type="number" value={s.score}
                    onChange={e => updateScore(s.id, parseFloat(e.target.value))}
                    className="w-16 text-xs border rounded px-2 py-1 text-center dark:bg-slate-600 dark:text-white dark:border-slate-500"
                    min={0} max={totalPoints} step={0.5} />
                  <span className="text-xs text-gray-400">/{totalPoints}</span>
                  <button onClick={() => removeStudent(s.id)} className="text-red-400 hover:text-red-600 p-0.5">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right: Stats */}
        <div className="lg:col-span-2 space-y-4">

          {/* KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Moyenne', value: students.length ? avg.toFixed(2) : '—', sub: `/ ${totalPoints}`, icon: TrendingUp, color: 'text-blue-600' },
              { label: 'Meilleure note', value: students.length ? maxScore : '—', sub: `/ ${totalPoints}`, icon: Award, color: 'text-green-600' },
              { label: 'Note la + basse', value: students.length ? minScore : '—', sub: `/ ${totalPoints}`, icon: AlertTriangle, color: 'text-orange-600' },
              { label: 'Taux de réussite', value: students.length ? `${passingRate.toFixed(0)}%` : '—', sub: `${passing}/${students.length}`, icon: Users, color: 'text-violet-600' },
            ].map((kpi, i) => (
              <div key={i} className="card dark:bg-slate-800 text-center">
                <kpi.icon className={`w-5 h-5 ${kpi.color} mx-auto mb-1`} />
                <p className={`text-2xl font-black ${kpi.color}`}>{kpi.value}</p>
                <p className="text-xs font-semibold text-gray-700 dark:text-gray-300">{kpi.label}</p>
                <p className="text-xs text-gray-400">{kpi.sub}</p>
              </div>
            ))}
          </div>

          {/* Bar chart */}
          {students.length > 0 && (
            <div className="card dark:bg-slate-800">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <BarChart2 className="w-4 h-4" /> Notes par étudiant
              </h3>
              <div className="flex items-end gap-1.5 h-32 overflow-x-auto pb-2">
                {[...students].sort((a, b) => b.score - a.score).map(s => {
                  const pct = totalPoints > 0 ? (s.score / totalPoints) * 100 : 0;
                  const color = pct >= 80 ? '#22c55e' : pct >= 60 ? '#eab308' : pct >= 50 ? '#f97316' : '#ef4444';
                  return (
                    <div key={s.id} className="flex flex-col items-center gap-1 flex-shrink-0" style={{ minWidth: 32 }}>
                      <span className="text-[9px] text-gray-500 dark:text-gray-400">{s.score}</span>
                      <div className="w-6 rounded-t transition-all" style={{ height: `${(s.score / barMax) * 100}px`, backgroundColor: color }}
                        title={`${s.name}: ${s.score}/${totalPoints}`} />
                      <span className="text-[8px] text-gray-400 truncate w-8 text-center">{s.name.split(' ')[0]}</span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-2 flex items-center gap-2">
                <div className="w-6 h-0.5 border-t-2 border-dashed border-blue-400" />
                <span className="text-xs text-blue-600 dark:text-blue-400">Moyenne : {avg.toFixed(2)} / {totalPoints}</span>
              </div>
            </div>
          )}

          {/* Grade distribution */}
          {students.length > 0 && (
            <div className="card dark:bg-slate-800">
              <h3 className="font-semibold text-gray-900 dark:text-white mb-3">Répartition des notes</h3>
              <div className="space-y-2">
                {[
                  { label: '≥ 80%',  minP: 0.8, maxP: 2,   color: '#22c55e' },
                  { label: '70–79%', minP: 0.7, maxP: 0.8, color: '#84cc16' },
                  { label: '60–69%', minP: 0.6, maxP: 0.7, color: '#eab308' },
                  { label: '50–59%', minP: 0.5, maxP: 0.6, color: '#f97316' },
                  { label: '< 50%',  minP: 0,   maxP: 0.5, color: '#ef4444' },
                ].map(g => {
                  const count = students.filter(s => s.score >= totalPoints * g.minP && s.score < totalPoints * g.maxP).length;
                  const pct = students.length > 0 ? (count / students.length) * 100 : 0;
                  return (
                    <div key={g.label} className="flex items-center gap-3">
                      <span className="text-xs font-medium text-gray-600 dark:text-gray-400 w-16">{g.label}</span>
                      <div className="flex-1 h-5 bg-gray-100 dark:bg-slate-700 rounded-full overflow-hidden">
                        <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, backgroundColor: g.color }} />
                      </div>
                      <span className="text-xs font-semibold text-gray-700 dark:text-gray-300 w-20 text-right">
                        {count} étudiant{count > 1 ? 's' : ''} ({pct.toFixed(0)}%)
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {students.length === 0 && (
            <div className="card dark:bg-slate-800 text-center py-12">
              <BarChart2 className="w-16 h-16 text-gray-200 dark:text-slate-600 mx-auto mb-4" />
              <p className="text-gray-500 dark:text-gray-400 font-medium">Ajoutez des notes pour voir les statistiques</p>
              <p className="text-xs text-gray-400 mt-1">Entrez le nom et la note de chaque étudiant à gauche</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
