import { useEffect, useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useData } from '@/lib/data';
import { fmtYen } from '@/lib/format';
import { AmountInput, EmptyState, Modal, SectionTitle, useToast } from './ui';

interface DbAccount {
  id: string;
  household_id: string;
  owner_user_id: string | null;
  bank_name: string;
  account_name: string;
  balance: number;
  created_at: string;
}

export default function AccountsScreen() {
  const { family, userId, refresh } = useData();
  const toast = useToast();

  const [accounts, setAccounts] = useState<DbAccount[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [editing, setEditing] = useState<DbAccount | null>(null);
  const [bankName, setBankName] = useState('');
  const [accountName, setAccountName] = useState('');
  const [ownerMode, setOwnerMode] = useState<'shared' | 'me'>('shared');
  const [balance, setBalance] = useState('');
  const [loading, setLoading] = useState(false);

  const loadAccounts = async () => {
    if (!family) return;

    setLoading(true);

    const { data, error } = await supabase
      .from('accounts')
      .select('*')
      .eq('household_id', family.id)
      .order('created_at', { ascending: false });

    if (error) {
      toast.show('口座を読み込めませんでした');
      setLoading(false);
      return;
    }

    setAccounts((data ?? []) as DbAccount[]);
    setLoading(false);
  };

  useEffect(() => {
    loadAccounts();
  }, [family?.id]);

  if (!family) return null;

  const total = accounts.reduce(
    (sum, account) => sum + Number(account.balance || 0),
    0
  );

  const openModal = (account: DbAccount | null) => {
    setEditing(account);
    setBankName(account?.bank_name ?? '');
    setAccountName(account?.account_name ?? '');
    setOwnerMode(
      account?.owner_user_id === userId ? 'me' : 'shared'
    );
    setBalance(account ? String(account.balance) : '');
    setShowModal(true);
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();

    if (!accountName.trim()) {
      toast.show('口座名を入れてね！');
      return;
    }

    const payload = {
      household_id: family.id,
      owner_user_id: ownerMode === 'me' ? userId : null,
      bank_name: bankName.trim(),
      account_name: accountName.trim(),
      balance: Number(balance) || 0,
    };

    const { error } = editing
      ? await supabase
          .from('accounts')
          .update(payload)
          .eq('id', editing.id)
      : await supabase
          .from('accounts')
          .insert(payload);

    if (error) {
      console.error(error);
      toast.show('保存できませんでした');
      return;
    }

    await loadAccounts();
    await refresh();

    setShowModal(false);
    toast.show(editing ? '更新したよ！' : '口座を追加したよ！🏦');
  };

  const remove = async (account: DbAccount) => {
    const { error } = await supabase
      .from('accounts')
      .delete()
      .eq('id', account.id);

    if (error) {
      console.error(error);
      toast.show('削除できませんでした');
      return;
    }

    await loadAccounts();
    await refresh();

    setShowModal(false);
    toast.show('削除したよ！');
  };

  return (
    <div className="space-y-4 p-4 pb-28">

      <div className="rounded-3xl bg-gradient-to-br from-sky-400 to-blue-500 p-5 text-white shadow-lg">
        <p className="text-xs font-bold">🏦 おさいふのぜんぶ</p>
        <p className="mt-1 text-3xl font-extrabold">
          {fmtYen(total)}
        </p>
      </div>

      <div className="flex items-center justify-between">
        <h2 className="text-sm font-extrabold text-sakura-700">
          口座いちらん
        </h2>

        <button
          onClick={() => openModal(null)}
          className="btn-soft flex items-center gap-1 text-xs"
        >
          <Plus size={13} />
          口座を追加
        </button>
      </div>

      {loading ? (
        <div className="card p-5 text-center text-sm">
          読み込み中...
        </div>
      ) : accounts.length === 0 ? (
        <div className="card">
          <EmptyState emoji="🏦" text="口座を登録しよう！" />
        </div>
      ) : (
        <ul className="space-y-2">
          {accounts.map((account) => (
            <li key={account.id}>
              <button
                onClick={() => openModal(account)}
                className="card flex w-full items-center gap-3 p-3 text-left"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-50 text-lg">
                  🏦
                </div>

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-extrabold text-gray-700">
                    {account.account_name}
                  </p>

                  <p className="text-[11px] text-sakura-300">
                    {account.bank_name || '銀行名未設定'}
                    {' ・ '}
                    {account.owner_user_id
                      ? account.owner_user_id === userId
                        ? 'わたし個人'
                        : '相手個人'
                      : '夫婦の共通'}
                  </p>
                </div>

                <p className="shrink-0 text-sm font-extrabold text-gray-700">
                  {fmtYen(Number(account.balance))}
                </p>
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="card">
        <SectionTitle emoji="💰">
          口座管理
        </SectionTitle>
        <p className="text-xs leading-relaxed text-sakura-400">
          夫婦の共通口座と、それぞれの個人口座を分けて管理できるよ！
        </p>
      </div>

      {showModal && (
        <Modal
          title={editing ? '口座を編集' : '口座を追加'}
          onClose={() => setShowModal(false)}
        >
          <form onSubmit={save} className="space-y-3">

            <div>
              <label className="label">銀行・金融機関名</label>
              <input
                className="input"
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="例：ゆうちょ銀行"
              />
            </div>

            <div>
              <label className="label">口座名</label>
              <input
                className="input"
                value={accountName}
                onChange={(e) => setAccountName(e.target.value)}
                placeholder="例：生活費口座"
                required
              />
            </div>

            <div>
              <label className="label">だれのおさいふ？</label>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setOwnerMode('shared')}
                  className={`rounded-full py-3 text-xs font-bold ${
                    ownerMode === 'shared'
                      ? 'bg-pink-400 text-white'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  夫婦の共通
                </button>

                <button
                  type="button"
                  onClick={() => setOwnerMode('me')}
                  className={`rounded-full py-3 text-xs font-bold ${
                    ownerMode === 'me'
                      ? 'bg-pink-400 text-white'
                      : 'bg-gray-100 text-gray-500'
                  }`}
                >
                  わたし個人
                </button>
              </div>
            </div>

            <div>
              <label className="label">現在の残高</label>
              <AmountInput
                value={balance}
                onChange={setBalance}
              />
            </div>

            <button
              type="submit"
              className="btn-primary w-full"
            >
              保存する
            </button>

            {editing && (
              <button
                type="button"
                onClick={() => remove(editing)}
                className="flex w-full items-center justify-center gap-1 rounded-full py-2 text-sm font-bold text-rose-400"
              >
                <Trash2 size={14} />
                この口座を削除
              </button>
            )}

          </form>
        </Modal>
      )}

      {toast.node}
    </div>
  );
}
