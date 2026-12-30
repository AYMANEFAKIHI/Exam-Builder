import { useState, useEffect } from 'react';
import { Link2, Trash2, RotateCcw, Clock, Copy, Check, X, Plus, Tag } from 'lucide-react';
import api from '../../lib/api';
import { toast } from 'react-toastify';

interface Version { id: string; label: string; created_at: string; }

interface Props {
  examId: string;
  examTitle: string;
  onRestoreVersion: () => void; // re-fetch exam after restore
}

export default function ShareVersionPanel({ examId, examTitle, onRestoreVersion }: Props) {
  const [tab, setTab] = useState<'share' | 'versions'>('share');

  // Share
  const [shareToken, setShareToken] = useState<string | null>(null);
  const [shareLoading, setShareLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  // Versions
  const [versions, setVersions] = useState<Version[]>([]);
  const [versionsLoading, setVersionsLoading] = useState(false);
  const [newLabel, setNewLabel] = useState('');
  const [savingVersion, setSavingVersion] = useState(false);

  const shareUrl = shareToken
    ? `${window.location.origin}/shared/${shareToken}`
    : null;

  // Load existing share token on mount
  useEffect(() => {
    api.get(`/api/exams/${examId}`).then(r => {
      const token = r.data.data?.share_token || r.data.data?.shareToken || null;
      if (token) setShareToken(token);
    }).catch(() => {});
  }, [examId]);

  // ── Share ──────────────────────────────────────────────────────────────────
  const generateShareLink = async () => {
    setShareLoading(true);
    try {
      const { data } = await api.post(`/api/exams/${examId}/share`);
      setShareToken(data.data.shareToken);
    } catch {
      toast.error('Impossible de générer le lien');
    } finally {
      setShareLoading(false);
    }
  };

  const revokeShareLink = async () => {
    if (!confirm('Révoquer le lien ? Toute personne ayant le lien ne pourra plus y accéder.')) return;
    setShareLoading(true);
    try {
      await api.delete(`/api/exams/${examId}/share`);
      setShareToken(null);
      toast.success('Lien révoqué');
    } catch {
      toast.error('Erreur');
    } finally {
      setShareLoading(false);
    }
  };

  const copyLink = () => {
    if (!shareUrl) return;
    navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
    toast.success('Lien copié !');
  };

  // ── Versions ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (tab === 'versions') fetchVersions();
  }, [tab]);

  const fetchVersions = async () => {
    setVersionsLoading(true);
    try {
      const { data } = await api.get(`/api/exams/${examId}/versions`);
      setVersions(data.data || []);
    } catch {
      toast.error('Impossible de charger les versions');
    } finally {
      setVersionsLoading(false);
    }
  };

  const saveVersion = async () => {
    setSavingVersion(true);
    try {
      const label = newLabel.trim() || `Version du ${new Date().toLocaleDateString('fr-FR')}`;
      await api.post(`/api/exams/${examId}/versions`, { label });
      setNewLabel('');
      toast.success('Version sauvegardée !');
      fetchVersions();
    } catch {
      toast.error('Erreur');
    } finally {
      setSavingVersion(false);
    }
  };

  const restoreVersion = async (versionId: string, label: string) => {
    if (!confirm(`Restaurer la version "${label}" ? L'examen actuel sera écrasé.`)) return;
    try {
      await api.post(`/api/exams/${examId}/versions/${versionId}/restore`);
      toast.success('Version restaurée !');
      onRestoreVersion();
    } catch {
      toast.error('Erreur de restauration');
    }
  };

  const deleteVersion = async (versionId: string) => {
    try {
      await api.delete(`/api/exams/${examId}/versions/${versionId}`);
      setVersions(v => v.filter(v => v.id !== versionId));
      toast.success('Version supprimée');
    } catch {
      toast.error('Erreur');
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl shadow-lg border border-gray-200 dark:border-slate-700 overflow-hidden">
      {/* Tabs */}
      <div className="flex border-b border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800">
        {([['share', '🔗 Partager'], ['versions', '📁 Versions']] as ['share' | 'versions', string][]).map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            className={`flex-1 py-2.5 text-xs font-semibold transition ${tab === key ? 'text-violet-600 border-b-2 border-violet-600 bg-white dark:bg-slate-900' : 'text-gray-500 hover:text-gray-700'}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="p-4 space-y-4">

        {/* ── Share Tab ── */}
        {tab === 'share' && (
          <>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Générez un lien de lecture seule pour partager cet examen avec des collègues. Aucun compte n'est requis pour consulter.
            </p>

            {!shareToken ? (
              <button onClick={generateShareLink} disabled={shareLoading}
                className="w-full bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white text-sm font-semibold rounded-lg py-2.5 flex items-center justify-center gap-2 transition">
                <Link2 className="w-4 h-4" />
                {shareLoading ? 'Génération...' : 'Générer un lien de partage'}
              </button>
            ) : (
              <div className="space-y-3">
                <div className="bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg p-3">
                  <p className="text-xs font-semibold text-green-700 dark:text-green-400 mb-1.5">✅ Lien actif</p>
                  <div className="flex gap-2">
                    <input readOnly value={shareUrl!}
                      className="flex-1 text-xs bg-white dark:bg-slate-800 border border-gray-300 dark:border-slate-600 rounded px-2 py-1.5 truncate dark:text-white" />
                    <button onClick={copyLink}
                      className="bg-violet-600 hover:bg-violet-700 text-white rounded px-2.5 py-1.5 transition">
                      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </button>
                  </div>
                </div>
                <button onClick={revokeShareLink}
                  className="w-full flex items-center justify-center gap-2 text-xs text-red-600 hover:text-red-800 border border-red-200 rounded-lg py-2 transition">
                  <X className="w-3.5 h-3.5" /> Révoquer le lien
                </button>
              </div>
            )}

            <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-700 rounded-lg p-3 text-xs text-amber-700 dark:text-amber-300">
              <strong>Note :</strong> Les personnes ayant le lien peuvent voir et télécharger l'examen en PDF, mais ne peuvent pas le modifier.
            </div>
          </>
        )}

        {/* ── Versions Tab ── */}
        {tab === 'versions' && (
          <>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Sauvegardez des instantanés de votre examen. Utile pour conserver la version "Session 1" avant de modifier pour la "Session 2".
            </p>

            {/* Save new version */}
            <div className="flex gap-2">
              <input
                value={newLabel}
                onChange={e => setNewLabel(e.target.value)}
                placeholder="Ex: Session printemps 2025..."
                className="flex-1 rounded-lg border border-gray-300 dark:border-slate-600 dark:bg-slate-800 dark:text-white text-xs px-3 py-2 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
              <button onClick={saveVersion} disabled={savingVersion}
                className="bg-violet-600 hover:bg-violet-700 disabled:opacity-40 text-white rounded-lg px-3 py-2 transition">
                <Plus className="w-4 h-4" />
              </button>
            </div>

            {/* Versions list */}
            {versionsLoading ? (
              <p className="text-xs text-gray-400 text-center py-4">Chargement...</p>
            ) : versions.length === 0 ? (
              <div className="text-center py-6 text-gray-400">
                <Clock className="w-8 h-8 mx-auto mb-2 opacity-40" />
                <p className="text-xs">Aucune version sauvegardée</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {versions.map(v => (
                  <div key={v.id} className="flex items-center gap-2 bg-gray-50 dark:bg-slate-800 rounded-lg px-3 py-2">
                    <div className="flex-1 min-w-0">
                      <p className="text-xs font-semibold text-gray-800 dark:text-gray-200 truncate">{v.label}</p>
                      <p className="text-xs text-gray-400">{new Date(v.created_at).toLocaleDateString('fr-FR', { day:'2-digit', month:'short', year:'numeric', hour:'2-digit', minute:'2-digit' })}</p>
                    </div>
                    <button onClick={() => restoreVersion(v.id, v.label)} title="Restaurer"
                      className="p-1.5 text-gray-400 hover:text-violet-600 hover:bg-violet-50 dark:hover:bg-violet-900/20 rounded transition">
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                    <button onClick={() => deleteVersion(v.id)} title="Supprimer"
                      className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded transition">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
