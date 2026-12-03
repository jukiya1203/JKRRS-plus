/*
# Restore JKRRS+ family membership function access

1. Purpose
- Restore the permission required for authenticated users to read and create their family data.
- Existing row-level security policies call `public.is_family_member(uuid)` when checking access.

2. Modified database object
- `public.is_family_member(uuid)`: no table or column changes; only its API execution privilege is restored.

3. Security
- Keep the function SECURITY DEFINER and its fixed search_path as already configured.
- Allow only authenticated users to execute the membership-check function.
- Keep anonymous users and PUBLIC revoked.
- The function only returns whether the current authenticated user belongs to the requested family; it does not expose family data or mutate records.

4. Important note
- PostgreSQL checks EXECUTE permission even when a function is called internally by an RLS policy. Without this grant, valid authenticated reads fail with permission denied for function.
*/

REVOKE EXECUTE ON FUNCTION public.is_family_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_family_member(uuid) TO authenticated;
