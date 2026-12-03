/*
# JKRRS+ 家計簿アプリ - データベーススキーマ作成 (その1: テーブル)

1. 概要
- 夫婦で共有する家計簿アプリ用のテーブル群を作成する。
- 家族(=世帯)単位でデータを共有する設計。サインイン必須アプリのため authenticated ロールのみに権限を与える。

2. 新規テーブル
- `families`: 世帯。名前・月間貯金目標額を保持。
- `family_members`: 世帯メンバー。夫/妻などの役割(role)を持つ。
- `categories`: 支出・収入カテゴリ。既定9種+自由追加可能。
- `accounts`: 口座。種別(cash/bank/ewallet)、所有者(null=共通)、初期残高を保持。
- `transactions`: 収支記録。収入/支出、金額、カテゴリ、口座、記録者、子供紐付け、レシートURLを保持。
- `savings`: 貯金記録。月・金額・口座・メモを保持。
- `children`: 子供。名前・生年月日・お小遣い設定を保持。
- `child_expenses`: 子供ごとの支出記録。項目(服・おむつ等)、金額、日付を保持。
- `monthly_goals`: 月別貯金目標(未設定月は families.monthly_goal を使用)。

3. Security
- すべてのテーブルでRLSを有効化(ポリシーは後続マイグレーションで追加)。
*/

CREATE TABLE IF NOT EXISTS families (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  monthly_goal integer NOT NULL DEFAULT 30000,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS family_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  user_id uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'partner',
  display_name text NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE (family_id, user_id)
);

CREATE TABLE IF NOT EXISTS categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  name text NOT NULL,
  kind text NOT NULL DEFAULT 'expense',
  icon text NOT NULL DEFAULT '💸',
  color text NOT NULL DEFAULT '#ec4899',
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  name text NOT NULL,
  type text NOT NULL DEFAULT 'bank',
  owner uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  initial_balance integer NOT NULL DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS children (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  name text NOT NULL,
  birth_date date,
  allowance integer NOT NULL DEFAULT 0,
  icon text NOT NULL DEFAULT '👶',
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('income','expense')),
  amount integer NOT NULL CHECK (amount > 0),
  category_id uuid REFERENCES categories(id) ON DELETE SET NULL,
  account_id uuid REFERENCES accounts(id) ON DELETE SET NULL,
  payer uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  child_id uuid REFERENCES children(id) ON DELETE SET NULL,
  note text,
  receipt_url text,
  date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS savings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  month date NOT NULL,
  amount integer NOT NULL CHECK (amount > 0),
  account_id uuid REFERENCES accounts(id) ON DELETE SET NULL,
  memo text,
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS child_expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  child_id uuid NOT NULL REFERENCES children(id) ON DELETE CASCADE,
  item text NOT NULL,
  amount integer NOT NULL CHECK (amount > 0),
  date date NOT NULL DEFAULT CURRENT_DATE,
  recorded_by uuid REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS monthly_goals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  month date NOT NULL UNIQUE,
  amount integer NOT NULL,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_transactions_family_date ON transactions(family_id, date);
CREATE INDEX IF NOT EXISTS idx_child_expenses_child_date ON child_expenses(child_id, date);
CREATE INDEX IF NOT EXISTS idx_savings_family_month ON savings(family_id, month);

ALTER TABLE families ENABLE ROW LEVEL SECURITY;
ALTER TABLE family_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE children ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE savings ENABLE ROW LEVEL SECURITY;
ALTER TABLE child_expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE monthly_goals ENABLE ROW LEVEL SECURITY;
