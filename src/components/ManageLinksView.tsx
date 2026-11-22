import { useState, FormEvent } from 'react';
import { Link2, Plus, Trash2, ExternalLink, Sparkles } from 'lucide-react';
import { TikTokTask } from '../types';
import {
  CORE_TASK_REWARD_USD,
  FOLLOW_BONUS_REWARD_USD,
  SUGGESTED_COMMENTS,
} from '../data/tasks';
import { formatUsd } from '../utils/format';

interface ManageLinksViewProps {
  tasks: TikTokTask[];
  onAddTask: (task: TikTokTask) => void;
  onRemoveTask: (taskId: string) => void;
  onResetDefaults: () => void;
}

const ACCENT_PALETTE = ['#FE2C55', '#25F4EE', '#F59E0B', '#8B5CF6', '#10B981'];

function extractHandleFromUrl(url: string): string | null {
  const match = url.match(/tiktok\.com\/@([a-zA-Z0-9._-]+)/i);
  if (match && match[1]) {
    return `@${match[1]}`;
  }
  return null;
}

export function ManageLinksView({
  tasks,
  onAddTask,
  onRemoveTask,
  onResetDefaults,
}: ManageLinksViewProps) {
  const [tiktokUrl, setTiktokUrl] = useState('');
  const [creatorHandle, setCreatorHandle] = useState('');
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('Entretenimento');
  const [requiredComment, setRequiredComment] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const handleUrlChange = (val: string) => {
    setTiktokUrl(val);
    const extracted = extractHandleFromUrl(val);
    if (extracted && !creatorHandle) {
      setCreatorHandle(extracted);
    }
  };

  const handleCycleComment = () => {
    const others = SUGGESTED_COMMENTS.filter((c) => c !== requiredComment);
    const pick = others[Math.floor(Math.random() * others.length)] ?? SUGGESTED_COMMENTS[0];
    setRequiredComment(pick);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const cleanUrl = tiktokUrl.trim();
    if (!cleanUrl.startsWith('http')) {
      setErrorMsg('Cole um link válido do TikTok começando com https://');
      return;
    }

    const cleanComment = requiredComment.trim();
    if (cleanComment.length < 4) {
      setErrorMsg('Defina o comentário específico que o freelancer deve fazer neste link.');
      return;
    }

    const rawHandle = creatorHandle.trim() || extractHandleFromUrl(cleanUrl) || '@criador.tiktok';
    const normalizedHandle = rawHandle.startsWith('@') ? rawHandle : `@${rawHandle}`;
    const initials = normalizedHandle.replace('@', '').slice(0, 2).toUpperCase() || 'TK';
    const accent = ACCENT_PALETTE[tasks.length % ACCENT_PALETTE.length];

    const newTask: TikTokTask = {
      id: `task-custom-${Date.now()}`,
      creatorHandle: normalizedHandle,
      creatorName: normalizedHandle.replace('@', ''),
      creatorInitials: initials,
      creatorAccent: accent,
      verified: true,
      category: category.trim() || 'TikTok',
      title: title.trim() || `Engajamento no vídeo de ${normalizedHandle}`,
      tiktokUrl: cleanUrl,
      requiredComment: cleanComment,
      baseRewardUsd: CORE_TASK_REWARD_USD,
      followBonusUsd: FOLLOW_BONUS_REWARD_USD,
      createdAt: 'Agora',
    };

    onAddTask(newTask);
    setSuccessMsg(`Link adicionado à lista de tarefas com comentário exclusivo!`);
    setTiktokUrl('');
    setCreatorHandle('');
    setTitle('');
    setRequiredComment('');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-24 md:py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-white/[0.08] pb-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
            Gerenciar Links & Comentários
          </h1>
          <p className="text-sm text-white/60 mt-1 max-w-2xl">
            Adicione novos links do TikTok e defina um comentário único para cada vídeo. Os valores padrão são{' '}
            <span className="font-mono-num text-[#25F4EE] font-semibold">$0,50</span> (assistir + like + comentar) e{' '}
            <span className="font-mono-num text-[#FE2C55] font-semibold">+$2,00</span> (seguir a conta).
          </p>
        </div>

        <button
          type="button"
          onClick={onResetDefaults}
          className="self-start sm:self-auto min-h-[40px] px-4 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-semibold text-white/80 transition-colors whitespace-nowrap"
        >
          Restaurar links iniciais
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Form to Add New TikTok Link */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 rounded-2xl bg-[#111115] border border-white/[0.08] p-6 space-y-4"
        >
          <div className="flex items-center gap-2.5">
            <Link2 className="w-5 h-5 text-[#FE2C55]" />
            <h2 className="font-display text-lg font-bold text-white">Adicionar novo link</h2>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="tk-url" className="block text-xs font-medium text-white/65">
              Link do vídeo no TikTok
            </label>
            <input
              id="tk-url"
              type="url"
              value={tiktokUrl}
              onChange={(e) => handleUrlChange(e.target.value)}
              placeholder="https://www.tiktok.com/@conta/video/123456"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/[0.08] text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#25F4EE]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="tk-handle" className="block text-xs font-medium text-white/65">
                @Conta do TikTok
              </label>
              <input
                id="tk-handle"
                type="text"
                value={creatorHandle}
                onChange={(e) => setCreatorHandle(e.target.value)}
                placeholder="@exemplo.oficial"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/[0.08] text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#25F4EE]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="tk-category" className="block text-xs font-medium text-white/65">
                Categoria
              </label>
              <input
                id="tk-category"
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="Dança, Negócios..."
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/[0.08] text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#25F4EE]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="tk-title" className="block text-xs font-medium text-white/65">
              Título da tarefa
            </label>
            <input
              id="tk-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex: Assistir vídeo promocional até o final"
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/[0.08] text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#25F4EE]"
            />
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="tk-comment" className="text-xs font-medium text-white/65">
                Comentário obrigatório exclusivo deste link
              </label>
              <button
                type="button"
                onClick={handleCycleComment}
                className="text-xs font-semibold text-[#25F4EE] hover:underline inline-flex items-center gap-1"
              >
                <Sparkles className="w-3 h-3" />
                <span>Sugerir texto</span>
              </button>
            </div>
            <textarea
              id="tk-comment"
              rows={3}
              value={requiredComment}
              onChange={(e) => setRequiredComment(e.target.value)}
              placeholder="Escreva exatamente o que o freelancer deve comentar neste vídeo..."
              className="w-full p-3.5 rounded-xl bg-white/[0.06] border border-white/[0.08] text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#25F4EE] resize-none"
            />
          </div>

          {errorMsg && (
            <p role="alert" className="text-xs font-medium text-[#FE2C55]">
              {errorMsg}
            </p>
          )}
          {successMsg && (
            <p className="text-xs font-medium text-[#25F4EE]">{successMsg}</p>
          )}

          <button
            type="submit"
            className="w-full min-h-[46px] py-2.5 px-4 rounded-xl bg-[#FE2C55] hover:bg-[#E0244A] text-sm font-bold text-white inline-flex items-center justify-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Publicar tarefa para freelancers</span>
          </button>
        </form>

        {/* Active Task Links List */}
        <div className="lg:col-span-7 rounded-2xl bg-[#111115] border border-white/[0.08] overflow-hidden">
          <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
            <h2 className="font-display text-lg font-bold text-white">Links publicados</h2>
            <span className="font-mono-num text-xs text-white/50">
              {tasks.length} tarefas ativas
            </span>
          </div>

          {tasks.length === 0 ? (
            <div className="p-10 text-center text-sm text-white/55">
              Nenhum link publicado no momento. Adicione um link ao lado.
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {tasks.map((t) => (
                <div key={t.id} className="p-5 flex items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-white/55">
                      <span className="font-semibold text-white">{t.creatorHandle}</span>
                      <span aria-hidden="true">·</span>
                      <span>{t.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num text-[#25F4EE]">
                        {formatUsd(t.baseRewardUsd)}
                      </span>
                      <span>+</span>
                      <span className="font-mono-num text-[#FE2C55]">
                        {formatUsd(t.followBonusUsd)}
                      </span>
                    </div>
                    <p className="text-sm font-bold text-white truncate">{t.title}</p>
                    <p className="text-xs text-white/75">
                      Comentário: <span className="text-white">“{t.requiredComment}”</span>
                    </p>
                    <a
                      href={t.tiktokUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-[#25F4EE] hover:underline truncate max-w-full"
                    >
                      <span className="truncate">{t.tiktokUrl}</span>
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  </div>

                  <button
                    type="button"
                    onClick={() => onRemoveTask(t.id)}
                    aria-label={`Remover tarefa ${t.title}`}
                    className="min-w-[40px] min-h-[40px] rounded-xl bg-white/[0.05] hover:bg-[#FE2C55]/20 text-white/55 hover:text-[#FE2C55] flex items-center justify-center transition-colors shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
