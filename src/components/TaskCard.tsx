import { useState, useEffect, FormEvent } from 'react';
import {
  ExternalLink,
  Copy,
  Check,
  Heart,
  MessageCircle,
  PlayCircle,
  UserPlus,
  CheckCircle2,
  XCircle,
  ShieldCheck,
  Lock,
  Clock,
} from 'lucide-react';
import { TikTokTask, ProofSubmission } from '../types';
import { VerifiedBadge, TikTokMark } from './TikTokMark';
import { formatUsd } from '../utils/format';

interface TaskCardProps {
  task: TikTokTask;
  proof?: ProofSubmission;
  savedUserHandle: string;
  cooldownRemainingSec: number;
  lockedByDailyLimit?: boolean;
  dailyLimitReached?: boolean;
  unlockCountdownLabel?: string;
  onSaveUserHandle: (handle: string) => void;
  onAutoClaimTask: (
    task: TikTokTask,
    claimCore: boolean,
    claimFollow: boolean,
    userHandle: string,
    commentVerified: boolean
  ) => Promise<void>;
}

const REQUIRED_WATCH_SECONDS = 20;

function normalizeText(str: string): string {
  return str
    .trim()
    .replace(/^["“”']+|["“”']+$/g, '')
    .replace(/\s+/g, ' ')
    .toLowerCase();
}

export function TaskCard({
  task,
  proof,
  savedUserHandle,
  cooldownRemainingSec,
  lockedByDailyLimit = false,
  dailyLimitReached = false,
  unlockCountdownLabel = '',
  onAutoClaimTask,
}: TaskCardProps) {
  const isRevoked = proof?.status === 'revoked';
  const approvedCore = Boolean(!isRevoked && proof?.approvedCore);
  const approvedFollow = Boolean(!isRevoked && proof?.approvedFollow);
  const fullyDone = approvedCore && approvedFollow;

  const [openedLink, setOpenedLink] = useState(false);
  const [elapsedSinceOpen, setElapsedSinceOpen] = useState(0);
  const [visitedExternalTab, setVisitedExternalTab] = useState(false);
  const [copiedComment, setCopiedComment] = useState(false);

  const [checkCore, setCheckCore] = useState(false);
  const [checkFollow, setCheckFollow] = useState(false);
  const [handleInput, setHandleInput] = useState(savedUserHandle || '');
  const [pastedComment, setPastedComment] = useState('');
  const [formError, setFormError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    if (savedUserHandle && !handleInput) {
      setHandleInput(savedUserHandle);
    }
  }, [savedUserHandle, handleInput]);

  // Controlled watch timer + visibility tracking after opening TikTok link
  useEffect(() => {
    if (!openedLink) return;

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        setVisitedExternalTab(true);
      }
    };
    const handleBlur = () => setVisitedExternalTab(true);

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('blur', handleBlur);

    const timer = window.setInterval(() => {
      setElapsedSinceOpen((prev) => Math.min(REQUIRED_WATCH_SECONDS, prev + 1));
    }, 1000);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('blur', handleBlur);
    };
  }, [openedLink]);

  const handleOpenTikTok = () => {
    setOpenedLink(true);
    setVisitedExternalTab(true);
  };

  const handleCopyComment = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(task.requiredComment).catch(() => {});
    }
    setCopiedComment(true);
    window.setTimeout(() => setCopiedComment(false), 2000);
  };

  const canClaimCore = !isRevoked && !approvedCore;
  const canClaimFollow = !isRevoked && !approvedFollow;

  const potentialNow = Number(
    (
      (canClaimCore && checkCore ? task.baseRewardUsd : 0) +
      (canClaimFollow && checkFollow ? task.followBonusUsd : 0)
    ).toFixed(2)
  );

  const watchTimerReady =
    openedLink && visitedExternalTab && elapsedSinceOpen >= REQUIRED_WATCH_SECONDS;
  const remainingWait = Math.max(0, REQUIRED_WATCH_SECONDS - elapsedSinceOpen);

  const commentMatches =
    normalizeText(pastedComment) === normalizeText(task.requiredComment);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (cooldownRemainingSec > 0) {
      setFormError(
        `Controle anti-spam ativo: aguarde ${cooldownRemainingSec}s antes de validar outra tarefa.`
      );
      return;
    }

    if (!watchTimerReady) {
      setFormError(
        `Abra o link do TikTok e aguarde os ${REQUIRED_WATCH_SECONDS}s completos assistindo ao vídeo.`
      );
      return;
    }

    const claimCoreNow = canClaimCore && checkCore;
    const claimFollowNow = canClaimFollow && checkFollow;

    if (!claimCoreNow && !claimFollowNow) {
      setFormError('Marque pelo menos uma ação realizada no TikTok.');
      return;
    }

    const cleanHandle = handleInput.trim().replace(/\s+/g, '');
    const handleBody = cleanHandle.replace(/^@+/, '');
    if (handleBody.length < 2) {
      setFormError('Informe um @usuário válido do TikTok (ex: @seu.perfil) para confirmar.');
      return;
    }

    if (claimCoreNow && !commentMatches) {
      setFormError(
        'O comentário colado no campo de confirmação deve ser idêntico ao comentário obrigatório desta tarefa.'
      );
      return;
    }

    const formattedHandle = `@${handleBody}`;
    setIsSubmitting(true);
    try {
      await onAutoClaimTask(
        task,
        claimCoreNow,
        claimFollowNow,
        formattedHandle,
        claimCoreNow ? commentMatches : true
      );
      setCheckCore(false);
      setCheckFollow(false);
      setPastedComment('');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (lockedByDailyLimit) {
    return (
      <article className="rounded-2xl bg-[#111115]/70 border border-white/[0.06] overflow-hidden opacity-85">
        <div className="p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="w-14 h-20 rounded-xl bg-white/[0.04] border border-white/[0.08] flex flex-col items-center justify-center gap-1 shrink-0 text-white/45">
              <Lock className="w-5 h-5 text-[#FE2C55]" />
              <span className="text-[10px] font-bold uppercase tracking-wider">24h</span>
            </div>

            <div className="min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-white/45">
                <span className="font-semibold text-white/70">{task.creatorHandle}</span>
                <span aria-hidden="true">·</span>
                <span>{task.category}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num text-white/60">
                  Até {formatUsd(task.baseRewardUsd + task.followBonusUsd)}
                </span>
              </div>
              <h2 className="font-display text-base sm:text-lg font-bold text-white/60 truncate">
                {task.title}
              </h2>
              <p className="text-xs text-white/50 flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#FE2C55] shrink-0" />
                <span>
                  {dailyLimitReached && unlockCountdownLabel
                    ? `Limite de 10 vídeos de hoje atingido · Desbloqueia em ${unlockCountdownLabel}`
                    : unlockCountdownLabel
                    ? `Trancado até as próximas 24h (ciclo atual reinicia em ${unlockCountdownLabel})`
                    : 'Trancado · Limite diário de 10 vídeos por ciclo de 24h'}
                </span>
              </p>
            </div>
          </div>

          <div className="shrink-0 inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/[0.08] text-xs font-bold text-white/55 whitespace-nowrap">
            <Lock className="w-3.5 h-3.5 text-[#FE2C55]" />
            <span>{unlockCountdownLabel || 'Trancado · 24h'}</span>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className="rounded-2xl bg-[#111115] border border-white/[0.08] overflow-hidden">
      <div className="p-5 sm:p-6 flex flex-col lg:flex-row gap-6">
        {/* Left: Compact TikTok Preview */}
        <div className="lg:w-44 shrink-0 flex lg:flex-col items-center lg:items-stretch gap-4">
          <a
            href={task.tiktokUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={handleOpenTikTok}
            className="relative w-24 sm:w-28 lg:w-full aspect-[9/16] rounded-xl overflow-hidden bg-[#18181F] border border-white/10 shrink-0 group block focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FE2C55]"
          >
            {task.thumbnailUrl && !imgFailed ? (
              <img
                src={task.thumbnailUrl}
                alt={task.title}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            ) : (
              <div
                className="w-full h-full flex flex-col items-center justify-center p-3 text-center gap-2"
                style={{
                  background: `radial-gradient(circle at 30% 25%, ${task.creatorAccent}30, #121216 80%)`,
                }}
              >
                <TikTokMark size={34} />
                <span className="text-[11px] font-semibold text-white/80 break-all">
                  {task.creatorHandle}
                </span>
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/15 to-transparent" />
            <div className="absolute bottom-2.5 left-2.5 right-2.5">
              <p className="text-[11px] font-bold text-white truncate">{task.creatorHandle}</p>
              <p className="text-[10px] text-white/70 truncate">Abrir no TikTok</p>
            </div>
          </a>

          {/* Mobile Header Meta */}
          <div className="lg:hidden min-w-0 flex-1 space-y-2">
            <div className="flex items-center gap-1.5 text-xs text-white/60">
              <span className="font-semibold text-white">{task.creatorHandle}</span>
              {task.verified && <VerifiedBadge />}
              <span aria-hidden="true">·</span>
              <span>{task.category}</span>
            </div>
            <h2 className="font-display text-lg font-bold text-white leading-snug">
              {task.title}
            </h2>
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-xs">
              <span className="text-white/70">
                Assistir + Like + Comentar:{' '}
                <strong className="font-mono-num text-[#25F4EE]">
                  {formatUsd(task.baseRewardUsd)}
                </strong>
              </span>
              <span className="text-white/70">
                Seguir conta:{' '}
                <strong className="font-mono-num text-[#FE2C55]">
                  +{formatUsd(task.followBonusUsd)}
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* Right: Instructions + Controlled Auto Validation */}
        <div className="flex-1 min-w-0 space-y-5">
          <div className="hidden lg:flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-white/60">
                <span className="font-semibold text-white">{task.creatorHandle}</span>
                {task.verified && <VerifiedBadge />}
                <span aria-hidden="true">·</span>
                <span>{task.category}</span>
                <span aria-hidden="true">·</span>
                <span>Depósito automático controlado</span>
              </div>
              <h2 className="font-display text-xl font-bold text-white mt-1 truncate">
                {task.title}
              </h2>
            </div>

            <div className="text-right shrink-0">
              <div className="font-mono-num text-xl font-extrabold text-white">
                Até {formatUsd(task.baseRewardUsd + task.followBonusUsd)}
              </div>
              <p className="text-xs text-white/55 mt-0.5">
                <span className="text-[#25F4EE] font-mono-num font-semibold">
                  {formatUsd(task.baseRewardUsd)}
                </span>{' '}
                vídeo +{' '}
                <span className="text-[#FE2C55] font-mono-num font-semibold">
                  {formatUsd(task.followBonusUsd)}
                </span>{' '}
                seguir
              </p>
            </div>
          </div>

          {/* Step-by-Step Instructions */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-xs font-semibold text-white/55">
                Passo a passo para liberação automática
              </h3>
              <a
                href={task.tiktokUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleOpenTikTok}
                className="min-h-[38px] px-4 py-1.5 rounded-xl bg-white text-black hover:bg-white/90 text-xs font-bold inline-flex items-center gap-2 transition-colors whitespace-nowrap"
              >
                <span>
                  {!openedLink
                    ? 'Abrir vídeo no TikTok'
                    : watchTimerReady
                    ? 'Tempo concluído · Reabrir TikTok'
                    : `Assistindo (${remainingWait}s)...`}
                </span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>

            {/* Watch Progress Bar */}
            {openedLink && !fullyDone && !isRevoked && (
              <div className="space-y-1">
                <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      watchTimerReady ? 'bg-[#25F4EE]' : 'bg-[#FE2C55]'
                    }`}
                    style={{
                      width: `${Math.round((elapsedSinceOpen / REQUIRED_WATCH_SECONDS) * 100)}%`,
                    }}
                  />
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs text-white/85">
              <div className="rounded-xl bg-white/[0.04] border border-white/[0.06] px-3.5 py-2.5 flex items-center gap-2.5">
                <PlayCircle className="w-4 h-4 text-[#25F4EE] shrink-0" />
                <span>1. Assista até o final ({REQUIRED_WATCH_SECONDS}s mín.)</span>
              </div>
              <div className="rounded-xl bg-white/[0.04] border border-white/[0.06] px-3.5 py-2.5 flex items-center gap-2.5">
                <Heart className="w-4 h-4 text-[#FE2C55] shrink-0" />
                <span>2. Deixe seu Like (Adoro ❤️)</span>
              </div>
              <div className="rounded-xl bg-white/[0.04] border border-white/[0.06] px-3.5 py-2.5 flex items-center gap-2.5">
                <UserPlus className="w-4 h-4 text-[#FE2C55] shrink-0" />
                <span>Bônus: Siga a conta (+$2,00)</span>
              </div>
            </div>

            {/* Unique Required Comment Box */}
            <div className="rounded-xl bg-[#0A0A0E] border border-white/[0.09] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-3">
                <span className="flex items-center gap-2 text-xs font-semibold text-white/75">
                  <MessageCircle className="w-4 h-4 text-[#25F4EE] shrink-0" />
                  <span>3. Comentário específico obrigatório para este link:</span>
                </span>
                <button
                  type="button"
                  onClick={handleCopyComment}
                  className="min-h-[32px] px-3 py-1 rounded-lg bg-white/[0.08] hover:bg-white/[0.15] text-xs font-semibold text-white inline-flex items-center gap-1.5 transition-colors shrink-0"
                >
                  {copiedComment ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#25F4EE]" />
                      <span className="text-[#25F4EE]">Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar texto</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-sm font-medium text-white select-all leading-relaxed">
                “{task.requiredComment}”
              </p>
            </div>
          </div>

          {isRevoked ? (
            <div className="rounded-xl bg-[#FE2C55]/10 border border-[#FE2C55]/30 p-3.5 flex items-start gap-3">
              <XCircle className="w-4 h-4 text-[#FE2C55] shrink-0 mt-0.5" />
              <div className="text-xs space-y-0.5">
                <p className="font-bold text-[#FE2C55]">
                  Depósito estornado na auditoria
                </p>
                <p className="text-white/75">
                  {proof?.adminNote ||
                    'A verificação identificou inconsistência nas ações deste link.'}
                </p>
              </div>
            </div>
          ) : fullyDone ? (
            <div className="pt-3 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#25F4EE]">
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                <span>
                  Validado automaticamente · Depositado {formatUsd(proof?.depositedUsd ?? 2.5)}
                </span>
              </div>
              <span className="text-xs text-white/50">
                {proof?.tiktokUserHandle} · {proof?.createdAtLabel}
              </span>
            </div>
          ) : (
            <form
              onSubmit={handleSubmit}
              className="pt-4 border-t border-white/[0.08] space-y-3.5"
            >
              <p className="text-xs font-semibold text-white/60">
                Confirme o que você fez no TikTok e informe seu @ para receber:
              </p>

              <div className="space-y-2">
                <label className="flex items-start gap-2.5 cursor-pointer text-sm">
                  <input
                    type="checkbox"
                    checked={approvedCore || checkCore}
                    disabled={!canClaimCore}
                    onChange={(e) => setCheckCore(e.target.checked)}
                    className="mt-1 w-4 h-4 accent-[#25F4EE] rounded cursor-pointer"
                  />
                  <span className={!canClaimCore ? 'text-white/45 line-through' : 'text-white/90'}>
                    Assisti até o final, deixei Like (Adoro) e publiquei o comentário obrigatório{' '}
                    <strong className="font-mono-num text-[#25F4EE]">
                      ({approvedCore ? 'Pago $0,50' : formatUsd(task.baseRewardUsd)})
                    </strong>
                  </span>
                </label>

                <label className="flex items-start gap-2.5 cursor-pointer text-sm">
                  <input
                    type="checkbox"
                    checked={approvedFollow || checkFollow}
                    disabled={!canClaimFollow}
                    onChange={(e) => setCheckFollow(e.target.checked)}
                    className="mt-1 w-4 h-4 accent-[#FE2C55] rounded cursor-pointer"
                  />
                  <span className={!canClaimFollow ? 'text-white/45 line-through' : 'text-white/90'}>
                    Segui a conta <strong className="text-white">{task.creatorHandle}</strong> no TikTok{' '}
                    <strong className="font-mono-num text-[#FE2C55]">
                      ({approvedFollow ? 'Pago $2,00' : `+${formatUsd(task.followBonusUsd)}`})
                    </strong>
                  </span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <label
                    htmlFor={`handle-${task.id}`}
                    className="block text-xs font-medium text-white/60"
                  >
                    Seu @ do TikTok (para auditoria)
                  </label>
                  <input
                    id={`handle-${task.id}`}
                    type="text"
                    value={handleInput}
                    onChange={(e) => setHandleInput(e.target.value)}
                    placeholder="ex: @joao.silva"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/[0.08] text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#25F4EE]"
                  />
                </div>

                {canClaimCore && checkCore && (
                  <div className="space-y-1">
                    <label
                      htmlFor={`comment-${task.id}`}
                      className="block text-xs font-medium text-white/60"
                    >
                      Confirme o comentário que você postou
                    </label>
                    <input
                      id={`comment-${task.id}`}
                      type="text"
                      value={pastedComment}
                      onChange={(e) => setPastedComment(e.target.value)}
                      placeholder="Cole aqui o comentário exato desta tarefa"
                      className={`w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border text-sm text-white placeholder:text-white/40 focus:outline-none ${
                        pastedComment.length > 0
                          ? commentMatches
                            ? 'border-[#25F4EE]'
                            : 'border-[#FE2C55]'
                          : 'border-white/[0.08] focus:border-[#25F4EE]'
                      }`}
                    />
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-xs text-white/55 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#25F4EE] shrink-0" />
                  <span>
                    {cooldownRemainingSec > 0
                      ? `Intervalo de controle: aguarde ${cooldownRemainingSec}s`
                      : !openedLink
                      ? 'Abra o vídeo no TikTok para iniciar a contagem de 20s.'
                      : !watchTimerReady
                      ? `Validando tempo no vídeo (${remainingWait}s restantes)...`
                      : 'Tempo validado · Pronto para depósito automático.'}
                  </span>
                </span>

                <button
                  type="submit"
                  disabled={
                    isSubmitting ||
                    potentialNow <= 0 ||
                    !watchTimerReady ||
                    cooldownRemainingSec > 0
                  }
                  className="min-h-[44px] px-5 py-2.5 rounded-xl bg-[#FE2C55] hover:bg-[#E0244A] disabled:opacity-40 disabled:cursor-not-allowed text-sm font-bold text-white transition-colors whitespace-nowrap shrink-0"
                >
                  {isSubmitting
                    ? 'Depositando...'
                    : potentialNow > 0
                    ? `Validar e receber ${formatUsd(potentialNow)}`
                    : 'Marque as ações acima'}
                </button>
              </div>

              {formError && (
                <p role="alert" className="text-xs font-medium text-[#FE2C55]">
                  {formError}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </article>
  );
}
