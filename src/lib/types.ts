export type TxType = 'income' | 'expense';
export type AccountType = 'cash' | 'bank' | 'ewallet';

export interface Family {
  id: string;
  name: string;
  monthly_goal: number;
  created_at: string;
}

export interface FamilyMember {
  id: string;
  family_id: string;
  user_id: string;
  role: string;
  display_name: string;
}

export interface Category {
  id: string;
  family_id: string;
  name: string;
  kind: 'expense' | 'income';
  icon: string;
  color: string;
  sort_order: number;
}

export interface Account {
  id: string;
  family_id: string;
  name: string;
  type: AccountType;
  owner: string | null;
  initial_balance: number;
}

export interface Transaction {
  id: string;
  family_id: string;
  type: TxType;
  amount: number;
  category_id: string | null;
  account_id: string | null;
  payer: string | null;
  child_id: string | null;
  note: string | null;
  receipt_url: string | null;
  date: string;
}

export interface Saving {
  id: string;
  family_id: string;
  month: string;
  amount: number;
  account_id: string | null;
  memo: string | null;
  created_by: string | null;
}

export interface Child {
  id: string;
  family_id: string;
  name: string;
  birth_date: string | null;
  allowance: number;
  icon: string;
}

export interface ChildExpense {
  id: string;
  family_id: string;
  child_id: string;
  item: string;
  amount: number;
  date: string;
  recorded_by: string | null;
}

export interface MonthlyGoal {
  id: string;
  family_id: string;
  month: string;
  amount: number;
}
