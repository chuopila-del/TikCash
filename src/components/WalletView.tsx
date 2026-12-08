import { ArrowDownLeft, ArrowUpRight, Wallet } from 'lucide-react';
import { Transaction } from '../types';
import { formatUsd } from '../utils/format';

interface WalletViewProps {
  balanceUsd: number;
  totalEarnedUsd: number;
  transactions: Transaction[];
  onWithdrawAll: () => void;
}

export function WalletView({
  balanceUsd,
  totalEarnedUsd,
  transactions,
  onWithdrawAll,
}: WalletViewProps) {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-24 md:py-10 space-y-8">
      {/* Header */}
      <div className="border-b border-white/[0.08] pb-6">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Carteira & Extrato
        </h1>
        <p className="text-sm text-white/60 mt-1">
          Acompanhe seu saldo confirmado, ganhos acumulados e histórico completo de recompensas no TikTok.
        </p>
      </div>

      {/* 2-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl bg-[#111115] border border-white/[0.08] p-5 flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-white/55">Saldo confirmado</span>
            <Wallet className="w-4 h-4 text-[#25F4EE]" />
          </div>
          <div className="font-mono-num text-3xl font-extrabold text-[#25F4EE] my-2">
            {formatUsd(balanceUsd)}
          </div>
          <p className="text-xs text-white/50">
            Créditos validados automaticamente na conta
          </p>
        </div>

        <div className="rounded-2xl bg-[#111115] border border-white/[0.08] p-5 flex flex-col justify-between">
          <span className="text-xs font-medium text-white/55">Total ganho</span>
          <div className="font-mono-num text-3xl font-extrabold text-white my-2">
            {formatUsd(totalEarnedUsd)}
          </div>
          <p className="text-xs text-white/50">
            $0,50 vídeo + $2,00 por seguir conta · +$3,00 por convite
          </p>
        </div>
      </div>

      {/* Área de Saque — apenas o botão "Sacar dinheiro" */}
      <section
        id="area-saque"
        aria-label="Área de saque"
        className="rounded-2xl bg-[#111115] border border-white/[0.08] p-6"
      >
        <button
          type="button"
          onClick={onWithdrawAll}
          className="w-full min-h-[48px] px-6 py-3 rounded-xl bg-[#FE2C55] hover:bg-[#E0244A] text-sm font-bold text-white transition-colors"
        >
          Sacar dinheiro
        </button>
      </section>

      {/* Transaction History */}
      <div className="rounded-2xl bg-[#111115] border border-white/[0.08] overflow-hidden">
        <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between">
          <h2 className="font-display text-lg font-bold text-white">Extrato de pagamentos</h2>
          <span className="font-mono-num text-xs text-white/50">
            {transactions.length} registros
          </span>
        </div>

        {transactions.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <p className="text-sm font-medium text-white/75">Nenhum pagamento registrado ainda</p>
            <p className="text-xs text-white/45">
              Complete as tarefas de vídeo ($0,50) e siga contas (+$2,00) para acumular recompensas na sua carteira.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-white/[0.06]">
            {transactions.map((tx) => {
              const isCredit = tx.amount > 0;
              return (
                <div
                  key={tx.id}
                  className="px-6 py-4 flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                        isCredit
                          ? 'bg-[#25F4EE]/15 text-[#25F4EE]'
                          : 'bg-[#FE2C55]/15 text-[#FE2C55]'
                      }`}
                    >
                      {isCredit ? (
                        <ArrowDownLeft className="w-4 h-4" />
                      ) : (
                        <ArrowUpRight className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-white truncate">{tx.title}</p>
                      <p className="text-xs text-white/50 truncate">
                        {tx.detail} <span aria-hidden="true">·</span> {tx.timestamp}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p
                      className={`font-mono-num text-sm font-bold ${
                        isCredit ? 'text-[#25F4EE]' : 'text-white'
                      }`}
                    >
                      {isCredit ? `+${formatUsd(tx.amount)}` : formatUsd(tx.amount)}
                    </p>
                    <p
                      className={`text-[11px] ${
                        tx.status === 'Estornado' ? 'text-[#FE2C55] font-semibold' : 'text-white/45'
                      }`}
                    >
                      {tx.status}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
