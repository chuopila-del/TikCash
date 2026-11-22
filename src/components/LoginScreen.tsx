import { useState } from 'react';
import { LogIn, Gift, CheckCircle2 } from 'lucide-react';
import { TikTokMark } from './TikTokMark';

interface LoginScreenProps {
  pendingRef: string;
  onChangePendingRef: (refCode: string) => void;
  onSignInWithGoogle: () => Promise<void>;
  isSigningIn: boolean;
  authError: string;
}

export function LoginScreen({
  pendingRef,
  onChangePendingRef,
  onSignInWithGoogle,
  isSigningIn,
  authError,
}: LoginScreenProps) {
  const [showCodeInput, setShowCodeInput] = useState(Boolean(pendingRef));

  return (
    <div className="min-h-screen bg-black text-white flex flex-col justify-between px-4 py-8 sm:px-6">
      {/* Top Minimal Brand Header */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <TikTokMark size={32} />
          <span className="font-display text-xl font-extrabold tracking-tight text-white">
            TikCash
          </span>
        </div>
        <span className="text-xs font-medium text-white/55">
          Plataforma Freelancer
        </span>
      </header>

      {/* Center Auth Stage */}
      <main className="max-w-5xl w-full mx-auto my-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left Pitch & Reward Structure */}
        <div className="lg:col-span-7 space-y-6">
          <h1 className="font-display text-3xl sm:text-5xl font-extrabold tracking-tight text-white leading-[1.1] [text-wrap:balance]">
            Receba em dólar para assistir, curtir, comentar e seguir no TikTok.
          </h1>
          <p className="text-sm sm:text-base text-white/65 leading-relaxed max-w-xl">
            Entre com sua conta para acessar as tarefas abertas, registrar seu histórico de pagamentos e liberar seu link exclusivo de convite.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2">
            <div className="rounded-2xl bg-[#111115] border border-white/[0.08] p-4">
              <p className="font-mono-num text-2xl font-extrabold text-[#25F4EE]">$0,50</p>
              <p className="text-xs text-white/70 mt-1">
                Assistir até o final, deixar like e comentar
              </p>
            </div>
            <div className="rounded-2xl bg-[#111115] border border-white/[0.08] p-4">
              <p className="font-mono-num text-2xl font-extrabold text-[#FE2C55]">+$2,00</p>
              <p className="text-xs text-white/70 mt-1">
                Bônus extra ao seguir a conta do criador
              </p>
            </div>
            <div className="rounded-2xl bg-[#111115] border border-white/[0.08] p-4">
              <p className="font-mono-num text-2xl font-extrabold text-white">+$3,00</p>
              <p className="text-xs text-white/70 mt-1">
                Por cada amigo convidado pelo seu link
              </p>
            </div>
          </div>
        </div>

        {/* Right Login Card */}
        <div className="lg:col-span-5">
          <div className="rounded-2xl bg-[#111115] border border-white/[0.08] p-6 sm:p-7 space-y-6">
            <div className="space-y-1.5">
              <h2 className="font-display text-xl font-bold text-white">
                Entrar na sua conta
              </h2>
              <p className="text-xs text-white/55">
                Seu saldo, trabalhos concluídos e convites ficam salvos com segurança. Saque mínimo de $15,00 USD.
              </p>
            </div>

            {/* Optional / Active Referral Code */}
            {pendingRef || showCodeInput ? (
              <div className="rounded-xl bg-[#0A0A0E] border border-white/[0.08] p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="flex items-center gap-1.5 font-semibold text-[#25F4EE]">
                    <Gift className="w-3.5 h-3.5" />
                    <span>Código de convite</span>
                  </span>
                  {pendingRef && (
                    <span className="flex items-center gap-1 text-[11px] text-white/60">
                      <CheckCircle2 className="w-3 h-3 text-[#25F4EE]" />
                      Aplicado
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  value={pendingRef}
                  onChange={(e) => onChangePendingRef(e.target.value.trim())}
                  placeholder="Cole o código de quem convidou (opcional)"
                  className="w-full min-h-[40px] px-3 rounded-lg bg-white/[0.06] border border-white/[0.08] font-mono-num text-xs text-white placeholder:text-white/35 focus:outline-none focus:border-[#25F4EE]"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setShowCodeInput(true)}
                className="text-xs font-semibold text-[#25F4EE] hover:underline flex items-center gap-1.5"
              >
                <Gift className="w-3.5 h-3.5" />
                <span>Tenho um código de convite de um amigo</span>
              </button>
            )}

            {authError && (
              <p role="alert" className="text-xs font-medium text-[#FE2C55]">
                {authError}
              </p>
            )}

            <button
              type="button"
              onClick={onSignInWithGoogle}
              disabled={isSigningIn}
              className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-[#FE2C55] hover:bg-[#E0244A] disabled:opacity-50 text-sm font-bold text-white flex items-center justify-center gap-2.5 transition-colors"
            >
              <LogIn className="w-4 h-4" />
              <span>{isSigningIn ? 'Conectando...' : 'Entrar com Google'}</span>
            </button>

            <p className="text-[11px] text-white/45 text-center leading-relaxed">
              Ao entrar, sua conta recebe automaticamente um link pessoal para indicar amigos e ganhar $3,00 USD por cada cadastro.
            </p>
          </div>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto text-xs text-white/40 flex flex-wrap items-center justify-between gap-2 pt-4 border-t border-white/[0.06]">
        <span>TikCash Freelancer</span>
        <span>Pagamentos em USD · Mínimo de saque $15,00</span>
      </footer>
    </div>
  );
}
