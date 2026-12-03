/*
# Add partner invite codes (couple sharing)

1. Plain-English explanation
- Lets the household-book creator invite their partner with a 6-character code.
- The creator generates a code in the Settings screen; the partner logs in with
  their own account, enters the code, and becomes a member of the same household
  book. Nothing about existing data, tables, or the pink design changes.

2. New Tables
- `family_invites`
  - `id` (uuid, primary key)
  - `family_id` (uuid, not null, references families, cascade delete)
  - `code` (text, unique, 6 characters, generated server-side)
  - `created_by` (uuid, defaults to the authenticated user)
  - `expires_at` (timestamptz, defaults to 7 days after creation)
  - `used_by` / `used_at` (nullable, set when the code is redeemed)
  - `created_at` (timestamp)

3. Security
- RLS enabled on `family_invites`. No client grants: only the two functions
  below touch this table, both of which verify the caller first.
- `create_family_invite(p_family_id uuid) RETURNS text` — SECURITY DEFINER.
  Only a current member of the household book can call it. Returns the existing
  unused code if one is still valid, otherwise generates a new random
  6-character code (unambiguous characters only) and stores it.
- `redeem_family_invite(p_code text) RETURNS uuid` — SECURITY DEFINER.
  Atomically claims the code (claim and check in one UPDATE ... WHERE
  used_at IS NULL RETURNING), then inserts the caller into `family_members`
  as 'partner'. Membership is derived from auth.uid(), never from parameters.
- Both functions: `SET search_path = public`, EXECUTE revoked from PUBLIC and
  anon, granted to authenticated only.
- Third parties without a valid code still cannot see or touch any household
  data; all existing policies are unchanged.

4. Notes
- Existing rows in every other table are untouched.
- Idempotent: table uses IF NOT EXISTS, functions use CREATE OR REPLACE.
*/

CREATE TABLE IF NOT EXISTS family_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  family_id uuid NOT NULL REFERENCES families(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE,
  created_by uuid NOT NULL DEFAULT auth.uid() REFERENCES auth.users(id),
  expires_at timestamptz NOT NULL DEFAULT now() + interval '7 days',
  used_by uuid REFERENCES auth.users(id),
  used_at timestamptz,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE family_invites ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION create_family_invite(p_family_id uuid)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code text;
  v_chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  i int;
  attempt int;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  IF NOT is_family_member(p_family_id) THEN
    RAISE EXCEPTION 'Not a member of this household';
  END IF;

  -- Reuse a still-valid, unused code so the same code keeps working
  SELECT code INTO v_code
  FROM family_invites
  WHERE family_id = p_family_id
    AND used_at IS NULL
    AND expires_at > now()
  ORDER BY created_at DESC
  LIMIT 1;
  IF v_code IS NOT NULL THEN
    RETURN v_code;
  END IF;

  FOR attempt IN 1..5 LOOP
    v_code := '';
    FOR i IN 1..6 LOOP
      v_code := v_code || substr(v_chars, floor(random() * length(v_chars))::int + 1, 1);
    END LOOP;
    BEGIN
      INSERT INTO family_invites (family_id, code, created_by)
      VALUES (p_family_id, v_code, auth.uid());
      RETURN v_code;
    EXCEPTION WHEN unique_violation THEN
      CONTINUE;
    END;
  END LOOP;

  RAISE EXCEPTION 'Could not generate invite code';
END;
$$;

CREATE OR REPLACE FUNCTION redeem_family_invite(p_code text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_family_id uuid;
  v_member_id uuid;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  IF p_code IS NULL OR btrim(p_code) = '' THEN
    RAISE EXCEPTION 'Invite is invalid or already used';
  END IF;

  SELECT family_id INTO v_family_id
  FROM family_members
  WHERE user_id = auth.uid()
  LIMIT 1;
  IF v_family_id IS NOT NULL THEN
    RAISE EXCEPTION 'Already a member of a household';
  END IF;

  -- Atomic single-use claim: claim and validity check are the same statement
  UPDATE family_invites
  SET used_at = now(), used_by = auth.uid()
  WHERE code = upper(btrim(p_code))
    AND used_at IS NULL
    AND expires_at > now()
  RETURNING family_id INTO v_family_id;

  IF v_family_id IS NULL THEN
    RAISE EXCEPTION 'Invite is invalid or already used';
  END IF;

  INSERT INTO family_members (family_id, user_id, role, display_name)
  VALUES (
    v_family_id,
    auth.uid(),
    'partner',
    coalesce(auth.jwt() -> 'raw_user_meta_data' ->> 'display_name', 'パートナー')
  );

  RETURN v_family_id;
END;
$$;

REVOKE ALL ON family_invites FROM anon, authenticated;

REVOKE EXECUTE ON FUNCTION create_family_invite(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION create_family_invite(uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION redeem_family_invite(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION redeem_family_invite(text) TO authenticated;
