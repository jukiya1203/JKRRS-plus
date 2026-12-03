import { useState } from 'react';
import { Home, List, Baby, PiggyBank, Wallet, Settings, Plus } from 'lucide-react';
import HomeScreen from './HomeScreen';
import HistoryScreen from './HistoryScreen';
import ChildrenScreen from './ChildrenScreen';
import SavingsScreen from './SavingsScreen';
import AccountsScreen from './AccountsScreen';
import SettingsScreen from './SettingsScreen';
import TransactionModal from './TransactionModal';
import type { Transaction } from '@/lib/types';

type Tab = 'home' | 'history' | 'children' | 'savings' | 'accounts' | 'settings';

const TABS: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: 'home', label: 'ホーム', icon: Home },
  { id: 'history', label: 'きろく', icon: List },
  { id: 'savings', label: '貯金', icon: PiggyBank },
  { id: 'children', label: 'こども', icon: Baby },
  { id: 'accounts', label: '口座', icon: Wallet },
  { id: 'settings', label: '設定', icon: Settings },
];

export default function TabLayout() {
  const [tab, setTab] = useState<Tab>('home');
  const [addOpen, setAddOpen] = useState(false);
  const [editing, setEditing] = useState<Transaction | null>(null);

  const openAdd = () => { setEditing(null); setAddOpen(true); };
  const openEdit = (t: Transaction) => { setEditing(t); setAddOpen(true); };

  return (
    <div className="mx-auto min-h-screen max-w-md bg-sakura-50">
      <header className="sticky top-0 z-40 flex items-center justify-between bg-white/80 px-4 py-3 backdrop-blur-md">
        <h1 className="flex items-center gap-1.5 text-lg font-extrabold text-sakura-600">
          <span className="text-xl">💗</span> JKRRS+
        </h1>
        <p className="text-[10px] font-bold text-sakura-300">夫婦でつかう家計簿</p>
      </header>

      <main>
        {tab === 'home' && <HomeScreen month={currentMonth()} onGoAdd={openAdd} />}
        {tab === 'history' && <HistoryScreen onEdit={openEdit} />}
        {tab === 'children' && <ChildrenScreen />}
        {tab === 'savings' && <SavingsScreen />}
        {tab === 'accounts' && <AccountsScreen />}
        {tab === 'settings' && <SettingsScreen />}
      </main>

      {/* 追加ボタン */}
      <button
        onClick={openAdd}
        className="fixed bottom-24 right-1/2 z-40 flex h-14 w-14 translate-x-[calc(50%+128px)] items-center justify-center rounded-full bg-gradient-to-br from-sakura-400 to-sakura-600 text-white shadow-xl shadow-sakura-300 active:scale-90 transition-transform sm:right-1/2 sm:translate-x-[calc(50%+160px)]"
        aria-label="記録を追加"
      >
        <Plus size={26} strokeWidth={3} />
      </button>

      {/* 下部タブ */}
      <nav className="fixed inset-x-0 bottom-0 z-40 mx-auto flex max-w-md items-center justify-around border-t border-sakura-100 bg-white/95 px-1 pb-[env(safe-area-inset-bottom)] pt-1 backdrop-blur-md">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex flex-1 flex-col items-center gap-0.5 rounded-2xl py-1.5 transition-colors ${active ? 'text-sakura-500' : 'text-gray-300'}`}
            >
              <Icon size={20} strokeWidth={active ? 2.5 : 2} />
              <span className="text-[10px] font-bold">{t.label}</span>
            </button>
          );
        })}
      </nav>

      <TransactionModal open={addOpen} onClose={() => setAddOpen(false)} editing={editing} />
    </div>
  );
}

function currentMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}
