import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useData } from '@/lib/data';
import { fmtYen, monthLabel } from '@/lib/format';
import { AmountInput, EmptyState, Modal, SectionTitle, useToast } from './ui';

export default function SavingsScreen() {
  const { family, savings, accounts, refresh, userId } = useData();
  const toast = useToast();
  const [showModal, setShowModal] = useState(false);
  const [amount, setAmount] = useState('');
  const [accountId, setAccountId] = useState('');
  const [memo, setMemo] = useState('');
  const [goalEditing, setGoalEditing] = useState(false);
  const [goalValue, setGoalValue] = useState('');

  const now = new Date();
  const thisMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

  const total = useMemo(() => savings.reduce((s, sv) => s + sv.amount, 0), [savings]);
  const thisMonth = useMemo(
    () => savings.filter((sv) => sv.month === `${thisMonthKey}-01`).reduce((s, sv) => s + sv.amount, 0),
    [savings, thisMonthKey],
  );
  const goal = family?.monthly_goal ?? 30000;
  const rate = goal > 0 ? (thisMonth / goal) * 100 : 0;

  const monthlySeries = useMemo(() => {
    const map = new Map<string, number>();
    for (const sv of savings) {
      const key = sv.month.slice(0, 7);
      map.set(key, (map.get(key) ?? 0) + sv.amount);
    }
    return [...map.entries()].sort((a, b) => (a[0] < b[0] ? -1 : 1)).slice(-6);
  }, [savings]);

  if (!family) return null;

  const save = async (e: FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    if (!amt || amt <= 0) { toast.show('金額を入れてね！'); return; }
    const { error } = await supabase.from('savings').insert({
      family_id: family.id,
      month: `${thisMonthKey}-01`,
      amount: amt,
      account_id: accountId || null,
      memo: memo.trim() || null,
      created_by: userId,
    });
    if (error) { toast.show('保存できませんでした…'); return; }
    await refresh();
    setShowModal(false);
    setAmount('');
    setMemo('');
    toast.show('貯金できたね、えらい！🎉');
  };

  const remove = async (id: string) => {
    await supabase.from('savings').delete().eq('id', id);
    await refresh();
    toast.show('削除したよ');
  };

  const saveGoal = async () => {
    const amt = Number(goalValue);
    if (!amt || amt <= 0) { toast.show('目標金額を入れてね！'); return; }
    const { error } = await supabase.from('families').update({ monthly_goal: amt }).eq('id', family.id);
    if (!error) {
      await refresh();
      toast.show('目標を更新したよ！🎯');
    }
    setGoalEditing(false);
  };

  const maxBar = Math.max(...monthlySeries.map(([, v]) => v), goal, 1);

  return (
    <div className="space-y-4 p-4 pb-28">
      <div className="rounded-3xl bg-gradient-to-br from-mint-400 to-mint-600 p-5 text-white shadow-lg shadow-mint-100">
        <p className="text-xs font-bold opacity-90">🐷 ぜんぶの貯金</p>
        <p className="mt-1 text-3xl font-extrabold">{fmtYen(total)}</p>
        <div className="mt-4 rounded-2xl bg-white/20 p-3 backdrop-blur-sm">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>{now.getMonth() + 1}月の貯金 {fmtYen(thisMonth)}</span>
            <span>目標 {fmtYen(goal)}</span>
          </div>
          <div className="mt-2 h-3 overflow-hidden rounded-full bg-white/30">
            <div className="h-full rounded-full bg-white transition-all duration-500" style={{ width: `${Math.min(100, rate)}%` }} />
          </div>
          <p className="mt-1 text-right text-[11px] font-bold">達成率 {Math.round(rate)}%</p>
        </div>
      </div>

      <div className="card">
        <div className="flex items-center justify-between">
          <SectionTitle emoji="🎯">毎月の貯金目標</SectionTitle>
          <button onClick={() => { setGoalValue(String(goal)); setGoalEditing(true); }} className="text-xs font-bold text-sakura-500">目標をへんこう</button>
        </div>
        {rate >= 100 ? (
          <p className="rounded-2xl bg-mint-100 px-3 py-2 text-center text-xs font-bold text-mint-600">🎉 今月の目標達成済み！すごい！</p>
        ) : (
          <p className="text-xs font-bold text-sakura-400">あと {fmtYen(Math.max(0, goal - thisMonth))} で目標だよ💪</p>
        )}
      </div>

      <div className="card">
        <SectionTitle emoji="📈">ここ半年の貯金</SectionTitle>
        {monthlySeries.length === 0 ? (
          <p className="py-3 text-center text-xs font-bold text-sakura-300">まだ貯金のきろくがありません</p>
        ) : (
          <div className="flex items-end justify-between gap-2" style={{ height: 120 }}>
            {monthlySeries.map(([m, v]) => (
              <div key={m} className="flex flex-1 flex-col items-center gap-1">
                <span className="text-[10px] font-bold text-gray-500">{v >= 1000 ? `${Math.round(v / 1000)}k` : v}</span>
                <div
                  className="w-full max-w-[36px] rounded-t-xl bg-gradient-to-t from-mint-400 to-mint-100 transition-all"
                  style={{ height: `${Math.max(6, (v / maxBar) * 90)}px` }}
                />
                <span className="text-[10px] font-bold text-sakura-400">{monthLabel(m)}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="card">
        <div className="mb-2 flex items-center justify-between">
          <SectionTitle emoji="📒">貯金履歴</SectionTitle>
          <button onClick={() => setShowModal(true)} className="btn-soft flex items-center gap-1 text-xs">
            <Plus size={13} /> 貯金する
          </button>
        </div>
        {savings.length === 0 ? (
          <EmptyState emoji="🐷" text="貯金のきろくをしよう！" />
        ) : (
          <ul className="space-y-2">
            {savings.slice(0, 30).map((sv) => (
              <li key={sv.id} className="flex items-center gap-3 rounded-2xl bg-sakura-50 p-3">
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-mint-100 text-base">🐷</div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-gray-700">{fmtYen(sv.amount)}</p>
                  <p className="text-[11px] font-bold text-sakura-300">
                    {Number(sv.month.slice(5, 7))}月
                    {sv.memo ? ` · ${sv.memo}` : ''}
                    {sv.account_id ? ` · ${accounts.find((a) => a.id === sv.account_id)?.name ?? ''}` : ''}
                  </p>
                </div>
                <button onClick={() => remove(sv.id)} className="text-rose-300" aria-label="削除"><Trash2 size={15} /></button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {showModal && (
        <Modal title="貯金をきろく" onClose={() => setShowModal(false)}>
          <form onSubmit={save} className="space-y-3">
            <div>
              <label className="label">金額</label>
              <AmountInput value={amount} onChange={setAmount} />
            </div>
            <div>
              <label className="label">どの口座に？</label>
              <div className="flex flex-wrap gap-2">
                {accounts.map((a) => (
                  <button type="button" key={a.id} onClick={() => setAccountId(accountId === a.id ? '' : a.id)} className={`chip ${accountId === a.id ? 'bg-mint-500 text-white' : 'bg-gray-100 text-gray-500'}`}>
                    {a.type === 'cash' ? '💵' : a.type === 'bank' ? '🏦' : '💳'} {a.name}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">メモ（任意）</label>
              <input className="input" value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="例：ボーナスから" />
            </div>
            <button type="submit" className="btn-primary w-full">貯金をきろく🎉</button>
          </form>
        </Modal>
      )}

      {goalEditing && (
        <Modal title="毎月の貯金目標を変更" onClose={() => setGoalEditing(false)}>
          <div className="space-y-3">
            <div>
              <label className="label">目標金額（毎月）</label>
              <AmountInput value={goalValue} onChange={setGoalValue} />
            </div>
            <button onClick={saveGoal} className="btn-primary w-full">保存する</button>
          </div>
        </Modal>
      )}

      {toast.node}
    </div>
  );
}
