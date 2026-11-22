import { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  ExternalLink,
  ShieldCheck,
  RotateCcw,
} from 'lucide-react';
import { ProofSubmission, ProofStatus, TikTokTask } from '../types';
import { formatUsd } from '../utils/format';

interface AdminReviewViewProps {
  proofs: ProofSubmission[];
  tasks: TikTokTask[];
  onRevokeProof: (proof: ProofSubmission, adminNote: string) => Promise<void>;
}

function AuditCard({
  proof,
  task,
  onRevoke,
}: {
  proof: ProofSubmission;
  task?: TikTokTask;
  onRevoke: (proof: ProofSubmission, adminNote: string) => Promise<void>;
}) {
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const cleanHandleForUrl = proof.tiktokUserHandle.replace(/^@/, '');
  const tiktokProfileUrl = `https://www.tiktok.com/@${cleanHandleForUrl}`;

  const handleRevoke = async () => {
    setBusy(true);
    try {
      await onRevoke(
        proof,
        note.trim() || 'Estornado na auditoria: ação não encontrada no TikTok.'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <article className="rounded-2xl bg-[#111115] border border-white/[0.08] p-5 sm:p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 text-xs text-white/60">
            <span className="font-bold text-white">{proof.userName}</span>
            <span aria-hidden="true">·</span>
            <a
              href={tiktokProfileUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-mono-num font-semibold text-[#25F4EE] hover:underline inline-flex items-center gap-1"
            >
              <span>{proof.tiktokUserHandle}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <span aria-hidden="true">·</span>
            <span>{proof.createdAtLabel}</span>
          </div>

          <h2 className="font-display text-base sm:text-lg font-bold text-white">
            {task?.title || `Tarefa ${proof.taskId}`}
          </h2>

          <p className="text-xs text-white/65">
            Comentário esperado:{' '}
            <span className="text-white">“{task?.requiredComment || '—'}”</span>
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {task?.tiktokUrl && (
            <a
              href={task.tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white text-black hover:bg-white/90 text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span>Conferir no TikTok</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      {proof.status === 'auto_approved' ? (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs font-bold text-[#25F4EE]">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>
              Depósito automático {formatUsd(proof.depositedUsd)} (
              {proof.approvedCore ? 'Vídeo/Like/Comentário' : ''}
              {proof.approvedCore && proof.approvedFollow ? ' + ' : ''}
              {proof.approvedFollow ? 'Seguiu conta' : ''})
            </span>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Motivo do estorno (se houver)"
              maxLength={160}
              className="min-h-[38px] px-3 rounded-xl bg-white/[0.06] border border-white/[0.08] text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#FE2C55]"
            />
            <button
              type="button"
              disabled={busy}
              onClick={handleRevoke}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white/[0.07] hover:bg-[#FE2C55]/20 text-xs font-bold text-white/80 hover:text-[#FE2C55] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{busy ? 'Estornando...' : 'Estornar'}</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="flex items-center gap-1.5 font-bold text-[#FE2C55]">
            <XCircle className="w-4 h-4" />
            <span>Estornado na auditoria ($0,00 mantido)</span>
          </span>
          {proof.adminNote && <span className="text-white/60">{proof.adminNote}</span>}
        </div>
      )}
    </article>
  );
}

export function AdminReviewView({
  proofs,
  tasks,
  onRevokeProof,
}: AdminReviewViewProps) {
  const [filter, setFilter] = useState<ProofStatus>('auto_approved');

  const taskById = new Map(tasks.map((t) => [t.id, t]));
  const filtered = proofs.filter((p) => p.status === filter);
  const approvedCount = proofs.filter((p) => p.status === 'auto_approved').length;
  const revokedCount = proofs.filter((p) => p.status === 'revoked').length;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-24 md:py-10 space-y-8">
      <div className="border-b border-white/[0.08] pb-6 space-y-1.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#25F4EE]">
          <ShieldCheck className="w-4 h-4" />
          <span>Painel de Auditoria do Administrador</span>
        </div>
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Auditoria de Depósitos Automáticos
        </h1>
        <p className="text-sm text-white/60 max-w-2xl">
          Todos os ganhos liberados automaticamente após o tempo de visualização e verificação do comentário ficam registrados aqui. Caso encontre algum usuário que não cumpriu no TikTok, estorne o pagamento com 1 clique.
        </p>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setFilter('auto_approved')}
          className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            filter === 'auto_approved'
              ? 'bg-[#25F4EE] text-black'
              : 'bg-white/[0.06] text-white/70 hover:text-white'
          }`}
        >
          Liberados ({approvedCount})
        </button>
        <button
          type="button"
          onClick={() => setFilter('revoked')}
          className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-bold transition-colors ${
            filter === 'revoked'
              ? 'bg-[#FE2C55] text-white'
              : 'bg-white/[0.06] text-white/70 hover:text-white'
          }`}
        >
          Estornados ({revokedCount})
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl bg-[#111115] border border-white/[0.08] p-12 text-center space-y-2">
          <p className="text-sm font-medium text-white/75">
            Nenhum registro {filter === 'auto_approved' ? 'liberado' : 'estornado'} ainda.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((proof) => (
            <AuditCard
              key={proof.id}
              proof={proof}
              task={taskById.get(proof.taskId)}
              onRevoke={onRevokeProof}
            />
          ))}
        </div>
      )}
    </div>
  );
}
