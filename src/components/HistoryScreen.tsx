import { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Pencil } from 'lucide-react';
import { useData } from '@/lib/data';
import { addMonths, dateLabel, fmtYen, monthLabel } from '@/lib/format';
import { EmptyState, Segmented } from './ui';
import type { Transaction } from '@/lib/types';

interface Props {
  onEdit: (t: Transaction) => void;
}

export default function HistoryScreen({ onEdit }: Props) {
  const { transactions, categories, accounts, members, children } = useData();
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [mode, setMode] = useState<'month' | 'year'>('month');

  const list = useMemo(() => {
    if (mode === 'month') return transactions.filter((t) => t.date.startsWith(month));
    const year = month.slice(0, 4);
    return transactions.filter((t) => t.date.startsWith(year));
  }, [transactions, month, mode]);

  const income = list.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = list.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

  const shift = (delta: number) => {
    if (mode === 'month') setMonth(addMonths(month, delta));
    else {
      const y = Number(month.slice(0, 4)) + delta;
      setMonth(`${y}-${month.slice(5, 7)}`);
    }
  };

  const catOf = (id: string | null) => categories.find((c) => c.id === id);
  const accOf = (id: string | null) => accounts.find((a) => a.id === id);
  const memberOf = (id: string | null) => members.find((m) => m.user_id === id)?.display_name ?? '';
  const childOf = (id: string | null) => children.find((c) => c.id === id);

  return (
    <div className="space-y-4 p-4 pb-28">
      <div className="flex items-center justify-between">
        <button onClick={() => shift(-1)} className="rounded-full bg-white p-2 text-sakura-500 shadow-sm active:scale-90 transition-transform" aria-label="まえの月">
          <ChevronLeft size={18} />
        </button>
        <h2 className="text-lg font-extrabold text-sakura-700">
          {mode === 'month' ? `${Number(month.slice(0, 4))}年 ${monthLabel(month)}` : `${month.slice(0, 4)}年`}
        </h2>
        <button onClick={() => shift(1)} className="rounded-full bg-white p-2 text-sakura-500 shadow-sm active:scale-90 transition-transform" aria-label="つぎの月">
          <ChevronRight size={18} />
        </button>
      </div>

      <Segmented
        value={mode}
        onChange={setMode}
        options={[
          { value: 'month' as const, label: '月ごと' },
          { value: 'year' as const, label: '年ごと' },
        ]}
      />

      <div className="card flex items-center justify-around py-3">
        <div className="text-center">
          <p className="text-[11px] font-bold text-sakura-300">収入</p>
          <p className="text-base font-extrabold text-mint-600">+{fmtYen(income)}</p>
        </div>
        <div className="h-8 w-px bg-sakura-100" />
        <div className="text-center">
          <p className="text-[11px] font-bold text-sakura-300">支出</p>
          <p className="text-base font-extrabold text-sakura-600">-{fmtYen(expense)}</p>
        </div>
        <div className="h-8 w-px bg-sakura-100" />
        <div className="text-center">
          <p className="text-[11px] font-bold text-sakura-300">差引</p>
          <p className={`text-base font-extrabold ${income - expense < 0 ? 'text-rose-500' : 'text-gray-700'}`}>{fmtYen(income - expense)}</p>
        </div>
      </div>

      {list.length === 0 ? (
        <EmptyState emoji="📭" text="この期間のきろくはまだないよ" />
      ) : (
        <ul className="space-y-2">
          {list.map((t) => {
            const cat = catOf(t.category_id);
            return (
              <li key={t.id}>
                <button
                  onClick={() => onEdit(t)}
                  className="card flex w-full items-center gap-3 p-3 text-left active:scale-[0.98] transition-transform"
                >
                  <div
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl text-lg"
                    style={{ background: `${cat?.color ?? '#a3a3a3'}22` }}
                  >
                    {cat?.icon ?? '✨'}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-extrabold text-gray-700">
                      {cat?.name ?? '未分類'}
                      {t.child_id && childOf(t.child_id) ? <span className="ml-1 text-sakura-400">· {childOf(t.child_id)!.name}</span> : null}
                    </p>
                    <p className="truncate text-[11px] font-bold text-sakura-300">
                      {dateLabel(t.date)}
                      {accOf(t.account_id) ? ` · ${accOf(t.account_id)!.name}` : ''}
                      {memberOf(t.payer) ? ` · ${memberOf(t.payer)}` : ''}
                      {t.note ? ` · ${t.note}` : ''}
                    </p>
                  </div>
                  <p className={`shrink-0 text-sm font-extrabold ${t.type === 'income' ? 'text-mint-600' : 'text-gray-700'}`}>
                    {t.type === 'income' ? '+' : '-'}{fmtYen(t.amount)}
                  </p>
                  <Pencil size={13} className="shrink-0 text-sakura-200" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
