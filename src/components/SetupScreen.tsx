import { useState, type FormEvent } from 'react';
import { supabase } from '@/lib/supabase';
import { useData } from '@/lib/data';
import { Modal } from './ui';

const explainSaveError = (error: { code?: string; message?: string } | null, fallback: string): string => {
  if (!error) return fallback;
  if (error.code === '42501' || error.message?.includes('permission denied')) {
    return 'Supabaseの権限設定により保存できませんでした。ログイン状態を確認してもう一度試してください。';
  }
  if (error.code === '23505') return '同じ名前の家計簿がすでにあります。別の名前を入力してください。';
  if (error.message?.toLowerCase().includes('network')) return '通信に失敗しました。ネットワーク接続を確認してください。';
  return fallback;
};

const DEFAULT_CATEGORIES: { name: string; icon: string; color: string }[] = [
  { name: '食費', icon: '🍚', color: '#f97316' },
  { name: '日用品', icon: '🧻', color: '#14b8a6' },
  { name: '住宅費', icon: '🏠', color: '#3b82f6' },
  { name: '光熱費', icon: '💡', color: '#eab308' },
  { name: '通信費', icon: '📱', color: '#8b5cf6' },
  { name: '車関係', icon: '🚗', color: '#64748b' },
  { name: '子供関係', icon: '🧒', color: '#ec4899' },
  { name: '娯楽', icon: '🎮', color: '#ef4444' },
  { name: 'その他', icon: '✨', color: '#a3a3a3' },
];

export default function SetupScreen() {
  const { refresh } = useData();
  const [familyName, setFamilyName] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [goal, setGoal] = useState('30000');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showJoin, setShowJoin] = useState(false);
  const [joinCode, setJoinCode] = useState('');

  const createFamily = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!familyName.trim() || !displayName.trim()) {
      setError('家計簿の名前とあなたの呼び名を入力してください。');
      return;
    }

    setBusy(true);
    const { data: auth } = await supabase.auth.getUser();
    if (!auth.user) {
      setError('ログイン情報を確認できませんでした。いったんログインし直してください。');
      setBusy(false);
      return;
    }

    const familyId = crypto.randomUUID();
    const { error: famErr } = await supabase
      .from('families')
      .insert({ id: familyId, name: familyName.trim(), monthly_goal: Number(goal) || 30000 });
    if (famErr) {
      setError(explainSaveError(famErr, '家計簿を保存できませんでした。入力内容を確認してください。'));
      setBusy(false);
      return;
    }

    const { error: selfErr } = await supabase.from('family_members').upsert({
      family_id: familyId,
      user_id: auth.user.id,
      display_name: displayName.trim(),
      role: 'owner',
    }, { onConflict: 'family_id,user_id' });
    if (selfErr) {
      setError(explainSaveError(selfErr, 'あなたを家計簿のメンバーとして登録できませんでした。'));
      setBusy(false);
      return;
    }

    const { error: categoryErr } = await supabase.from('categories').insert(
      DEFAULT_CATEGORIES.map((c, i) => ({
        family_id: familyId,
        name: c.name,
        icon: c.icon,
        color: c.color,
        sort_order: i,
      })),
    );
    if (categoryErr) {
      setError(explainSaveError(categoryErr, '家計簿は作成されましたが、初期カテゴリを保存できませんでした。'));
      setBusy(false);
      return;
    }

    const { error: accountErr } = await supabase.from('accounts').insert([
      { family_id: familyId, name: '現金', type: 'cash', initial_balance: 0 },
      { family_id: familyId, name: '銀行口座', type: 'bank', initial_balance: 0 },
      { family_id: familyId, name: '電子マネー', type: 'ewallet', initial_balance: 0 },
    ]);
    if (accountErr) {
      setError(explainSaveError(accountErr, '家計簿は作成されましたが、初期口座を保存できませんでした。'));
      setBusy(false);
      return;
    }

    await refresh();
    setBusy(false);
  };

  const joinFamily = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { data, error } = await supabase.rpc('redeem_family_invite', {
      p_code: joinCode.trim(),
    });
    if (error || !data) {
      console.error('redeem invite failed', error);
      setError('招待コードが違うか、有効期限が切れています。パートナーに確認してください。');
      setBusy(false);
      return;
    }
    await refresh();
    setBusy(false);
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-sakura-100 via-sakura-50 to-white px-6 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-sakura-300 to-sakura-500 text-4xl shadow-lg shadow-sakura-200">
            💗
          </div>
          <h1 className="text-2xl font-extrabold text-sakura-600">JKRRS+ へようこそ！</h1>
          <p className="mt-1 text-sm font-bold text-sakura-400">家計簿をつくるか、パートナーの家計簿に参加しよう</p>
        </div>

        <div className="card animate-pop space-y-4">
          <form onSubmit={createFamily} className="space-y-3">
            <p className="label">あたらしい家計簿をつくる</p>
            <input className="input" placeholder="家計簿の名前（例：○○家の家計簿）" value={familyName} onChange={(e) => setFamilyName(e.target.value)} />
            <input className="input" placeholder="あなたの呼び名（例：おくさん／だんな）" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
            <input className="input" inputMode="numeric" placeholder="毎月の貯金目標（円）" value={goal} onChange={(e) => setGoal(e.target.value.replace(/[^0-9]/g, ''))} />
            <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">
              {busy ? 'ちょっとまってね…' : '家計簿をつくる'}
            </button>
          </form>

          <div className="flex items-center gap-3">
            <div className="h-px flex-1 bg-sakura-100" />
            <span className="text-xs font-bold text-sakura-300">または</span>
            <div className="h-px flex-1 bg-sakura-100" />
          </div>

          <button onClick={() => setShowJoin(true)} className="btn-soft w-full">
            パートナーの家計簿に参加する
          </button>

          {error && <p className="text-sm font-bold text-rose-500">{error}</p>}
        </div>
      </div>

      {showJoin && (
        <Modal title="パートナーの家計簿に参加" onClose={() => setShowJoin(false)}>
          <form onSubmit={joinFamily} className="space-y-3">
            <div>
              <label className="label">招待コード</label>
              <input
                className="input text-center text-xl font-extrabold tracking-[0.3em] uppercase"
                placeholder="ABC123"
                maxLength={6}
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
                required
              />
            </div>
            <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">
              {busy ? 'ちょっとまってね…' : '参加する'}
            </button>
            <p className="text-xs text-sakura-400">※ 招待コードは、パートナーの「設定」画面の「招待コードをつくる」から発行できます。</p>
          </form>
        </Modal>
      )}
    </div>
  );
}
