import { DataProvider, useData } from '@/lib/data';
import { useAuth } from '@/lib/useAuth';
import AuthScreen from '@/components/AuthScreen';
import SetupScreen from '@/components/SetupScreen';
import TabLayout from '@/components/TabLayout';

function Gate() {
  const { user, initializing, recoveryMode } = useAuth();
  const { loading, family } = useData();

  if (initializing || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sakura-50">
        <div className="animate-pop text-center">
          <div className="mx-auto mb-3 h-14 w-14 animate-pulse rounded-3xl bg-gradient-to-br from-sakura-300 to-sakura-500" />
          <p className="text-sm font-bold text-sakura-400">読み込み中…</p>
        </div>
      </div>
    );
  }
  if (recoveryMode) return <AuthScreen recoveryMode />;
  if (!user) return <AuthScreen />;
  if (!family) return <SetupScreen />;
  return <TabLayout />;
}

export default function App() {
  return (
    <DataProvider>
      <Gate />
    </DataProvider>
  );
}
