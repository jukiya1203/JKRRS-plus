/*
# JKRRS+ 家族作成時のメンバー登録を修正

1. 概要
- 家族作成時に実行される自動メンバー登録関数を修正する。
- Supabaseの標準ユーザーテーブルに存在しない列を参照せず、ユーザーの表示名メタデータを安全に読み取る。

2. 変更内容
- `add_creator_as_member()` の表示名取得を `raw_user_meta_data` から取得する処理に置き換える。
- 表示名が未設定の場合は「わたし」を使用する。

3. Security
- 関数はSECURITY DEFINERのまま、search_pathをpublicに固定する。
- 外部からの実行権限は付与しない。
*/

CREATE OR REPLACE FUNCTION add_creator_as_member() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO family_members (family_id, user_id, role, display_name)
  VALUES (
    NEW.id,
    auth.uid(),
    'owner',
    COALESCE((SELECT raw_user_meta_data->>'display_name' FROM auth.users WHERE id = auth.uid()), 'わたし')
  );
  RETURN NEW;
END;
$$;

REVOKE EXECUTE ON FUNCTION add_creator_as_member() FROM PUBLIC, anon, authenticated;
