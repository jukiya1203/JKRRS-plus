/*
# JKRRS+ - RLSポリシーと権限設定

1. 概要
- サインイン必須アプリ。すべてのテーブルへのアクセスは authenticated ロールに限定する。
- メンバー判定関数 is_family_member(family_id) を作成(SECURITY DEFINER)。
- 家族作成時に作成者を自動的にメンバー登録するトリガーを作成。

2. 権限
- すべてのテーブルに対し authenticated に CRUD を付与。anon には何も付与しない。
- is_family_member 関数の実行権限を authenticated に付与(他は剥奪)。

3. ポリシー
- families: 全員が1件だけ作成可能(INSERT)。参照はメンバーのみ。更新/削除もメンバーのみ。
- その他のテーブル: メンバーのみ全操作可能。
*/

CREATE OR REPLACE FUNCTION is_family_member(f uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM family_members
    WHERE family_id = f AND user_id = auth.uid()
  );
$$;

CREATE OR REPLACE FUNCTION add_creator_as_member() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO family_members (family_id, user_id, role, display_name)
  VALUES (NEW.id, auth.uid(), 'owner', COALESCE(
    (SELECT name FROM auth.users WHERE id = auth.uid()), 'わたし'));
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trg_add_creator
AFTER INSERT ON families
FOR EACH ROW EXECUTE FUNCTION add_creator_as_member();

-- 権限付与
GRANT SELECT, INSERT, UPDATE, DELETE ON families TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON family_members TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON categories TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON accounts TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON children TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON transactions TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON savings TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON child_expenses TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON monthly_goals TO authenticated;

REVOKE ALL ON families FROM anon;
REVOKE ALL ON family_members FROM anon;
REVOKE ALL ON categories FROM anon;
REVOKE ALL ON accounts FROM anon;
REVOKE ALL ON children FROM anon;
REVOKE ALL ON transactions FROM anon;
REVOKE ALL ON savings FROM anon;
REVOKE ALL ON child_expenses FROM anon;
REVOKE ALL ON monthly_goals FROM anon;

REVOKE EXECUTE ON FUNCTION is_family_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION is_family_member(uuid) TO authenticated;
REVOKE EXECUTE ON FUNCTION add_creator_as_member() FROM PUBLIC, anon;

-- ===== ポリシー =====
DROP POLICY IF EXISTS "families_insert" ON families;
CREATE POLICY "families_insert" ON families FOR INSERT
TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "families_select" ON families;
CREATE POLICY "families_select" ON families FOR SELECT
TO authenticated USING (is_family_member(id));

DROP POLICY IF EXISTS "families_update" ON families;
CREATE POLICY "families_update" ON families FOR UPDATE
TO authenticated USING (is_family_member(id)) WITH CHECK (is_family_member(id));

DROP POLICY IF EXISTS "families_delete" ON families;
CREATE POLICY "families_delete" ON families FOR DELETE
TO authenticated USING (is_family_member(id));

DROP POLICY IF EXISTS "members_select" ON family_members;
CREATE POLICY "members_select" ON family_members FOR SELECT
TO authenticated USING (is_family_member(family_id));

DROP POLICY IF EXISTS "members_insert" ON family_members;
CREATE POLICY "members_insert" ON family_members FOR INSERT
TO authenticated WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "members_update" ON family_members;
CREATE POLICY "members_update" ON family_members FOR UPDATE
TO authenticated USING (is_family_member(family_id)) WITH CHECK (user_id = auth.uid());

DROP POLICY IF EXISTS "members_delete" ON family_members;
CREATE POLICY "members_delete" ON family_members FOR DELETE
TO authenticated USING (user_id = auth.uid());

DROP POLICY IF EXISTS "categories_select" ON categories;
CREATE POLICY "categories_select" ON categories FOR SELECT
TO authenticated USING (is_family_member(family_id));

DROP POLICY IF EXISTS "categories_insert" ON categories;
CREATE POLICY "categories_insert" ON categories FOR INSERT
TO authenticated WITH CHECK (is_family_member(family_id));

DROP POLICY IF EXISTS "categories_update" ON categories;
CREATE POLICY "categories_update" ON categories FOR UPDATE
TO authenticated USING (is_family_member(family_id)) WITH CHECK (is_family_member(family_id));

DROP POLICY IF EXISTS "categories_delete" ON categories;
CREATE POLICY "categories_delete" ON categories FOR DELETE
TO authenticated USING (is_family_member(family_id));

DROP POLICY IF EXISTS "accounts_select" ON accounts;
CREATE POLICY "accounts_select" ON accounts FOR SELECT
TO authenticated USING (is_family_member(family_id));

DROP POLICY IF EXISTS "accounts_insert" ON accounts;
CREATE POLICY "accounts_insert" ON accounts FOR INSERT
TO authenticated WITH CHECK (is_family_member(family_id));

DROP POLICY IF EXISTS "accounts_update" ON accounts;
CREATE POLICY "accounts_update" ON accounts FOR UPDATE
TO authenticated USING (is_family_member(family_id)) WITH CHECK (is_family_member(family_id));

DROP POLICY IF EXISTS "accounts_delete" ON accounts;
CREATE POLICY "accounts_delete" ON accounts FOR DELETE
TO authenticated USING (is_family_member(family_id));

DROP POLICY IF EXISTS "children_select" ON children;
CREATE POLICY "children_select" ON children FOR SELECT
TO authenticated USING (is_family_member(family_id));

DROP POLICY IF EXISTS "children_insert" ON children;
CREATE POLICY "children_insert" ON children FOR INSERT
TO authenticated WITH CHECK (is_family_member(family_id));

DROP POLICY IF EXISTS "children_update" ON children;
CREATE POLICY "children_update" ON children FOR UPDATE
TO authenticated USING (is_family_member(family_id)) WITH CHECK (is_family_member(family_id));

DROP POLICY IF EXISTS "children_delete" ON children;
CREATE POLICY "children_delete" ON children FOR DELETE
TO authenticated USING (is_family_member(family_id));

DROP POLICY IF EXISTS "transactions_select" ON transactions;
CREATE POLICY "transactions_select" ON transactions FOR SELECT
TO authenticated USING (is_family_member(family_id));

DROP POLICY IF EXISTS "transactions_insert" ON transactions;
CREATE POLICY "transactions_insert" ON transactions FOR INSERT
TO authenticated WITH CHECK (is_family_member(family_id));

DROP POLICY IF EXISTS "transactions_update" ON transactions;
CREATE POLICY "transactions_update" ON transactions FOR UPDATE
TO authenticated USING (is_family_member(family_id)) WITH CHECK (is_family_member(family_id));

DROP POLICY IF EXISTS "transactions_delete" ON transactions;
CREATE POLICY "transactions_delete" ON transactions FOR DELETE
TO authenticated USING (is_family_member(family_id));

DROP POLICY IF EXISTS "savings_select" ON savings;
CREATE POLICY "savings_select" ON savings FOR SELECT
TO authenticated USING (is_family_member(family_id));

DROP POLICY IF EXISTS "savings_insert" ON savings;
CREATE POLICY "savings_insert" ON savings FOR INSERT
TO authenticated WITH CHECK (is_family_member(family_id));

DROP POLICY IF EXISTS "savings_update" ON savings;
CREATE POLICY "savings_update" ON savings FOR UPDATE
TO authenticated USING (is_family_member(family_id)) WITH CHECK (is_family_member(family_id));

DROP POLICY IF EXISTS "savings_delete" ON savings;
CREATE POLICY "savings_delete" ON savings FOR DELETE
TO authenticated USING (is_family_member(family_id));

DROP POLICY IF EXISTS "child_expenses_select" ON child_expenses;
CREATE POLICY "child_expenses_select" ON child_expenses FOR SELECT
TO authenticated USING (is_family_member(family_id));

DROP POLICY IF EXISTS "child_expenses_insert" ON child_expenses;
CREATE POLICY "child_expenses_insert" ON child_expenses FOR INSERT
TO authenticated WITH CHECK (is_family_member(family_id));

DROP POLICY IF EXISTS "child_expenses_update" ON child_expenses;
CREATE POLICY "child_expenses_update" ON child_expenses FOR UPDATE
TO authenticated USING (is_family_member(family_id)) WITH CHECK (is_family_member(family_id));

DROP POLICY IF EXISTS "child_expenses_delete" ON child_expenses;
CREATE POLICY "child_expenses_delete" ON child_expenses FOR DELETE
TO authenticated USING (is_family_member(family_id));

DROP POLICY IF EXISTS "monthly_goals_select" ON monthly_goals;
CREATE POLICY "monthly_goals_select" ON monthly_goals FOR SELECT
TO authenticated USING (is_family_member(family_id));

DROP POLICY IF EXISTS "monthly_goals_insert" ON monthly_goals;
CREATE POLICY "monthly_goals_insert" ON monthly_goals FOR INSERT
TO authenticated WITH CHECK (is_family_member(family_id));

DROP POLICY IF EXISTS "monthly_goals_update" ON monthly_goals;
CREATE POLICY "monthly_goals_update" ON monthly_goals FOR UPDATE
TO authenticated USING (is_family_member(family_id)) WITH CHECK (is_family_member(family_id));

DROP POLICY IF EXISTS "monthly_goals_delete" ON monthly_goals;
CREATE POLICY "monthly_goals_delete" ON monthly_goals FOR DELETE
TO authenticated USING (is_family_member(family_id));
