import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { supabase } from './supabase';

import type {
  Account,
  Category,
  Child,
  ChildExpense,
  Family,
  FamilyMember,
  MonthlyGoal,
  Saving,
  Transaction,
} from './types';

interface DataState {
  loading: boolean;
  error: string | null;
  family: Family | null;
  members: FamilyMember[];
  categories: Category[];
  accounts: Account[];
  children: Child[];
  transactions: Transaction[];
  savings: Saving[];
  childExpenses: ChildExpense[];
  monthlyGoals: MonthlyGoal[];
  userId: string | null;
  refresh: () => Promise<void>;
}

const DataContext = createContext<DataState | null>(null);

export function DataProvider({ children: kids }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [family, setFamily] = useState<Family | null>(null);
  const [members, setMembers] = useState<FamilyMember[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [children, setChildren] = useState<Child[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [savings, setSavings] = useState<Saving[]>([]);
  const [childExpenses, setChildExpenses] = useState<ChildExpense[]>([]);
  const [monthlyGoals, setMonthlyGoals] = useState<MonthlyGoal[]>([]);
  const [userId, setUserId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);

    try {
      const { data: auth, error: authError } =
        await supabase.auth.getUser();

      if (authError) throw authError;

      if (!auth.user) {
        setFamily(null);
        setMembers([]);
        setAccounts([]);
        setTransactions([]);
        setSavings([]);
        setUserId(null);
        setLoading(false);
        return;
      }

      const uid = auth.user.id;
      setUserId(uid);

      // ���у����o�[���擾
      const { data: memberData, error: memberError } =
        await supabase
          .from('household_members')
          .select('*')
          .eq('user_id', uid);

      if (memberError) throw memberError;

      if (!memberData || memberData.length === 0) {
        setFamily(null);
        setMembers([]);
        setAccounts([]);
        setTransactions([]);
        setSavings([]);
        setLoading(false);
        return;
      }

      // �ŏ��ɏ������Ă��鐢�т��擾
      const householdId = memberData[0].household_id;

      const { data: household, error: householdError } =
        await supabase
          .from('households')
          .select('*')
          .eq('id', householdId)
          .single();

      if (householdError) throw householdError;

      setFamily({
        id: household.id,
        name: household.name,
        monthly_goal: 0,
        created_at: household.created_at,
      });

      setMembers(
        memberData.map((m) => ({
          id: `${m.household_id}-${m.user_id}`,
          family_id: m.household_id,
          user_id: m.user_id,
          role: m.role,
          display_name: m.user_id === uid ? '�킽��' : '�Ƒ�',
        }))
      );

      // ���ۂ�Supabase�e�[�u������擾
      const [
        accountsRes,
        transactionsRes,
        savingsRes,
      ] = await Promise.all([
        supabase
          .from('accounts')
          .select('*')
          .eq('household_id', householdId)
          .order('created_at', { ascending: false }),

        supabase
          .from('transactions')
          .select('*')
          .eq('household_id', householdId)
          .order('transaction_date', { ascending: false }),

        supabase
          .from('savings')
          .select('*')
          .eq('household_id', householdId)
          .order('savings_date', { ascending: false }),
      ]);

      if (accountsRes.error) throw accountsRes.error;
      if (transactionsRes.error) throw transactionsRes.error;
      if (savingsRes.error) throw savingsRes.error;

      setAccounts(
        (accountsRes.data ?? []).map((a) => ({
          id: a.id,
          family_id: a.household_id,
          name: a.account_name,
          type: 'bank',
          owner: a.owner_user_id,
          initial_balance: Number(a.balance),
        }))
      );

      setTransactions(
        (transactionsRes.data ?? []).map((t) => ({
          id: t.id,
          family_id: t.household_id,
          type: t.type,
          amount: Number(t.amount),
          category_id: null,
          account_id: t.account_id ?? null,
          payer: t.used_by,
          child_id: null,
          note: t.memo,
          receipt_url: null,
          date: t.transaction_date,
        }))
      );

      setSavings(
        (savingsRes.data ?? []).map((s) => ({
          id: s.id,
          family_id: s.household_id,
          month: s.savings_date,
          amount: Number(s.amount),
          account_id: null,
          memo: s.memo,
          created_by: s.user_id,
        }))
      );

      // �܂�DB�ɂȂ��@�\
      setCategories([]);
      setChildren([]);
      setChildExpenses([]);
      setMonthlyGoals([]);

    } catch (err) {
      console.error('�f�[�^�擾�G���[:', err);

      setError(
        err instanceof Error
          ? err.message
          : '�f�[�^�̓ǂݍ��݂Ɏ��s���܂���'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();

    const { data: sub } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session) {
          refresh();
        } else {
          setFamily(null);
          setMembers([]);
          setCategories([]);
          setAccounts([]);
          setChildren([]);
          setTransactions([]);
          setSavings([]);
          setChildExpenses([]);
          setMonthlyGoals([]);
          setUserId(null);
          setError(null);
          setLoading(false);
        }
      }
    );

    return () => {
      sub.subscription.unsubscribe();
    };
  }, [refresh]);

  const value = useMemo(
    () => ({
      loading,
      error,
      family,
      members,
      categories,
      accounts,
      children,
      transactions,
      savings,
      childExpenses,
      monthlyGoals,
      userId,
      refresh,
    }),
    [
      loading,
      error,
      family,
      members,
      categories,
      accounts,
      children,
      transactions,
      savings,
      childExpenses,
      monthlyGoals,
      userId,
      refresh,
    ]
  );

  return (
    <DataContext.Provider value={value}>
      {kids}
    </DataContext.Provider>
  );
}

export function useData(): DataState {
  const ctx = useContext(DataContext);

  if (!ctx) {
    throw new Error('useData must be used within DataProvider');
  }

  return ctx;
}
