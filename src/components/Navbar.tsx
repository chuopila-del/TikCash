import { Briefcase, CheckSquare, Wallet, Link2, Gift, LogOut, ShieldCheck } from 'lucide-react';
import { AppTab } from '../types';
import { TikTokMark } from './TikTokMark';
import { formatUsd } from '../utils/format';

interface NavbarProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  balanceUsd: number;
  availableTasksCount: number;
  completedTasksCount: number;
  referralsCount: number;
  auditCount: number;
  isAdmin: boolean;
  userName: string;
  onSignOut: () => void;
}

export function Navbar({
  activeTab,
  onSelectTab,
  balanceUsd,
  availableTasksCount,
  completedTasksCount,
  referralsCount,
  auditCount,
  isAdmin,
  userName,
  onSignOut,
}: NavbarProps) {
  const navItems: { id: AppTab; label: string; count?: number }[] = [
    { id: 'tasks', label: 'Tarefas', count: availableTasksCount },
    { id: 'completed', label: 'Concluídas', count: completedTasksCount > 0 ? completedTasksCount : undefined },
    { id: 'referrals', label: 'Convidar (+$3)', count: referralsCount > 0 ? referralsCount : undefined },
    { id: 'wallet', label: 'Carteira' },
    ...(isAdmin
      ? [
          {
            id: 'review' as AppTab,
            label: 'Auditoria',
            count: auditCount > 0 ? auditCount : undefined,
          },
          { id: 'manage' as AppTab, label: 'Links' },
        ]
      : []),
  ];

  return (
    <>
      <header className="sticky top-0 z-30 h-16 bg-black/90 backdrop-blur-md border-b border-white/[0.08]">
        <div className="max-w-6xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => onSelectTab('tasks')}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FE2C55] rounded-lg"
          >
            <TikTokMark size={30} />
            <span className="font-display text-xl font-extrabold tracking-tight text-white">
              TikCash
            </span>
          </button>

          <nav
            aria-label="Navegação principal"
            className="hidden lg:flex items-center gap-5 text-sm font-semibold"
          >
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectTab(item.id)}
                  className={`py-1.5 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-white border-[#FE2C55]'
                      : 'text-white/60 border-transparent hover:text-white'
                  }`}
                >
                  {item.label}
                  {item.count !== undefined && (
                    <span className="font-mono-num ml-1.5 text-xs text-white/45">
                      {item.count}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onSelectTab('wallet')}
              className="min-h-[40px] px-4 py-2 rounded-xl bg-[#FE2C55] hover:bg-[#E0244A] transition-colors flex items-center gap-2 text-xs sm:text-sm font-bold text-white whitespace-nowrap shrink-0"
            >
              <Wallet className="w-4 h-4 shrink-0" />
              <span className="font-mono-num">{formatUsd(balanceUsd)}</span>
            </button>

            <button
              type="button"
              onClick={onSignOut}
              title={`Sair (${userName})`}
              aria-label={`Sair da conta ${userName}`}
              className="min-w-[40px] min-h-[40px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white/70 hover:text-white flex items-center justify-center transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      <nav
        aria-label="Menu mobile"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-black/95 backdrop-blur-md border-t border-white/[0.08] pb-safe"
      >
        <div className={`grid ${isAdmin ? 'grid-cols-6' : 'grid-cols-4'} h-14 items-center`}>
          <button
            type="button"
            onClick={() => onSelectTab('tasks')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
              activeTab === 'tasks' ? 'text-[#FE2C55]' : 'text-white/55'
            }`}
          >
            <Briefcase className="w-5 h-5" />
            <span className="text-[10px] font-medium whitespace-nowrap">Tarefas</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('completed')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
              activeTab === 'completed' ? 'text-[#FE2C55]' : 'text-white/55'
            }`}
          >
            <CheckSquare className="w-5 h-5" />
            <span className="text-[10px] font-medium whitespace-nowrap">Concluídas</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('referrals')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
              activeTab === 'referrals' ? 'text-[#25F4EE]' : 'text-white/55'
            }`}
          >
            <Gift className="w-5 h-5" />
            <span className="text-[10px] font-medium whitespace-nowrap">Convidar</span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('wallet')}
            className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
              activeTab === 'wallet' ? 'text-[#25F4EE]' : 'text-white/55'
            }`}
          >
            <Wallet className="w-5 h-5" />
            <span className="text-[10px] font-medium whitespace-nowrap">Carteira</span>
          </button>

          {isAdmin && (
            <>
              <button
                type="button"
                onClick={() => onSelectTab('review')}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
                  activeTab === 'review' ? 'text-[#25F4EE]' : 'text-white/55'
                }`}
              >
                <ShieldCheck className="w-5 h-5" />
                <span className="text-[10px] font-medium whitespace-nowrap">Auditoria</span>
              </button>

              <button
                type="button"
                onClick={() => onSelectTab('manage')}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 ${
                  activeTab === 'manage' ? 'text-white' : 'text-white/55'
                }`}
              >
                <Link2 className="w-5 h-5" />
                <span className="text-[10px] font-medium whitespace-nowrap">Links</span>
              </button>
            </>
          )}
        </div>
      </nav>
    </>
  );
}
