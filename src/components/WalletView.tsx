import { useState, FormEvent } from 'react';
import { ArrowDownLeft, ArrowUpRight, CheckCircle2, CreditCard, ShieldCheck, Wallet } from 'lucide-react';
import { Transaction } from '../types';
import { MIN_WITHDRAWAL_USD } from '../data/tasks';
import { formatUsd } from '../utils/format';

interface WalletViewProps {
  balanceUsd: number;
  totalEarnedUsd: number;
  totalWithdrawnUsd: number;
  transactions: Transaction[];
  onWithdraw: (amount: number, method: string, destination: string) => void;
}

const TOKENIZED_CARD_PRESETS = [
  { id: 'Visa •••• 4242', label: 'Visa •••• 4242' },
  { id: 'Mastercard •••• 5555', label: 'Mastercard •••• 5555' },
  { id: 'Elo •••• 8811', label: 'Elo •••• 8811' },
];

export function WalletView({
  balanceUsd,
  totalEarnedUsd,
  totalWithdrawnUsd,
  transactions,
  onWithdraw,
}: WalletViewProps) {
  const [selectedCard, setSelectedCard] = useState(TOKENIZED_CARD_PRESETS[0].id);
  const [holderName, setHolderName] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const progressPct = Math.min(100, Math.round((balanceUsd / MIN_WITHDRAWAL_USD) * 100));
  const remainingToMin = Math.max(0, MIN_WITHDRAWAL_USD - balanceUsd);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    const parsed = parseFloat(amountInput.replace(',', '.'));
    if (Number.isNaN(parsed) || parsed < MIN_WITHDRAWAL_USD) {
      setErrorMsg(`O valor mínimo para saque é ${formatUsd(MIN_WITHDRAWAL_USD)}.`);
      return;
    }
    if (parsed > balanceUsd + 0.001) {
      setErrorMsg('Saldo insuficiente para o valor solicitado.');
      return;
    }
    if (!holderName.trim() || holderName.trim().length < 2) {
      setErrorMsg('Informe o nome do titular para o saque via cartão.');
      return;
    }

    const detail = `${holderName.trim()} · ${selectedCard}`.slice(0, 180);
    onWithdraw(Number(parsed.toFixed(2)), 'Cartão', detail);
    setSuccessMsg(`Saque de ${formatUsd(parsed)} para ${selectedCard} registrado com sucesso.`);
    setAmountInput('');
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 pb-24 md:py-10 space-y-8">
      {/* Header */}
      <div className="border-b border-white/[0.08] pb-6">
        <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
          Carteira & Área de Saque
        </h1>
        <p className="text-sm text-white/60 mt-1">
          Receba pelos trabalhos concluídos no TikTok via cartão. Saque mínimo liberado a partir de{' '}
          <span className="font-mono-num font-bold text-white">$15,00 USD</span>.
        </p>
      </div>

      {/* 3-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-[#111115] border border-white/[0.08] p-5 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-white/55">Saldo disponível</span>
            <span className="font-mono-num text-xs font-semibold text-[#25F4EE]">
              {progressPct}% da meta
            </span>
          </div>
          <div className="font-mono-num text-3xl font-extrabold text-white">
            {formatUsd(balanceUsd)}
          </div>
          <div className="space-y-1.5">
            <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
              <div
                className="h-full bg-[#25F4EE] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="text-xs text-white/55">
              {remainingToMin > 0
                ? `Faltam ${formatUsd(remainingToMin)} para atingir o saque mínimo de $15,00`
                : 'Saque mínimo de $15,00 liberado!'}
            </p>
          </div>
        </div>

        <div className="rounded-2xl bg-[#111115] border border-white/[0.08] p-5 flex flex-col justify-between">
          <span className="text-xs font-medium text-white/55">Total ganho</span>
          <div className="font-mono-num text-3xl font-extrabold text-white my-2">
            {formatUsd(totalEarnedUsd)}
          </div>
          <p className="text-xs text-white/50">
            $0,50 vídeo + $2,00 por seguir conta
          </p>
        </div>

        <div className="rounded-2xl bg-[#111115] border border-white/[0.08] p-5 flex flex-col justify-between">
          <span className="text-xs font-medium text-white/55">Total sacado</span>
          <div className="font-mono-num text-3xl font-extrabold text-white my-2">
            {formatUsd(totalWithdrawnUsd)}
          </div>
          <p className="text-xs text-white/50">
            Pagamentos processados
          </p>
        </div>
      </div>

      {/* Split Layout: Withdrawal Form Section + Ledger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section
          id="area-formulario-saque"
          aria-labelledby="saque-form-title"
          className="lg:col-span-5 rounded-2xl bg-[#111115] border border-white/[0.08] p-6 space-y-5"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5">
              <Wallet className="w-5 h-5 text-[#FE2C55]" />
              <h2 id="saque-form-title" className="font-display text-lg font-bold text-white">
                Formulário de Saque · Cartão
              </h2>
            </div>
            <span className="font-mono-num text-xs text-white/55">Mín. $15,00</span>
          </div>

          <div className="rounded-xl bg-[#25F4EE]/10 border border-[#25F4EE]/25 p-3.5 flex items-start gap-2.5 text-xs text-white/80">
            <ShieldCheck className="w-4 h-4 text-[#25F4EE] shrink-0 mt-0.5" />
            <span>
              Opção única por <strong>Cartão (modo tokenizado)</strong>: nenhum número completo, validade ou CVV é coletado ou armazenado.
            </span>
          </div>

          <form
            id="saque-form"
            name="saque-form"
            onSubmit={handleSubmit}
            className="space-y-4"
          >
            <div className="space-y-2">
              <label className="block text-xs font-medium text-white/60">
                Cartão de destino (tokenizado)
              </label>
              <div className="space-y-2">
                {TOKENIZED_CARD_PRESETS.map((card) => (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => {
                      setSelectedCard(card.id);
                      setErrorMsg('');
                    }}
                    className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl text-xs font-semibold border transition-colors flex items-center justify-between ${
                      selectedCard === card.id
                        ? 'bg-white text-black border-white'
                        : 'bg-white/[0.04] text-white/80 border-white/[0.08] hover:bg-white/[0.08]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-2">
                      <CreditCard className="w-4 h-4 shrink-0" />
                      <span className="font-mono-num">{card.label}</span>
                    </span>
                    <span className="text-[11px] opacity-75">
                      {selectedCard === card.id ? 'Selecionado' : 'Selecionar'}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="withdraw-holder" className="block text-xs font-medium text-white/60">
                Nome do titular no cartão
              </label>
              <input
                id="withdraw-holder"
                name="holderName"
                type="text"
                value={holderName}
                onChange={(e) => setHolderName(e.target.value)}
                placeholder="Nome do titular para identificação"
                maxLength={80}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/[0.08] text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#25F4EE]"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label htmlFor="withdraw-amount" className="text-xs font-medium text-white/60">
                  Valor em USD
                </label>
                <button
                  type="button"
                  onClick={() => setAmountInput(balanceUsd.toFixed(2))}
                  className="text-xs font-semibold text-[#25F4EE] hover:underline"
                >
                  Usar saldo ({formatUsd(balanceUsd)})
                </button>
              </div>
              <input
                id="withdraw-amount"
                name="amount"
                type="number"
                step="0.50"
                min="15"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                placeholder="15.00"
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/[0.06] border border-white/[0.08] font-mono-num text-sm text-white placeholder:text-white/35 focus:outline-none focus:border-[#25F4EE]"
              />
              <div className="flex items-center gap-2 pt-1">
                {[15, 25, 50].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setAmountInput(preset.toFixed(2))}
                    className="px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] font-mono-num text-xs text-white/80 transition-colors"
                  >
                    ${preset},00
                  </button>
                ))}
              </div>
            </div>

            {errorMsg && (
              <p role="alert" className="text-xs font-medium text-[#FE2C55]">
                {errorMsg}
              </p>
            )}
            {successMsg && (
              <p className="text-xs font-medium text-[#25F4EE] flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{successMsg}</span>
              </p>
            )}

            <button
              type="submit"
              disabled={balanceUsd < MIN_WITHDRAWAL_USD}
              className="w-full min-h-[46px] py-2.5 px-4 rounded-xl bg-[#FE2C55] hover:bg-[#E0244A] disabled:opacity-40 disabled:cursor-not-allowed text-sm font-bold text-white transition-colors"
            >
              {balanceUsd < MIN_WITHDRAWAL_USD
                ? `Mínimo de ${formatUsd(MIN_WITHDRAWAL_USD)} para sacar`
                : 'Solicitar saque no cartão'}
            </button>
          </form>
        </section>

        {/* Transaction History */}
        <div className="lg:col-span-7 rounded-2xl bg-[#111115] border border-white/[0.08] overflow-hidden">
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
                Complete as tarefas de vídeo ($0,50) e siga contas (+$2,00) para acumular seu saldo até $15,00.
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
    </div>
  );
}
