/*
# JKRRS+ 家計簿作成RLSの修正

1. 概要
- ログイン済みユーザーが家計簿を新規作成できるよう、家族テーブルのINSERT条件を明確化する。
- 作成直後のSELECT RLS評価が、作成者メンバー登録トリガーより先に実行されるケースを考慮する。

2. 変更内容
- `families_insert` の `WITH CHECK` を `auth.uid() IS NOT NULL` に変更する。
- 未ログインの匿名リクエストは家計簿を作成できない。
- 作成者のメンバー登録と、その後の閲覧・更新・削除は既存の `is_family_member(id)` によるRLSで制限する。

3. 共有設計
- 家計簿の作成者は、作成時に `family_members` へownerとして登録される。
- 追加メンバーは `family_members` に本人のuser_idで登録され、同じ家計簿を共有できる。
- 家計簿自体のSELECT/UPDATE/DELETEは、メンバー判定を通過したユーザーだけに許可する。

4. Security
- RLSは無効化しない。
- `USING (true)` は使用しない。
- INSERTは認証済みセッションに限定し、既存のメンバー判定ポリシーを維持する。
*/

DROP POLICY IF EXISTS "families_insert" ON families;
CREATE POLICY "families_insert" ON families FOR INSERT
TO authenticated
WITH CHECK (auth.uid() IS NOT NULL);
