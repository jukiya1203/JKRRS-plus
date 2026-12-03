import { useEffect, useState, type FormEvent } from 'react';
import { ArrowLeft, Heart, Mail } from 'lucide-react';
import { useAuth } from '@/lib/useAuth';

const errorMessage = (message: string): string => {
  if (message.includes('Invalid login credentials')) return 'メールアドレスかパスワードが違います';
  if (message.includes('already registered')) return 'このメールアドレスは既に登録されています';
  if (message.includes('Password should be')) return 'パスワードは6文字以上にしてください';
  if (message.includes('Email not confirmed')) return 'メールアドレスの確認がまだ完了していません';
  if (message.includes('same password')) return '現在のパスワードとは違うパスワードを設定してください';
  return '処理に失敗しました。もう一度試してください';
};

type AuthMode = 'signin' | 'signup' | 'forgot' | 'update';

export default function AuthScreen({ recoveryMode: forcedRecoveryMode = false }: { recoveryMode?: boolean }) {
  const {
    signIn,
    signUp,
    resetPasswordForEmail,
    updatePassword,
    recoveryMode: authRecoveryMode,
    clearRecovery,
  } = useAuth();
  const recoveryMode = forcedRecoveryMode || authRecoveryMode;
  const [mode, setMode] = useState<AuthMode>(recoveryMode ? 'update' : 'signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [passwordConfirm, setPasswordConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (recoveryMode) {
      setMode('update');
      setError(null);
      setMessage(null);
    }
  }, [recoveryMode]);

  const switchMode = (nextMode: AuthMode) => {
    setMode(nextMode);
    setError(null);
    setMessage(null);
    setPassword('');
    setPasswordConfirm('');
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if ((mode === 'signup' || mode === 'update') && password !== passwordConfirm) {
      setError('パスワードが一致していません');
      return;
    }

    setBusy(true);
    if (mode === 'forgot') {
      const { error: err } = await resetPasswordForEmail(email);
      if (err) setError(errorMessage(err.message));
      else setMessage('パスワード再設定用のメールを送ったよ。メールのリンクから続けてね');
    } else if (mode === 'update') {
      const { error: err } = await updatePassword(password);
      if (err) setError(errorMessage(err.message));
      else {
        setMessage('パスワードを変更しました。ログイン画面へ戻ります');
        clearRecovery();
        setMode('signin');
        setPassword('');
        setPasswordConfirm('');
      }
    } else {
      const { data, error: err } = mode === 'signin'
        ? await signIn(email, password)
        : await signUp(email, password);
      if (err) {
        setError(errorMessage(err.message));
      } else if (mode === 'signup' && !data.session) {
        setMessage('登録できたよ。確認メールが届いた場合は、メールのリンクを押してからログインしてね');
        setMode('signin');
        setPassword('');
        setPasswordConfirm('');
      }
    }
    setBusy(false);
  };

  const isPasswordForm = mode === 'signin' || mode === 'signup' || mode === 'update';
  const title = mode === 'update' ? 'パスワードを再設定' : mode === 'forgot' ? 'パスワードを忘れたとき' : 'JKRRS+';
  const subtitle = mode === 'update'
    ? '新しいパスワードを設定しよう'
    : mode === 'forgot'
      ? '登録したメールアドレスに再設定用リンクを送るよ'
      : '夫婦でつかう、かわいい家計簿';

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-sakura-100 via-sakura-50 to-white px-6 py-10">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-3 flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-sakura-300 to-sakura-500 text-4xl shadow-lg shadow-sakura-200">
            💗
          </div>
          <h1 className="text-3xl font-extrabold text-sakura-600">{title}</h1>
          <p className="mt-1 text-sm font-bold text-sakura-400">{subtitle}</p>
        </div>

        <div className="card animate-pop">
          {(mode === 'signin' || mode === 'signup') && (
            <div className="mb-4 flex rounded-full bg-sakura-100 p-1">
              {(['signin', 'signup'] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => switchMode(tab)}
                  className={`flex-1 rounded-full py-2 text-sm font-bold transition-all ${
                    mode === tab ? 'bg-white text-sakura-600 shadow' : 'text-sakura-400'
                  }`}
                >
                  {tab === 'signin' ? 'ログイン' : '新規登録'}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={submit} className="space-y-3">
            <div>
              <label className="label">メールアドレス</label>
              <input
                type="email"
                required
                autoComplete="email"
                className="input"
                placeholder="example@mail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            {isPasswordForm && (
              <div>
                <label className="label">{mode === 'update' ? '新しいパスワード' : 'パスワード'}</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  className="input"
                  placeholder="6文字以上"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
            )}

            {(mode === 'signup' || mode === 'update') && (
              <div>
                <label className="label">パスワード（確認）</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete="new-password"
                  className="input"
                  placeholder="もう一度入力"
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                />
              </div>
            )}

            {error && <p className="text-sm font-bold text-rose-500">{error}</p>}
            {message && <p className="flex items-start gap-1.5 text-sm font-bold leading-relaxed text-mint-600"><Mail size={16} className="mt-0.5 shrink-0" />{message}</p>}

            <button type="submit" disabled={busy} className="btn-primary w-full disabled:opacity-60">
              {busy ? 'ちょっとまってね…' : mode === 'signin' ? 'ログイン' : mode === 'signup' ? 'はじめる' : mode === 'forgot' ? '再設定メールを送る' : 'パスワードを変更する'}
            </button>
          </form>

          {mode === 'signin' && (
            <button type="button" onClick={() => switchMode('forgot')} className="mt-3 w-full text-center text-xs font-bold text-sakura-500">
              パスワードを忘れた方はこちら
            </button>
          )}

          {(mode === 'forgot' || mode === 'update') && (
            <button type="button" onClick={() => { clearRecovery(); switchMode('signin'); }} className="mt-3 flex w-full items-center justify-center gap-1 text-xs font-bold text-sakura-500">
              <ArrowLeft size={13} /> ログイン画面へ戻る
            </button>
          )}

          {(mode === 'signin' || mode === 'signup') && (
            <p className="mt-4 flex items-center justify-center gap-1 text-xs text-sakura-400">
              <Heart size={12} fill="currentColor" />
              パートナーと家計データを共有できます
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
