begin;

-- One durable claim per seller/conversation protects generation across server
-- instances and stores a recovery point after Gemini has already been charged.
create table if not exists public.gemini_evaluation_requests (
  seller_id uuid not null references public.profiles(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  conversation_id text not null,
  request_id text not null,
  status text not null default 'processing'
    check (status in ('processing', 'recovery_pending', 'completed')),
  evaluation jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (seller_id, conversation_id)
);

create index if not exists gemini_evaluation_requests_updated_idx
  on public.gemini_evaluation_requests(updated_at);
alter table public.gemini_evaluation_requests enable row level security;
alter table public.gemini_evaluation_requests force row level security;
revoke all on public.gemini_evaluation_requests from public, anon, authenticated;

create or replace function public.claim_gemini_evaluation(
  requested_seller_id uuid, requested_organization_id uuid,
  requested_conversation_id text, requested_request_id text
)
returns table (status text, evaluation jsonb)
language plpgsql security definer set search_path = ''
as $$
declare current_request public.gemini_evaluation_requests%rowtype;
begin
  if not exists (select 1 from public.profiles p where p.id = requested_seller_id
    and p.organization_id = requested_organization_id and p.is_active)
  then raise exception 'invalid evaluation owner'; end if;
  if requested_conversation_id is null
    or length(requested_conversation_id) not between 1 and 160
    or requested_conversation_id !~ '^[A-Za-z0-9:_-]+$'
    or requested_request_id is null
    or length(requested_request_id) not between 1 and 160
    or requested_request_id !~ '^[A-Za-z0-9:_-]+$'
  then raise exception 'invalid evaluation request'; end if;

  insert into public.gemini_evaluation_requests(seller_id, organization_id, conversation_id, request_id)
  values (requested_seller_id, requested_organization_id, requested_conversation_id, requested_request_id)
  on conflict (seller_id, conversation_id) do nothing;
  select * into current_request from public.gemini_evaluation_requests r
  where r.seller_id = requested_seller_id and r.conversation_id = requested_conversation_id for update;

  if current_request.status = 'completed' and jsonb_typeof(current_request.evaluation) = 'object' then
    return query select 'completed'::text, current_request.evaluation;
  elsif jsonb_typeof(current_request.evaluation) = 'object' then
    update public.gemini_evaluation_requests set request_id = requested_request_id,
      status = 'recovery_pending', updated_at = now()
      where seller_id = requested_seller_id and conversation_id = requested_conversation_id;
    return query select 'recovery_pending'::text, current_request.evaluation;
  elsif current_request.status = 'processing' and current_request.updated_at > now() - interval '2 minutes' then
    return query select 'in_progress'::text, null::jsonb;
  else
    update public.gemini_evaluation_requests set request_id = requested_request_id,
      status = 'processing', updated_at = now()
      where seller_id = requested_seller_id and conversation_id = requested_conversation_id;
    return query select 'claimed'::text, null::jsonb;
  end if;
end;
$$;

create or replace function public.store_gemini_evaluation_recovery(
  requested_seller_id uuid, requested_conversation_id text,
  requested_request_id text, requested_evaluation jsonb
)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  update public.gemini_evaluation_requests set evaluation = requested_evaluation,
    status = 'recovery_pending', updated_at = now()
    where seller_id = requested_seller_id and conversation_id = requested_conversation_id
      and request_id = requested_request_id and jsonb_typeof(requested_evaluation) = 'object';
  if not found then raise exception 'evaluation claim not found'; end if;
end;
$$;

create or replace function public.complete_gemini_evaluation(
  requested_seller_id uuid, requested_conversation_id text, requested_request_id text
)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  update public.gemini_evaluation_requests set status = 'completed', updated_at = now()
    where seller_id = requested_seller_id and conversation_id = requested_conversation_id
      and request_id = requested_request_id and jsonb_typeof(evaluation) = 'object';
end;
$$;

create or replace function public.release_gemini_evaluation_claim(
  requested_seller_id uuid, requested_conversation_id text, requested_request_id text
)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.gemini_evaluation_requests
  where seller_id = requested_seller_id and conversation_id = requested_conversation_id
    and request_id = requested_request_id and status = 'processing'
    and evaluation is null;
end;
$$;

revoke all on function public.claim_gemini_evaluation(uuid,uuid,text,text) from public, anon, authenticated;
revoke all on function public.store_gemini_evaluation_recovery(uuid,text,text,jsonb) from public, anon, authenticated;
revoke all on function public.complete_gemini_evaluation(uuid,text,text) from public, anon, authenticated;
revoke all on function public.release_gemini_evaluation_claim(uuid,text,text) from public, anon, authenticated;
grant execute on function public.claim_gemini_evaluation(uuid,uuid,text,text) to service_role;
grant execute on function public.store_gemini_evaluation_recovery(uuid,text,text,jsonb) to service_role;
grant execute on function public.complete_gemini_evaluation(uuid,text,text) to service_role;
grant execute on function public.release_gemini_evaluation_claim(uuid,text,text) to service_role;
notify pgrst, 'reload schema';
commit;
