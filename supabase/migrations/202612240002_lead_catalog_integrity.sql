begin;

-- The catalog tables already have exact-name uniqueness per organization. This
-- migration also protects against case/whitespace variants without deleting
-- anything. If legacy data conflicts, the migration aborts and the report
-- function identifies the affected organization and names for manual review.
create or replace function public.lead_catalog_duplicate_report()
returns table (
  organization_id uuid,
  entity text,
  normalized_name text,
  duplicate_count bigint,
  record_ids uuid[]
)
language sql
security definer
set search_path = ''
as $$
  select lp.organization_id, 'lead_profile'::text, lower(regexp_replace(btrim(lp.name), '\s+', ' ', 'g')), count(*)::bigint, array_agg(lp.id order by lp.created_at, lp.id)
  from public.lead_profiles lp
  group by lp.organization_id, lower(regexp_replace(btrim(lp.name), '\s+', ' ', 'g'))
  having count(*) > 1
  union all
  select sa.organization_id, 'simulated_account'::text, lower(regexp_replace(btrim(sa.name), '\s+', ' ', 'g')), count(*)::bigint, array_agg(sa.id order by sa.created_at, sa.id)
  from public.simulated_accounts sa
  group by sa.organization_id, lower(regexp_replace(btrim(sa.name), '\s+', ' ', 'g'))
  having count(*) > 1
  order by 1, 2, 3;
$$;

revoke all on function public.lead_catalog_duplicate_report() from public, anon, authenticated;
grant execute on function public.lead_catalog_duplicate_report() to service_role;

do $$
begin
  if exists (select 1 from public.lead_catalog_duplicate_report()) then
    raise exception 'lead catalog has normalized duplicates; run public.lead_catalog_duplicate_report() and resolve them with a reviewed backup before applying unique indexes';
  end if;
end;
$$;

create unique index if not exists lead_profiles_org_normalized_name_uidx
  on public.lead_profiles (organization_id, lower(regexp_replace(btrim(name), '\s+', ' ', 'g')));
create unique index if not exists simulated_accounts_org_normalized_name_uidx
  on public.simulated_accounts (organization_id, lower(regexp_replace(btrim(name), '\s+', ' ', 'g')));

commit;
