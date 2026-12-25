# Validação de avaliações em produção

## O que está configurado no código

Sem sobrescrita de ambiente, avaliações usam `2` chamadas por minuto, `20`
chamadas por dia e `200000` tokens por dia. Os nomes das sobrescritas na Vercel
são `GEMINI_EVALUATION_USER_RPM_LIMIT`,
`GEMINI_EVALUATION_USER_DAILY_REQUEST_LIMIT` e
`GEMINI_EVALUATION_USER_DAILY_TOKEN_LIMIT`. Simulações usam variáveis separadas.

`check_gemini_usage_limit_v2` filtra por vendedor, modelo e
`operation_kind = 'evaluation'`. A chave Gemini compartilhada não mistura a
contagem das operações; a cota do projeto continua agregada por modelo em
`gemini_provider_quota_state`.

## Ação necessária no Supabase

Aplicar todas as migrações, inclusive as que ficaram pendentes no incidente:

```bash
supabase link --project-ref <PROJECT_REF>
supabase db push
```

Isso precisa incluir `202611160001_persist_gemini_evaluations.sql`,
`202612240001_operation_scoped_gemini_limits.sql` e
`202612250001_durable_evaluation_recovery.sql`. Depois, confirme no SQL Editor:

```sql
select to_regprocedure('public.persist_gemini_evaluation(uuid,uuid,text,jsonb)');
select to_regprocedure('public.check_gemini_usage_limit_v2(text,text,text,integer,integer,bigint)');
select to_regprocedure('public.claim_gemini_evaluation(uuid,uuid,text,text)');
```

Todos devem retornar uma assinatura, não `null`.

## Como identificar o limite real atingido

Execute com o usuário afetado (sem selecionar ou imprimir chaves):

```sql
select operation_kind, provider_model, provider_status, quota_reason,
       count(*) as calls, coalesce(sum(total_tokens), 0) as tokens,
       min(created_at) as first_call, max(created_at) as last_call
from public.gemini_usage_events
where seller_id = '<SELLER_UUID>'
  and created_at >= now() - interval '1 day'
group by operation_kind, provider_model, provider_status, quota_reason
order by last_call desc;

select * from public.gemini_provider_quota_state
where provider_model = '<EVALUATION_MODEL>';
```

Interpretação: `USER_RPM_LIMIT`, `USER_DAILY_REQUEST_LIMIT` e
`USER_DAILY_TOKEN_LIMIT` são limites internos; `PROJECT_DAILY_QUOTA` e um
`provider_status = 429` com motivo de quota são do Gemini. A resposta da rota
agora inclui `limitReason` e `Retry-After` quando houver janela conhecida.

## Ação necessária na Vercel

Em Project Settings > Environment Variables, no mesmo ambiente do deploy,
confirmar `SUPABASE_SERVICE_ROLE_KEY` (somente servidor),
`NEXT_PUBLIC_SUPABASE_URL`, a chave publicável do Supabase e
`GEMINI_API_KEY`. Verificar também se não existem sobrescritas
`GEMINI_EVALUATION_*` diferentes dos padrões acima. Não registrar os valores.

Após aplicar as migrações e configurar as variáveis, fazer um novo deploy e
testar duas requisições simultâneas para a mesma conversa. Uma deve gerar e a
outra deve aguardar; uma avaliação persistida deve ser retornada sem chamada ao
Gemini. Se a persistência falhar depois da geração, a linha em
`gemini_evaluation_requests` fica `recovery_pending` e a próxima tentativa
repete somente o salvamento.
