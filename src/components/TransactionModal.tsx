import { useEffect, useState, type FormEvent } from 'react';
import { Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useData } from '@/lib/data';
import { todayISO, AmountInput, Modal, Segmented, useToast } from './ui';
import type { Transaction, TxType } from '@/lib/types';

interface Props {
  open: boolean;
  onClose: () => void;
  editing?: Transaction | null;
}

export default function TransactionModal({ open, onClose, editing }: Props) {
  const { family, userId, refresh, accounts } = useData();
  const toast = useToast();

  const [type, setType] = useState<TxType>('expense');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState('');
  const [usedBy, setUsedBy] = useState('共通');
  const [paymentMethod, setPaymentMethod] = useState('現金');
  const [accountId, setAccountId] = useState('');
  const [memo, setMemo] = useState('');
  const [date, setDate] = useState(todayISO());
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;

    if (editing) {
      setType(editing.type);
      setAmount(String(editing.amount));
      setCategory((editing as any).category ?? '');
      setUsedBy((editing as any).used_by ?? editing.payer ?? '共通');
      setPaymentMethod((editing as any).payment_method ?? '現金');
      setAccountId(editing.account_id ?? '');
      setMemo((editing as any).memo ?? editing.note ?? '');
      setDate((editing as any).transaction_date ?? editing.date);
    } else {
      setType('expense');
      setAmount('');
      setCategory('');
      setUsedBy('共通');
      setPaymentMethod('現金');
      setAccountId('');
      setMemo('');
      setDate(todayISO());
    }
  }, [open, editing]);

  if (!open || !family) return null;

  const save = async (e: FormEvent) => {
    e.preventDefault();

    const amt = Number(amount);

    if (!amt || amt <= 0) {
      toast.show('金額を入れてね！');
      return;
    }

    if (!userId) {
      toast.show('ログイン情報が確認できません');
      return;
    }

    setBusy(true);

    const payload = {
      household_id: family.id,
      user_id: userId,
      type,
      amount: amt,
      category: category.trim() || null,
      used_by: usedBy,
      payment_method: paymentMethod,
      account_id: accountId || null,
      memo: memo.trim() || null,
      transaction_date: date,
    };

    const { error } = editing
      ? await supabase
          .from('transactions')
          .update(payload)
          .eq('id', editing.id)
          .eq('household_id', family.id)
      : await supabase
          .from('transactions')
          .insert(payload);

    setBusy(false);

    if (error) {
      console.error('取引保存エラー:', error);
      toast.show('保存できませんでした。もう一度確認してね');
      return;
    }

    await refresh();
    toast.show(editing ? '更新したよ！' : 'きろくしたよ！✨');
    onClose();
  };

  const remove = async () => {
    if (!editing) return;

    if (!window.confirm('この記録を削除していい？')) return;

    setBusy(true);

    const { error } = await supabase
      .from('transactions')
      .delete()
      .eq('id', editing.id)
      .eq('household_id', family.id);

    setBusy(false);

    if (error) {
      console.error('取引削除エラー:', error);
      toast.show('削除できませんでした');
      return;
    }

    await refresh();
    toast.show('削除したよ');
    onClose();
  };

  return (
    <>
      <Modal
        title={editing ? 'きろくを編集' : 'あたらしいきろく'}
        onClose={onClose}
      >
        <form onSubmit={save} className="space-y-4">

          <Segmented
            value={type}
            onChange={setType}
            options={[
              { value: 'expense' as TxType, label: '🛍️ 支出' },
              { value: 'income' as TxType, label: '💰 収入' },
            ]}
          />

          <div>
            <label className="label">金額</label>
            <AmountInput value={amount} onChange={setAmount} />
          </div>

          <div>
            <label className="label">カテゴリ</label>
            <input
              className="input"
              placeholder="例：食費、給料、日用品"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            />
          </div>

          <div>
            <label className="label">だれのお金？</label>
            <div className="flex flex-wrap gap-2">
              {['共通', '自分', '相手', '子供'].map((item) => (
                <button
                  type="button"
                  key={item}
                  onClick={() => setUsedBy(item)}
                  className={`chip ${
                    usedBy === item
                      ? 'bg-sakura-500 text-white'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="label">
              {type === 'expense' ? '💳 支払い元の口座' : '💰 入金先の口座'}
            </label>

            <select
              className="input"
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
            >
              <option value="">選択しない</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>

            {accounts.length === 0 && (
              <p className="mt-1 text-xs text-gray-400">
                まだ口座が登録されていないよ
              </p>
            )}
          </div>

          <div>
            <label className="label">支払い方法</label>
            <div className="flex flex-wrap gap-2">
              {['現金', 'クレジットカード', '電子マネー', '振込', 'その他'].map((item) => (
                <button
                  type="button"
                  key={item}
                  onClick={() => setPaymentMethod(item)}
                  className={`chip ${
                    paymentMethod === item
                      ? 'bg-sakura-500 text-white'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  {item}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">ひづけ</label>
              <input
                type="date"
                className="input"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            <div>
              <label className="label">メモ</label>
              <input
                className="input"
                placeholder="例：スーパー"
                value={memo}
                onChange={(e) => setMemo(e.target.value)}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="btn-primary w-full disabled:opacity-60"
          >
            {busy ? 'ほかん中…' : editing ? '更新する' : 'きろくする✨'}
          </button>

          {editing && (
            <button
              type="button"
              onClick={remove}
              disabled={busy}
              className="flex w-full items-center justify-center gap-1 rounded-full py-2 text-sm font-bold text-rose-400"
            >
              <Trash2 size={14} />
              このきろくを削除
            </button>
          )}

        </form>
      </Modal>

      {toast.node}
    </>
  );
}