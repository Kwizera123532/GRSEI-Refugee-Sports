-- Talent Unbound / GRSEI Supabase audit
-- READ-ONLY diagnostics. This script does not create, update, or delete data.
-- Run in Supabase SQL Editor and share the result tables for review.

-- 1) Confirm the core Talent Unbound tables exist.
SELECT
  to_regclass('public.talent_creators') AS talent_creators_table,
  to_regclass('public.talent_posts') AS talent_posts_table;

-- 2) Inspect the actual columns and types before writing any migration.
SELECT
  table_name,
  ordinal_position,
  column_name,
  data_type,
  udt_name,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name IN ('talent_creators', 'talent_posts')
ORDER BY table_name, ordinal_position;

-- 3) Inspect primary keys, foreign keys, unique constraints, and checks.
SELECT
  tc.table_name,
  tc.constraint_name,
  tc.constraint_type,
  kcu.column_name,
  ccu.table_name AS foreign_table_name,
  ccu.column_name AS foreign_column_name,
  chk.check_clause
FROM information_schema.table_constraints tc
LEFT JOIN information_schema.key_column_usage kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.constraint_schema = kcu.constraint_schema
LEFT JOIN information_schema.constraint_column_usage ccu
  ON tc.constraint_name = ccu.constraint_name
  AND tc.constraint_schema = ccu.constraint_schema
LEFT JOIN information_schema.check_constraints chk
  ON tc.constraint_name = chk.constraint_name
  AND tc.constraint_schema = chk.constraint_schema
WHERE tc.table_schema = 'public'
  AND tc.table_name IN ('talent_creators', 'talent_posts')
ORDER BY tc.table_name, tc.constraint_type, tc.constraint_name;

-- 4) Confirm Row Level Security is enabled.
SELECT
  n.nspname AS schema_name,
  c.relname AS table_name,
  c.relrowsecurity AS rls_enabled,
  c.relforcerowsecurity AS rls_forced
FROM pg_class c
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE n.nspname = 'public'
  AND c.relname IN ('talent_creators', 'talent_posts')
ORDER BY c.relname;

-- 5) Inspect current policies. Review policy expressions for any client ability
-- to set creator status to 'approved' or insert/update posts directly.
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('talent_creators', 'talent_posts')
ORDER BY tablename, policyname;

-- 6) Inspect relevant indexes.
SELECT
  schemaname,
  tablename,
  indexname,
  indexdef
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('talent_creators', 'talent_posts')
ORDER BY tablename, indexname;

-- 7) Inspect the GRSEI media bucket settings (no object names or file contents).
SELECT
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
FROM storage.buckets
WHERE id = 'grsei-media';

-- 8) Aggregate creator status counts only; no personal information is returned.
SELECT status, count(*) AS creator_count
FROM public.talent_creators
GROUP BY status
ORDER BY status;

-- 9) Aggregate post type/publication counts only.
SELECT media_type, published, count(*) AS post_count
FROM public.talent_posts
GROUP BY media_type, published
ORDER BY media_type, published;


-- 10) Inspect table grants for public/client roles versus server-only roles.
SELECT
  grantee,
  table_name,
  privilege_type,
  is_grantable
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name IN ('talent_creators', 'talent_posts')
  AND grantee IN ('anon', 'authenticated', 'service_role')
ORDER BY table_name, grantee, privilege_type;

-- 11) Inspect Storage object policies. These determine who can read, insert,
-- update, or delete files in grsei-media; bucket settings alone are not enough.
SELECT
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE schemaname = 'storage'
  AND tablename = 'objects'
ORDER BY policyname;

-- 12) Inspect triggers attached to the creator and post tables. Review any
-- trigger function that can alter creator status or post publication fields.
SELECT
  n.nspname AS schema_name,
  c.relname AS table_name,
  t.tgname AS trigger_name,
  pg_get_triggerdef(t.oid, true) AS trigger_definition,
  p.proname AS function_name,
  pg_get_functiondef(p.oid) AS function_definition
FROM pg_trigger t
JOIN pg_class c ON c.oid = t.tgrelid
JOIN pg_namespace n ON n.oid = c.relnamespace
JOIN pg_proc p ON p.oid = t.tgfoid
WHERE NOT t.tgisinternal
  AND n.nspname = 'public'
  AND c.relname IN ('talent_creators', 'talent_posts')
ORDER BY c.relname, t.tgname;
