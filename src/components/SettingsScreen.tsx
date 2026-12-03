import { useState } from 'react';
import { LogOut, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useData } from '@/lib/data';
import { useAuth } from '@/lib/useAuth';
import { fmtYen } from '@/lib/format';
import { AmountInput, Modal, SectionTitle, useToast } from './ui';

export default function SettingsScreen() {
  const { family, members, userId, refresh } = useData();
  const { signOut, user } = useAuth();
  const toast = useToast();
  const [showGoal, setShowGoal] = useState(false);
  const [goalValue, setGoalValue] = useState('');
  const [inviteCode, setInviteCode] = useState<string | null>(null);
  const [inviteBusy, setInviteBusy] = useState(false);

  if (!family) return null;

  const partner = members.find((m) => m.user_id !== userId);

  const saveGoal = async () => {
    const amt = Number(goalValue);
    if (!amt || amt <= 0) { toast.show('金額を入れてね！'); return; }
    await supabase.from('families').update({ monthly_goal: amt }).eq('id', family.id);
    await refresh();
    setShowGoal(false);
    toast.show('保存したよ！');
  };

  const doSignOut = async () => {
    await signOut();
  };

  return (
    <div className="space-y-4 p-4 pb-28">
      <div className="card">
        <SectionTitle emoji="🏡">家計簿の情報</SectionTitle>
        <div className="space-y-2 text-sm font-bold text-gray-700">
          <div className="flex justify-between"><span className="text-sakura-400">なまえ</span><span>{family.name}</span></div>
          <div className="flex justify-between"><span className="text-sakura-400">毎月の貯金目標</span><span>{fmtYen(family.monthly_goal)}</span></div>
        </div>
        <button onClick={() => { setGoalValue(String(family.monthly_goal)); setShowGoal(true); }} className="btn-soft mt-3 w-full text-sm">
          貯金目標をへんこう
        </button>
      </div>

      <div className="card">
        <div className="mb-2 flex items-center gap-1.5">
          <Users size={15} className="text-sakura-500" />
          <p className="text-sm font-extrabold text-sakura-700">家族メンバー</p>
        </div>
        <ul className="space-y-2">
          {members.map((m) => (
            <li key={m.id} className="flex items-center gap-3 rounded-2xl bg-sakura-50 p-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-sakura-200 text-base">{m.role === 'owner' ? '👑' : '🧑'}</div>
              <div className="flex-1">
                <p className="text-sm font-extrabold text-gray-700">{m.display_name}{m.user_id === userId ? '（わたし）' : ''}</p>
                <p className="text-[10px] font-bold text-sakura-300">{m.user_id === userId ? user?.email ?? '' : 'パートナー'}</p>
              </div>
            </li>
          ))}
        </ul>
        {!partner && (
          <div className="mt-3 rounded-2xl bg-sakura-50 p-3">
            <p className="text-xs font-bold text-sakura-500">💌 パートナーを招待しよう</p>
            {inviteCode ? (
              <div className="mt-2">
                <p className="text-center text-2xl font-extrabold tracking-[0.3em] text-sakura-600">{inviteCode}</p>
                <p className="mt-1 text-[11px] leading-relaxed text-sakura-400">
                  この招待コードをパートナーに教えてね。パートナーがアカウントを作って「招待コードで参加」から入力すると、家計が共有されるよ！（コードは作ってから7日間使えるよ）
                </p>
                <button
                  onClick={() => {
                    navigator.clipboard?.writeText(inviteCode);
                    toast.show('招待コードをコピーしたよ！');
                  }}
                  className="btn-soft mt-2 w-full text-sm"
                >
                  コードをコピー
                </button>
              </div>
            ) : (
              <>
                <p className="mt-1 text-[11px] leading-relaxed text-sakura-400">
                  招待コードをつくってパートナーに教えると、同じ家計簿をふたりで使えるよ！
                </p>
                <button
                  onClick={async () => {
                    setInviteBusy(true);
                    const { data, error } = await supabase.rpc('create_family_invite', { p_family_id: family.id });
                    setInviteBusy(false);
                    if (error || !data) {
                      console.error('invite code failed', error);
                      toast.show('招待コードをつくれませんでした。もう一度試してね。');
                      return;
                    }
                    setInviteCode(data);
                  }}
                  disabled={inviteBusy}
                  className="btn-soft mt-2 w-full text-sm disabled:opacity-60"
                >
                  {inviteBusy ? 'ちょっとまってね…' : '招待コードをつくる'}
                </button>
              </>
            )}
          </div>
        )}
      </div>

      <div className="card">
        <SectionTitle emoji="✅">できること</SectionTitle>
        <ul className="space-y-1.5 text-xs font-bold text-sakura-400">
          <li>・夫婦で家計データを共有・おたがいの収支を確認</li>
          <li>・共通のお金と個人のお金を分けて管理</li>
          <li>・カテゴリは自由に追加できる</li>
          <li>・レシート写真つきの記録</li>
          <li>・月別・年別の収支確認</li>
        </ul>
      </div>

      <button onClick={doSignOut} className="flex w-full items-center justify-center gap-2 rounded-full bg-white py-3 text-sm font-bold text-rose-400 shadow-sm active:scale-95 transition-transform">
        <LogOut size={15} /> ログアウト
      </button>

      {showGoal && (
        <Modal title="毎月の貯金目標を変更" onClose={() => setShowGoal(false)}>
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
