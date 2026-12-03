import { useMemo, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useData } from '@/lib/data';
import { dateLabel, fmtYen, monthRange, CHILD_ITEM_PRESETS } from '@/lib/format';
import { AmountInput, EmptyState, Modal, SectionTitle, useToast } from './ui';
import type { Child } from '@/lib/types';

export default function ChildrenScreen() {
  const { family, children, childExpenses, members, refresh, userId } = useData();
  const toast = useToast();
  const [showChildModal, setShowChildModal] = useState(false);
  const [editingChild, setEditingChild] = useState<Child | null>(null);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('👶');
  const [birth, setBirth] = useState('');
  const [allowance, setAllowance] = useState('');

  const [selectedChild, setSelectedChild] = useState<string | null>(null);
  const [showExpModal, setShowExpModal] = useState(false);
  const [item, setItem] = useState(CHILD_ITEM_PRESETS[0]);
  const [amount, setAmount] = useState('');
  const [memo, setMemo] = useState('');

  const icons = ['👶', '🧒', '👧', '👦', '🐣', '🐰', '🐻', '🌟'];

  const monthKey = useMemo(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  }, []);
  const { start, end } = monthRange(monthKey);

  const thisMonth = useMemo(
    () => childExpenses.filter((e) => e.date >= start && e.date <= end),
    [childExpenses, start, end],
  );

  const monthlyByChild = useMemo(() => {
    const map = new Map<string, number>();
    for (const e of thisMonth) map.set(e.child_id, (map.get(e.child_id) ?? 0) + e.amount);
    return map;
  }, [thisMonth]);

  const itemTotals = useMemo(() => {
    const list = selectedChild ? thisMonth.filter((e) => e.child_id === selectedChild) : thisMonth;
    const map = new Map<string, number>();
    for (const e of list) map.set(e.item, (map.get(e.item) ?? 0) + e.amount);
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [thisMonth, selectedChild]);

  if (!family) return null;

  const openChildModal = (c: Child | null) => {
    setEditingChild(c);
    setName(c?.name ?? '');
    setIcon(c?.icon ?? '👶');
    setBirth(c?.birth_date ?? '');
    setAllowance(c ? String(c.allowance) : '');
    setShowChildModal(true);
  };

  const saveChild = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const payload = {
      family_id: family.id,
      name: name.trim(),
      icon,
      birth_date: birth || null,
      allowance: Number(allowance) || 0,
    };
    const { error } = editingChild
      ? await supabase.from('children').update(payload).eq('id', editingChild.id)
      : await supabase.from('children').insert(payload);
    if (error) { toast.show('保存できませんでした…'); return; }
    await refresh();
    setShowChildModal(false);
    toast.show(editingChild ? '更新したよ！' : 'こどもを登録したよ！🎀');
  };

  const removeChild = async (c: Child) => {
    await supabase.from('children').delete().eq('id', c.id);
    await refresh();
    setShowChildModal(false);
    toast.show('削除したよ');
  };

  const openExpModal = (childId: string) => {
    setSelectedChild(childId);
    setItem(CHILD_ITEM_PRESETS[0]);
    setAmount('');
    setMemo('');
    setShowExpModal(true);
  };

  const saveExpense = async (e: FormEvent) => {
    e.preventDefault();
    if (!selectedChild || !Number(amount)) { toast.show('金額を入れてね！'); return; }
    const { error } = await supabase.from('child_expenses').insert({
      family_id: family.id,
      child_id: selectedChild,
      item: memo.trim() || item,
      amount: Number(amount),
      recorded_by: userId,
    });
    if (error) { toast.show('保存できませんでした…'); return; }
    await refresh();
    setShowExpModal(false);
    toast.show('きろくしたよ！🍼');
  };

  const removeExpense = async (id: string) => {
    await supabase.from('child_expenses').delete().eq('id', id);
    await refresh();
    toast.show('削除したよ');
  };

  const childOf = (id: string) => children.find((c) => c.id === id);
  const memberOf = (id: string | null) => members.find((m) => m.user_id === id)?.display_name ?? '';

  const activeChild = selectedChild ? childOf(selectedChild) : undefined;

  return (
    <div className="space-y-4 p-4 pb-28">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-extrabold text-sakura-700">🧒 こども管理</h2>
        <button onClick={() => openChildModal(null)} className="btn-soft flex items-center gap-1 text-sm">
          <Plus size={14} /> こどもを追加
        </button>
      </div>

      {children.length === 0 ? (
        <div className="card"><EmptyState emoji="🍼" text="こどもを登録して、こどもにかかったお金をきろくしよう！" /></div>
      ) : (
        <div className="space-y-3">
          {children.map((c) => (
            <div key={c.id} className="card">
              <div className="flex items-center gap-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sakura-100 text-2xl">{c.icon}</div>
                <div className="min-w-0 flex-1">
                  <p className="text-base font-extrabold text-gray-700">{c.name}</p>
                  <p className="text-[11px] font-bold text-sakura-300">
                    {c.birth_date ? `${new Date(c.birth_date).getFullYear()}年生まれ · ` : ''}お小遣い 月{fmtYen(c.allowance)}
                  </p>
                </div>
                <button onClick={() => openChildModal(c)} className="text-xs font-bold text-sakura-400">編集</button>
              </div>
              <div className="mt-3 rounded-2xl bg-sakura-50 p-3">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-bold text-sakura-600">今月つかった金額</p>
                  <p className="text-base font-extrabold text-sakura-600">{fmtYen(monthlyByChild.get(c.id) ?? 0)}</p>
                </div>
              </div>
              <button onClick={() => openExpModal(c.id)} className="btn-primary mt-3 w-full text-sm">＋ 支出をきろく</button>
              <button onClick={() => setSelectedChild(selectedChild === c.id ? null : c.id)} className="mt-2 w-full text-center text-xs font-bold text-sakura-400">
                {selectedChild === c.id ? 'きろくをとじる' : 'きろくをみる'}
              </button>
              {selectedChild === c.id && (
                <ul className="mt-2 space-y-1.5">
                  {childExpenses
                    .filter((e) => e.child_id === c.id)
                    .slice(0, 10)
                    .map((e) => (
                      <li key={e.id} className="flex items-center gap-2 rounded-xl bg-white p-2 text-xs">
                        <span className="font-bold text-gray-600">{e.item}</span>
                        <span className="text-sakura-300">{dateLabel(e.date)} · {memberOf(e.recorded_by)}</span>
                        <span className="ml-auto font-extrabold text-gray-700">{fmtYen(e.amount)}</span>
                        <button onClick={() => removeExpense(e.id)} className="text-rose-300" aria-label="削除"><Trash2 size={13} /></button>
                      </li>
                    ))}
                  {childExpenses.filter((e) => e.child_id === c.id).length === 0 && (
                    <li className="py-2 text-center text-[11px] font-bold text-sakura-300">まだきろくがありません</li>
                  )}
                </ul>
              )}
            </div>
          ))}
        </div>
      )}

      {children.length > 0 && (
        <div className="card">
          <SectionTitle emoji="📊">今月のこども支出の内わけ{activeChild ? `（${activeChild.name}）` : '（ぜんぶ）'}</SectionTitle>
          {itemTotals.length === 0 ? (
            <p className="py-3 text-center text-xs font-bold text-sakura-300">まだきろくがありません</p>
          ) : (
            <ul className="space-y-2">
              {itemTotals.map(([itemName, amt]) => {
                const total = itemTotals.reduce((s, [, v]) => s + v, 0) || 1;
                return (
                  <li key={itemName}>
                    <div className="mb-0.5 flex items-center justify-between text-xs font-bold">
                      <span className="text-gray-600">{itemName}</span>
                      <span className="text-gray-700">{fmtYen(amt)}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-sakura-100">
                      <div className="h-full rounded-full bg-sakura-400" style={{ width: `${(amt / total) * 100}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}

      {showChildModal && (
        <Modal title={editingChild ? 'こどもを編集' : 'こどもを追加'} onClose={() => setShowChildModal(false)}>
          <form onSubmit={saveChild} className="space-y-3">
            <div>
              <label className="label">アイコン</label>
              <div className="flex flex-wrap gap-2">
                {icons.map((i) => (
                  <button type="button" key={i} onClick={() => setIcon(i)} className={`h-10 w-10 rounded-2xl text-xl ${icon === i ? 'bg-sakura-500' : 'bg-gray-100'}`}>{i}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">なまえ</label>
              <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="例：ハナ" required />
            </div>
            <div>
              <label className="label">生年月日（任意）</label>
              <input type="date" className="input" value={birth} onChange={(e) => setBirth(e.target.value)} />
            </div>
            <div>
              <label className="label">お小遣い（月額・任意）</label>
              <AmountInput value={allowance} onChange={setAllowance} />
            </div>
            <button type="submit" className="btn-primary w-full">保存する</button>
            {editingChild && (
              <button type="button" onClick={() => removeChild(editingChild)} className="flex w-full items-center justify-center gap-1 rounded-full py-2 text-sm font-bold text-rose-400">
                <Trash2 size={14} /> 削除
              </button>
            )}
          </form>
        </Modal>
      )}

      {showExpModal && (
        <Modal title="こどもの支出をきろく" onClose={() => setShowExpModal(false)}>
          <form onSubmit={saveExpense} className="space-y-3">
            <div>
              <label className="label">なににお金をつかった？</label>
              <div className="flex flex-wrap gap-2">
                {CHILD_ITEM_PRESETS.map((p) => (
                  <button type="button" key={p} onClick={() => setItem(p)} className={`chip ${item === p ? 'bg-sakura-500 text-white' : 'bg-gray-100 text-gray-500'}`}>{p}</button>
                ))}
              </div>
            </div>
            <div>
              <label className="label">金額</label>
              <AmountInput value={amount} onChange={setAmount} />
            </div>
            <div>
              <label className="label">メモ（任意・項目のかわりにも使えます）</label>
              <input className="input" value={memo} onChange={(e) => setMemo(e.target.value)} placeholder="例：イベント用の服" />
            </div>
            <button type="submit" className="btn-primary w-full">きろくする</button>
          </form>
        </Modal>
      )}

      {toast.node}
    </div>
  );
}
