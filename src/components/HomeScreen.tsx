import { useMemo } from 'react';
import { useData } from '@/lib/data';

import { fmtYen, monthRange } from '@/lib/format';
import { ProgressBar } from './ui';

interface Props {
  month: string;
  onGoAdd: () => void;
}

export default function HomeScreen({ month, onGoAdd }: Props) {
  const {
    family,
    transactions,
    savings,
    members,
    accounts,
    categories,
  } = useData();

  // 口座ごとの残高
  const accountBalances = useMemo(() => {
    return accounts.map((account) => {
      const movement = transactions
        .filter((t) => t.account_id === account.id)
        .reduce(
          (sum, t) =>
            sum + (t.type === 'income' ? t.amount : -t.amount),
          0,
        );

      return {
        ...account,
        balance: account.initial_balance + movement,
      };
    });
  }, [accounts, transactions]);

  const stats = useMemo(() => {
    const { start, end } = monthRange(month);

    const inMonth = transactions.filter(
      (t) => t.date >= start && t.date <= end,
    );

    const income = inMonth
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);

    const expense = inMonth
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);

    const balance = accountBalances.reduce(
      (s, a) => s + a.balance,
      0,
    );

    const savingsTotal = savings.reduce(
      (s, sv) => s + sv.amount,
      0,
    );

    const thisMonthSaved = savings
      .filter((sv) => sv.month === `${month}-01`)
      .reduce((s, sv) => s + sv.amount, 0);

    const goal = family?.monthly_goal ?? 30000;
    const rate = goal > 0 ? (thisMonthSaved / goal) * 100 : 0;

    const byCat = new Map<string, number>();

    for (const t of inMonth) {
      if (t.type !== 'expense') continue;

      const key = t.category_id ?? 'none';

      byCat.set(key, (byCat.get(key) ?? 0) + t.amount);
    }

    const catData = [...byCat.entries()]
      .map(([id, amount]) => ({ id, amount }))
      .sort((a, b) => b.amount - a.amount);

    return {
      income,
      expense,
      balance,
      savingsTotal,
      thisMonthSaved,
      goal,
      rate,
      catData,
      remaining: income - expense,
    };
  }, [transactions, savings, accountBalances, family, month]);

  const pie = useMemo(() => {
    const total =
      stats.catData.reduce((s, c) => s + c.amount, 0) || 1;

    const colors = [
      '#ec4899',
      '#f97316',
      '#eab308',
      '#34d399',
      '#3b82f6',
      '#8b5cf6',
      '#ef4444',
      '#14b8a6',
      '#a3a3a3',
      '#64748b',
    ];

    let angle = 0;

    const segs = stats.catData.slice(0, 10).map((c, i) => {
      const frac = c.amount / total;

      const seg = {
        ...c,
        frac,
        color: colors[i % colors.length],
        start: angle,
      };

      angle += frac * 360;

      return seg;
    });

    return { segs, total };
  }, [stats.catData]);

  const catName = (id: string) =>
    id === 'none'
      ? '未分類'
      : categories.find((c) => c.id === id)?.name ?? 'その他';

  const goalRate = Math.round(stats.rate);

  return (
    <div className="space-y-4 p-4 pb-28">

      {/* 今月の収支 */}
      <div className="rounded-3xl bg-gradient-to-br from-sakura-400 to-sakura-500 p-5 text-white shadow-lg shadow-sakura-200">

        <p className="text-xs font-bold opacity-90">
          {month.replace('-', '年')}月 のおさいふ
        </p>

        <div className="mt-3 grid grid-cols-2 gap-3">

          <div className="rounded-2xl bg-white/15 p-3">
            <p className="text-[11px] font-bold">💰 今月の収入</p>
            <p className="mt-0.5 text-lg font-extrabold">
              {fmtYen(stats.income)}
            </p>
          </div>

          <div className="rounded-2xl bg-white/15 p-3">
            <p className="text-[11px] font-bold">🛍️ 今月の支出</p>
            <p className="mt-0.5 text-lg font-extrabold">
              {fmtYen(stats.expense)}
            </p>
          </div>

          <div className="rounded-2xl bg-white/15 p-3">
            <p className="text-[11px] font-bold">🏦 現在の貯金額</p>
            <p className="mt-0.5 text-lg font-extrabold">
              {fmtYen(stats.savingsTotal)}
            </p>
          </div>

          <div className="rounded-2xl bg-white/15 p-3">
            <p className="text-[11px] font-bold">📊 今月の収支</p>
            <p className="mt-0.5 text-lg font-extrabold">
              {fmtYen(stats.remaining)}
            </p>
          </div>

        </div>

        <button
          onClick={onGoAdd}
          className="mt-4 w-full rounded-full bg-white/25 py-2.5 text-sm font-extrabold"
        >
          ＋ 収支をきろくする
        </button>
      </div>

      {/* 口座ごとの残高 */}
      <div className="card">

        <div className="mb-3 flex items-center justify-between">
          <p className="text-sm font-extrabold text-sakura-700">
            🏦 みんなの口座残高
          </p>
          <span className="text-xs font-bold text-sakura-400">
            合計 {fmtYen(stats.balance)}
          </span>
        </div>

        {accountBalances.length === 0 ? (
          <p className="py-4 text-center text-xs font-bold text-sakura-300">
            まだ口座が登録されていません
          </p>
        ) : (
          <div className="space-y-2">

            {accountBalances.map((account) => (
              <div
                key={account.id}
                className="flex items-center justify-between rounded-2xl bg-sakura-50 p-3"
              >
                <div className="flex items-center gap-2">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-xl">
                    🏦
                  </span>

                  <div>
                    <p className="text-sm font-extrabold text-gray-700">
                      {account.name}
                    </p>
                    <p className="text-[10px] font-bold text-sakura-400">
                      {account.owner === members.find((m) => m.user_id === account.owner)?.user_id
                        ? '登録口座'
                        : '共通口座'}
                    </p>
                  </div>
                </div>

                <p className={`text-base font-extrabold ${
                  account.balance < 0
                    ? 'text-rose-500'
                    : 'text-sakura-600'
                }`}>
                  {fmtYen(account.balance)}
                </p>
              </div>
            ))}

          </div>
        )}

        <div className="mt-3 border-t border-pink-100 pt-3 text-right">
          <p className="text-xs font-bold text-sakura-400">
            💗 全口座合計
          </p>
          <p className="text-xl font-extrabold text-sakura-600">
            {fmtYen(stats.balance)}
          </p>
        </div>

      </div>

      {/* 貯金目標 */}
      <div className="card">

        <div className="mb-2 flex items-center justify-between">
          <p className="text-sm font-extrabold text-sakura-700">
            🎯 今月の貯金目標
          </p>
          <p className="text-xs font-bold text-sakura-400">
            達成率 {goalRate}%
          </p>
        </div>

        <ProgressBar percent={stats.rate} />

        <div className="mt-2 flex items-center justify-between text-xs font-bold">
          <span className="text-sakura-500">
            貯めた {fmtYen(stats.thisMonthSaved)}
          </span>
          <span className="text-sakura-400">
            目標 {fmtYen(stats.goal)}
          </span>
        </div>

        {goalRate >= 100 && (
          <p className="mt-2 rounded-2xl bg-mint-100 px-3 py-2 text-center text-xs font-bold text-mint-600">
            🎉 目標達成！えらい！
          </p>
        )}

      </div>

      {/* 支出グラフ */}
      <div className="card">

        <p className="mb-3 text-sm font-extrabold text-sakura-700">
          🥐 支出のわりばしグラフ
        </p>

        {stats.catData.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-6 text-center">
            <span className="text-4xl">🍓</span>
            <p className="text-sm font-bold text-sakura-300">
              まだ記録がありません
            </p>
          </div>
        ) : (
          <div className="flex items-center gap-4">

            <svg viewBox="0 0 42 42" className="h-32 w-32 -rotate-90 shrink-0">

              <circle
                cx="21"
                cy="21"
                r="15.9"
                fill="none"
                stroke="#ffe4f1"
                strokeWidth="7"
              />

              {pie.segs.map((s) => (
                <circle
                  key={s.id}
                  cx="21"
                  cy="21"
                  r="15.9"
                  fill="none"
                  stroke={s.color}
                  strokeWidth="7"
                  strokeDasharray={`${s.frac * 100} ${100 - s.frac * 100}`}
                  strokeDashoffset={25 - s.start / 100}
                />
              ))}

            </svg>

            <ul className="min-w-0 flex-1 space-y-1.5">

              {pie.segs.slice(0, 5).map((s) => (
                <li key={s.id} className="flex items-center gap-2 text-xs">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ background: s.color }}
                  />
                  <span className="min-w-0 flex-1 truncate font-bold text-gray-600">
                    {catName(s.id)}
                  </span>
                  <span className="font-extrabold text-gray-700">
                    {fmtYen(s.amount)}
                  </span>
                </li>
              ))}

            </ul>

          </div>
        )}

      </div>

      {/* 誰が記録した？ */}
      <div className="card">

        <p className="mb-3 text-sm font-extrabold text-sakura-700">
          👥 こんげつの記録だれがした？
        </p>

        {members.length === 0 ? (
          <p className="text-xs text-sakura-300">
            メンバーがいません
          </p>
        ) : (
          <div className="space-y-2">

            {members.map((m) => {
              const { start, end } = monthRange(month);

              const myTransactions = transactions.filter(
                (t) =>
                  t.payer === m.user_id &&
                  t.date >= start &&
                  t.date <= end,
              );

              const cnt = myTransactions.length;

              const sum = myTransactions
                .filter((t) => t.type === 'expense')
                .reduce((s, t) => s + t.amount, 0);

              return (
                <div
                  key={m.id}
                  className="flex items-center gap-3 rounded-2xl bg-sakura-50 p-3"
                >
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sakura-200 text-base">
                    {m.role === 'owner' ? '👑' : '🧑'}
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-extrabold text-gray-700">
                      {m.display_name}
                    </p>
                    <p className="text-[11px] font-bold text-sakura-300">
                      記録 {cnt} 件
                    </p>
                  </div>

                  <p className="text-sm font-extrabold text-sakura-600">
                    {fmtYen(sum)}
                  </p>
                </div>
              );
            })}

          </div>
        )}

      </div>

    </div>
  );
}