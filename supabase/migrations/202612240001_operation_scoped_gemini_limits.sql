begin;

-- Keep reservations operation-aware so simulation and evaluation limits do not
-- consume each other's user-scoped windows while provider quota remains shared.
alter table public.gemini_request_reservations
  add column if not exists operation_kind text not null default 'simulation';

do $$
begin
  alter table public.gemini_request_reservations
    add constraint gemini_request_reservations_operation_kind_check
    check (operation_kind in ('simulation', 'evaluation'));
exception when duplicate_object then null;
end;
$$;

create or replace function public.check_gemini_usage_limit_v2(
  requested_provider_model text,
  requested_request_id text,
  requested_operation_kind text,
  requested_rpm_limit integer,
  requested_daily_request_limit integer,
  requested_daily_token_limit bigint
)
returns table (
  allowed boolean,
  limit_reason text,
  retry_after_seconds integer,
  requests_last_minute bigint,
  requests_today bigint,
  tokens_today bigint
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_org uuid;
  normalized_model text := left(coalesce(nullif(btrim(requested_provider_model), ''), 'unknown'), 120);
  normalized_operation text := nullif(btrim(requested_operation_kind), '');
  minute_start timestamptz := now() - interval '1 minute';
  day_start timestamptz := date_trunc('day', now() at time zone 'America/Los_Angeles') at time zone 'America/Los_Angeles';
  next_day timestamptz := (date_trunc('day', now() at time zone 'America/Los_Angeles') + interval '1 day') at time zone 'America/Los_Angeles';
  provider_blocked_until timestamptz;
  minute_oldest timestamptz;
  reservation_oldest timestamptz;
  reserved_last_minute bigint;
  reserved_today bigint;
begin
  if normalized_operation not in ('simulation', 'evaluation')
    or requested_rpm_limit not between 1 and 1000
    or requested_daily_request_limit not between 1 and 1000000
    or requested_daily_token_limit not between 1 and 10000000000
  then raise exception 'invalid usage limit'; end if;

  select p.organization_id into caller_org
  from public.profiles p
  where p.id = auth.uid() and p.is_active;
  if caller_org is null then raise exception 'authentication required'; end if;
  if requested_request_id is null or length(requested_request_id) not between 1 and 160
    or requested_request_id !~ '^[A-Za-z0-9:_-]+$'
  then raise exception 'invalid request id'; end if;

  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(auth.uid()::text || ':' || normalized_model, 0));
  delete from public.gemini_request_reservations r where r.expires_at <= now();

  if exists (
    select 1 from public.gemini_request_reservations r
    where r.seller_id = auth.uid() and r.request_id = requested_request_id and r.expires_at > now()
  ) then
    return query select true, null::text, 0, 0::bigint, 0::bigint, 0::bigint;
    return;
  end if;

  select q.blocked_until into provider_blocked_until
  from public.gemini_provider_quota_state q
  where q.provider_model = normalized_model and q.blocked_until > now();

  select count(*), min(e.created_at)
  into requests_last_minute, minute_oldest
  from public.gemini_usage_events e
  where e.seller_id = auth.uid()
    and e.provider_model = normalized_model
    and e.operation_kind = normalized_operation
    and e.created_at >= minute_start;

  select count(*), min(r.created_at)
  into reserved_last_minute, reservation_oldest
  from public.gemini_request_reservations r
  where r.seller_id = auth.uid()
    and r.provider_model = normalized_model
    and r.operation_kind = normalized_operation
    and r.created_at >= minute_start;
  requests_last_minute := requests_last_minute + reserved_last_minute;
  minute_oldest := least(coalesce(minute_oldest, reservation_oldest), coalesce(reservation_oldest, minute_oldest));

  select count(*), coalesce(sum(e.total_tokens), 0)
  into requests_today, tokens_today
  from public.gemini_usage_events e
  where e.seller_id = auth.uid()
    and e.provider_model = normalized_model
    and e.operation_kind = normalized_operation
    and e.created_at >= day_start;

  select count(*) into reserved_today
  from public.gemini_request_reservations r
  where r.seller_id = auth.uid()
    and r.provider_model = normalized_model
    and r.operation_kind = normalized_operation
    and r.created_at >= day_start;
  requests_today := requests_today + reserved_today;

  if provider_blocked_until is not null then
    return query select false, 'PROJECT_DAILY_QUOTA', greatest(1, ceil(extract(epoch from provider_blocked_until - now()))::integer), requests_last_minute, requests_today, tokens_today;
  elsif requests_last_minute >= requested_rpm_limit then
    return query select false, 'USER_RPM_LIMIT', greatest(1, ceil(extract(epoch from minute_oldest + interval '1 minute' - now()))::integer), requests_last_minute, requests_today, tokens_today;
  elsif requests_today >= requested_daily_request_limit then
    return query select false, 'USER_DAILY_REQUEST_LIMIT', greatest(1, ceil(extract(epoch from next_day - now()))::integer), requests_last_minute, requests_today, tokens_today;
  elsif tokens_today >= requested_daily_token_limit then
    return query select false, 'USER_DAILY_TOKEN_LIMIT', greatest(1, ceil(extract(epoch from next_day - now()))::integer), requests_last_minute, requests_today, tokens_today;
  else
    insert into public.gemini_request_reservations(seller_id, request_id, provider_model, operation_kind)
    values(auth.uid(), requested_request_id, normalized_model, normalized_operation);
    return query select true, null::text, 0, requests_last_minute, requests_today, tokens_today;
  end if;
end;
$$;

revoke all on function public.check_gemini_usage_limit_v2(text,text,text,integer,integer,bigint) from public, anon;
grant execute on function public.check_gemini_usage_limit_v2(text,text,text,integer,integer,bigint) to authenticated;

commit;
