import { useState } from 'react';
import { Copy, Check, Users, Gift, CheckCircle2 } from 'lucide-react';
import { ReferralRecord } from '../types';
import { REFERRAL_BONUS_USD } from '../data/tasks';
import { formatUsd } from '../utils/format';

interface InviteFriendsViewProps {
  userUid: string;
  referrals: ReferralRecord[];
  onClaimReferral: (referral: ReferralRecord) => void;
}

export function InviteFriendsView({
  userUid,
  referrals,
  onClaimReferral,
}: InviteFriendsViewProps) {
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const inviteLink = `${origin}/?ref=${userUid}`;

  const totalClaimedUsd = referrals
    .filter((r) => r.claimedByReferrer)
    .reduce((sum, r) => sum + r.rewardUsd, 0);

  const pendingClaimCount = referrals.filter((r) => !r.claimedByReferrer).length;

  const handleCopyLink = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(inviteLink).catch(() => {});
    }
    setCopiedLink(true);
    window.setTimeout(() => setCopiedLink(false), 2000);
  };

  const handleCopyCode = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(userUid).catch(() => {});
    }
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-24 md:py-10 space-y-8">
      {/* Header */}
      <div className="border-b border-white/[0.08] pb-6">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Convidar Amigos
        </h1>
        <p className="text-sm text-white/60 mt-1 max-w-2xl">
          Compartilhe seu link exclusivo. Para cada amigo que fizer o login inicial através do seu link, você ganha{' '}
          <strong className="font-mono-num text-[#25F4EE]">
            {formatUsd(REFERRAL_BONUS_USD)}
          </strong>{' '}
          direto na carteira.
        </p>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[#111115] border border-white/[0.08] p-5">
          <span className="text-xs text-white/55">Recompensa por amigo</span>
          <p className="font-mono-num text-3xl font-extrabold text-[#FE2C55] mt-2">
            {formatUsd(REFERRAL_BONUS_USD)}
          </p>
          <p className="text-xs text-white/50 mt-1.5">Pago na entrada do convidado</p>
        </div>

        <div className="rounded-2xl bg-[#111115] border border-white/[0.08] p-5">
          <span className="text-xs text-white/55">Amigos convidados</span>
          <p className="font-mono-num text-3xl font-extrabold text-white mt-2">
            {referrals.length}
          </p>
          <p className="text-xs text-white/50 mt-1.5">
            {pendingClaimCount > 0
              ? `${pendingClaimCount} aguardando resgate`
              : 'Todos creditados'}
          </p>
        </div>

        <div className="rounded-2xl bg-[#111115] border border-white/[0.08] p-5">
          <span className="text-xs text-white/55">Total ganho com convites</span>
          <p className="font-mono-num text-3xl font-extrabold text-[#25F4EE] mt-2">
            {formatUsd(totalClaimedUsd)}
          </p>
          <p className="text-xs text-white/50 mt-1.5">Somado ao seu saldo de saque</p>
        </div>
      </div>

      {/* Split: Invite Link Card + Invited Friends List */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-2xl bg-[#111115] border border-white/[0.08] p-6 space-y-5">
          <div className="flex items-center gap-2.5">
            <Gift className="w-5 h-5 text-[#FE2C55]" />
            <h2 className="font-display text-lg font-bold text-white">Seu link de convite</h2>
          </div>

          <div className="space-y-2">
            <label className="block text-xs font-medium text-white/60">
              Link exclusivo para enviar aos amigos
            </label>
            <div className="rounded-xl bg-[#0A0A0E] border border-white/[0.09] p-3 text-xs font-mono-num text-white/90 break-all select-all">
              {inviteLink}
            </div>
            <button
              type="button"
              onClick={handleCopyLink}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#FE2C55] hover:bg-[#E0244A] text-sm font-bold text-white inline-flex items-center justify-center gap-2 transition-colors"
            >
              {copiedLink ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Link copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>Copiar link de convite</span>
                </>
              )}
            </button>
          </div>

          <div className="pt-4 border-t border-white/[0.08] space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-white/60">Ou compartilhe seu código:</span>
              <button
                type="button"
                onClick={handleCopyCode}
                className="font-semibold text-[#25F4EE] hover:underline"
              >
                {copiedCode ? 'Código copiado ✓' : 'Copiar código'}
              </button>
            </div>
            <div className="rounded-lg bg-white/[0.04] px-3 py-2 font-mono-num text-xs text-white/80 truncate">
              {userUid}
            </div>
          </div>

          <div className="pt-3 border-t border-white/[0.08] space-y-2 text-xs text-white/65">
            <p className="font-semibold text-white/85">Como funciona:</p>
            <p>1. Envie o link acima pelo WhatsApp, Telegram ou TikTok.</p>
            <p>2. Seu amigo abre o link e faz o login inicial na conta Google.</p>
            <p>3. Você recebe $3,00 USD por cada novo amigo cadastrado.</p>
          </div>
        </div>

        {/* Invited Friends History */}
        <div className="lg:col-span-7 rounded-2xl bg-[#111115] border border-white/[0.08] overflow-hidden">
          <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-[#25F4EE]" />
              <h2 className="font-display text-lg font-bold text-white">Amigos cadastrados</h2>
            </div>
            <span className="font-mono-num text-xs text-white/50">
              {referrals.length} convites
            </span>
          </div>

          {referrals.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-medium text-white/75">
                Nenhum amigo entrou pelo seu link ainda
              </p>
              <p className="text-xs text-white/45">
                Copie o link ao lado e convide 5 amigos para garantir $15,00 USD direto para saque!
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.06]">
              {referrals.map((ref) => (
                <div
                  key={ref.referredUid}
                  className="px-6 py-4 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">
                      {ref.referredName}
                    </p>
                    <p className="text-xs text-white/50">
                      Entrou pelo seu link <span aria-hidden="true">·</span> {ref.createdAtLabel}
                    </p>
                  </div>

                  {ref.claimedByReferrer ? (
                    <div className="flex items-center gap-1.5 text-xs font-bold text-[#25F4EE] shrink-0">
                      <CheckCircle2 className="w-4 h-4" />
                      <span className="font-mono-num">+{formatUsd(ref.rewardUsd)} Pago</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onClaimReferral(ref)}
                      className="min-h-[38px] px-4 py-1.5 rounded-xl bg-[#FE2C55] hover:bg-[#E0244A] text-xs font-bold text-white shrink-0 transition-colors"
                    >
                      Resgatar +{formatUsd(ref.rewardUsd)}
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
