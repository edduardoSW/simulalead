import { buildEvaluationPrompt, evaluationResponseSchema, parseEvaluationResponse } from "../../../lib/gemini-evaluation";
import { generateGeminiContent, type GeminiAttempt } from "../../../lib/gemini-client";
import { classifyEvaluationProviderFailure } from "../../../lib/gemini-evaluation-error";
import { migrateLocalData, type LocalEvaluation } from "../../../lib/local-domain";
import { createAdminSupabase, createAuthenticatedSupabase } from "../../../lib/supabase-server";
import { getGeminiApiKey } from "../../../lib/gemini-config";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";
export const maxDuration = 60;

type EvaluationRequest = { conversationId?: string; requestId?: string };
type UsageLimitRow = { allowed?: boolean; limit_reason?: string | null; retry_after_seconds?: number; requests_last_minute?: number; requests_today?: number; tokens_today?: number };
type EvaluationResult = { status: number; body: { evaluation?: LocalEvaluation; error?: string; retryAfterSeconds?: number; limitReason?: string } };

const evaluationsInFlight = new Map<string, Promise<EvaluationResult>>();
const maxRequestBytes = 4_096;
const totalBudgetMs = 55_000;

const configuredInteger = (name: string, fallback: number, maximum: number) => {
  const value = Number(process.env[name] || "");
  return Number.isInteger(value) && value > 0 && value <= maximum ? value : fallback;
};
const evaluationModel = () => process.env.GEMINI_EVALUATION_MODEL?.trim() || "gemini-3.5-flash-lite";
const validId = (value: unknown): value is string => typeof value === "string" && value.length <= 160 && /^[A-Za-z0-9:_-]+$/.test(value);
const response = (result: EvaluationResult) => Response.json(result.body, {
  status: result.status,
  headers: result.body.retryAfterSeconds && result.body.retryAfterSeconds > 0
    ? { "Retry-After": String(result.body.retryAfterSeconds) }
    : undefined,
});

function limitMessage(reason: string | null | undefined, retryAfterSeconds: number) {
  const wait = retryAfterSeconds > 0 ? ` Tente novamente em cerca de ${retryAfterSeconds}s.` : "";
  if (reason === "USER_RPM_LIMIT") return `Limite interno de avaliações por minuto atingido.${wait}`;
  if (reason === "USER_DAILY_REQUEST_LIMIT") return `Limite interno diário de avaliações atingido.${wait}`;
  if (reason === "USER_DAILY_TOKEN_LIMIT") return `Limite interno diário de tokens de avaliações atingido.${wait}`;
  if (reason === "PROJECT_DAILY_QUOTA") return `Cota diária do provedor Gemini atingida.${wait}`;
  return `Limite de avaliações atingido.${wait}`;
}

function quotaReason(attempt: GeminiAttempt) {
  const detail = attempt.data?.error?.details?.[0];
  const violation = detail?.violations?.[0];
  return detail?.reason || violation?.quotaId || violation?.quotaMetric || (attempt.status === 429 ? "RATE_OR_QUOTA_EXHAUSTED" : null);
}

async function callGemini(apiKey: string, model: string, prompt: string, timeoutMs: number): Promise<GeminiAttempt> {
  return generateGeminiContent({
    apiKey,
    model,
    timeoutMs,
    body: {
      systemInstruction: { parts: [{ text: "Voce e um avaliador de treinamento comercial B2B. Responda somente com o JSON solicitado, sem markdown." }] },
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      generationConfig: {
        maxOutputTokens: configuredInteger("GEMINI_EVALUATION_MAX_OUTPUT_TOKENS", 900, 1_600),
        responseMimeType: "application/json",
        responseSchema: evaluationResponseSchema,
        thinkingConfig: { thinkingLevel: "minimal" },
      },
    },
  });
}

function evaluationDiagnostic(requestId: string, operation: string, model: string, status: number, durationMs: number, category: string) {
  console.info("[simulaLEAD] evaluation_diagnostic", { requestId, operation, model, providerStatus: status, durationMs, category });
}

function safeRpcCode(error: unknown) {
  if (!error || typeof error !== "object") return "unknown";
  const code = (error as Record<string, unknown>).code;
  return typeof code === "string" ? code.slice(0, 32) : "unknown";
}

function persistenceDiagnostic(requestId: string, model: string, error: unknown, category: string) {
  const value = error && typeof error === "object" ? error as Record<string, unknown> : {};
  const safe = (entry: unknown) => typeof entry === "string" ? entry.slice(0, 500) : entry ?? null;
  console.error("[simulaLEAD] evaluation_persistence_diagnostic", {
    requestId,
    operation: "persist_evaluation",
    model,
    category,
    code: safe(value.code),
    message: safe(value.message || (error instanceof Error ? error.message : null)),
    details: safe(value.details),
    hint: safe(value.hint),
  });
}

async function recordUsage(userId: string, conversationId: string, requestId: string, model: string, attempt: GeminiAttempt) {
  const usage = attempt.data?.usageMetadata;
  try {
    await createAdminSupabase().rpc("record_gemini_evaluation_usage", {
      requested_seller_id: userId,
      requested_conversation_id: conversationId,
      requested_request_id: requestId,
      requested_provider_model: model,
      requested_provider_status: attempt.status,
      requested_quota_reason: quotaReason(attempt),
      requested_prompt_tokens: Number(usage?.promptTokenCount || 0),
      requested_candidate_tokens: Number(usage?.candidatesTokenCount || 0),
      requested_thought_tokens: Number(usage?.thoughtsTokenCount || 0),
      requested_cached_tokens: Number(usage?.cachedContentTokenCount || 0),
      requested_total_tokens: Number(usage?.totalTokenCount || 0),
      requested_duration_ms: attempt.durationMs,
    });
  } catch { /* Evaluation remains available if monitoring is temporarily unavailable. */ }
}

async function evaluate(userId: string, organizationId: string, client: ReturnType<typeof createAuthenticatedSupabase>, conversationId: string, requestId: string): Promise<EvaluationResult> {
  const startedAt = Date.now();
  const deadline = startedAt + totalBudgetMs;
  const [{ data: simulation, error: simulationError }, { data: workspace, error: workspaceError }] = await Promise.all([
    client.from("user_simulations").select("payload").eq("organization_id", organizationId).eq("seller_id", userId).eq("conversation_id", conversationId).maybeSingle(),
    client.from("workspace_states").select("payload").eq("organization_id", organizationId).maybeSingle(),
  ]);
  if (simulationError || workspaceError) return { status: 503, body: { error: "Não foi possível carregar a conversa para avaliação." } };
  if (!simulation || !workspace) return { status: 404, body: { error: "Conversa não encontrada." } };

  const simulationPayload = simulation.payload as Record<string, unknown>;
  const workspacePayload = workspace.payload as Record<string, unknown>;
  const embeddedEvaluation = simulationPayload.evaluation as LocalEvaluation | undefined;
  const existing = embeddedEvaluation?.conversationId === conversationId
    ? embeddedEvaluation
    : Array.isArray(workspacePayload.evaluations)
      ? (workspacePayload.evaluations as LocalEvaluation[]).find((item) => item.conversationId === conversationId)
      : undefined;
  if (existing) return { status: 200, body: { evaluation: existing } };

  const data = migrateLocalData({ ...workspacePayload, conversations: [simulationPayload] });
  const conversation = data.conversations.find((item) => item.id === conversationId);
  if (!conversation) return { status: 404, body: { error: "Conversa não encontrada." } };
  if (conversation.status !== "completed") return { status: 409, body: { error: "Finalize a simulação antes de solicitar a avaliação." } };
  const account = data.accounts.find((item) => item.id === conversation.accountId);
  const opportunity = data.opportunities.find((item) => item.id === conversation.opportunityId);
  const product = data.products.find((item) => item.id === opportunity?.primaryProductId);
  const apiKey = getGeminiApiKey();
  if (!apiKey) return { status: 503, body: { error: "A API de avaliação não está configurada." } };
  const model = evaluationModel();

  const { data: limitData, error: limitError } = await client.rpc("check_gemini_usage_limit_v2", {
    requested_provider_model: model,
    requested_request_id: requestId,
    requested_operation_kind: "evaluation",
    requested_rpm_limit: configuredInteger("GEMINI_EVALUATION_USER_RPM_LIMIT", 2, 100),
    requested_daily_request_limit: configuredInteger("GEMINI_EVALUATION_USER_DAILY_REQUEST_LIMIT", 20, 10_000),
    requested_daily_token_limit: configuredInteger("GEMINI_EVALUATION_USER_DAILY_TOKEN_LIMIT", 200_000, 100_000_000),
  });
  if (limitError) {
    const code = safeRpcCode(limitError);
    const category = code === "42883" ? "limit_rpc_missing" : code === "42501" ? "limit_rpc_permission_denied" : "limit_rpc_failure";
    evaluationDiagnostic(requestId, "validate_evaluation_limit", model, 503, Date.now() - startedAt, category);
    return {
      status: 503,
      body: {
        error: "A validação do limite de avaliação está indisponível. A configuração do Supabase precisa ser corrigida antes de tentar novamente.",
        limitReason: "LIMIT_VALIDATION_INFRASTRUCTURE",
      },
    };
  }
  const limit = (Array.isArray(limitData) ? limitData[0] : limitData) as UsageLimitRow | null;
  if (!limit || typeof limit.allowed !== "boolean") {
    evaluationDiagnostic(requestId, "validate_evaluation_limit", model, 503, Date.now() - startedAt, "limit_rpc_empty_result");
    return { status: 503, body: { error: "A validação do limite de avaliação não retornou um resultado válido. Verifique a migração do Supabase.", limitReason: "LIMIT_VALIDATION_INFRASTRUCTURE" } };
  }
  if (limit?.allowed === false) {
    const retryAfterSeconds = Number(limit.retry_after_seconds || 0);
    return { status: 429, body: { error: limitMessage(limit.limit_reason, retryAfterSeconds), retryAfterSeconds, limitReason: limit.limit_reason || "UNKNOWN_LIMIT" } };
  }

  const prompt = buildEvaluationPrompt(conversation, account, product);
  let attempt: GeminiAttempt | undefined;
  for (let attemptNumber = 0; attemptNumber < 3; attemptNumber += 1) {
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 1_000) return { status: 504, body: { error: "A avaliação excedeu o orçamento total de tempo. Tente novamente." } };
    attempt = await callGemini(apiKey, model, prompt, Math.min(16_000, remainingMs - 500));
    evaluationDiagnostic(requestId, "generate_evaluation", model, attempt.status, attempt.durationMs, attempt.ok ? "provider_success" : attempt.timedOut ? "timeout" : attempt.status === 401 ? "credential_rejected" : attempt.status === 403 ? "permission_denied" : attempt.status === 404 ? "model_unavailable" : attempt.status === 429 ? "rate_or_quota_limit" : "provider_failure");
    await recordUsage(userId, conversationId, attemptNumber ? `${requestId}:retry${attemptNumber}` : requestId, model, attempt);
    if (attempt.ok || ![500, 502, 503, 504].includes(attempt.status) || deadline - Date.now() <= 1_000) break;
  }
  if (!attempt) return { status: 503, body: { error: "Não foi possível iniciar a avaliação. Tente novamente." } };
  if (!attempt.ok) return classifyEvaluationProviderFailure({
    status: attempt.status,
    error: attempt.errorMessage,
    retryAfterSeconds: attempt.retryAfterSeconds,
    quotaReason: quotaReason(attempt),
  }, model);
  const finishReason = attempt.data?.candidates?.[0]?.finishReason || "";
  if (finishReason && finishReason !== "STOP") {
    evaluationDiagnostic(requestId, "parse_evaluation", model, attempt.status, Date.now() - startedAt, finishReason === "MAX_TOKENS" ? "truncated_output" : "incomplete_output");
    return { status: 502, body: { error: "A avaliação retornou uma resposta incompleta. Tente novamente." } };
  }
  const raw = attempt.data?.candidates?.[0]?.content?.parts?.map((part) => part.text || "").join("").trim() || "";
  try {
    const evaluation = parseEvaluationResponse(raw, conversationId, model);
    let persistenceResponse: { data: unknown; error: unknown };
    try {
      persistenceResponse = await createAdminSupabase().rpc("persist_gemini_evaluation", {
      requested_seller_id: userId,
      requested_organization_id: organizationId,
      requested_conversation_id: conversationId,
      requested_evaluation: evaluation,
      });
    } catch (error) {
      persistenceDiagnostic(requestId, model, error, "server_or_rpc_exception");
      return { status: 503, body: { error: "A avaliacao foi gerada, mas nao pode ser salva. A conversa foi preservada; tente novamente." } };
    }
    const { data: persisted, error: persistenceError } = persistenceResponse;
    if (persistenceError) {
      persistenceDiagnostic(requestId, model, persistenceError, "rpc_error");
      return { status: 503, body: { error: "A avaliação foi gerada, mas não pôde ser salva. A conversa foi preservada; tente novamente." } };
    }
    if (!persisted) {
      persistenceDiagnostic(requestId, model, { message: "persist_gemini_evaluation returned an empty result" }, "empty_rpc_result");
      return { status: 503, body: { error: "A avaliacao foi gerada, mas nao pode ser confirmada no historico. Tente novamente." } };
    }
    return { status: 200, body: { evaluation: persisted as LocalEvaluation } };
  } catch {
    return { status: 502, body: { error: "A avaliação retornou em formato inválido. Tente novamente." } };
  }
}

export async function POST(request: Request) {
  const contentLength = Number(request.headers.get("content-length") || "0");
  if (contentLength > maxRequestBytes) return response({ status: 413, body: { error: "Solicitação muito grande." } });
  const authorization = request.headers.get("authorization") || "";
  const accessToken = authorization.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!accessToken) return response({ status: 401, body: { error: "Sua sessão expirou." } });
  let body: EvaluationRequest;
  try { body = await request.json() as EvaluationRequest; } catch { return response({ status: 400, body: { error: "Solicitação inválida." } }); }
  if (!validId(body.conversationId) || !validId(body.requestId)) return response({ status: 400, body: { error: "Identificadores inválidos." } });

  const client = createAuthenticatedSupabase(accessToken);
  const { data: authData, error: authError } = await client.auth.getUser(accessToken);
  if (authError || !authData.user) return response({ status: 401, body: { error: "Sua sessão expirou." } });
  const { data: profile, error: profileError } = await client.from("profiles").select("organization_id,is_active").eq("id", authData.user.id).eq("is_active", true).maybeSingle();
  if (profileError) return response({ status: 503, body: { error: "Não foi possível validar seu acesso." } });
  if (!profile) return response({ status: 403, body: { error: "Usuário sem acesso à organização." } });

  const key = `${authData.user.id}:${body.conversationId}`;
  const running = evaluationsInFlight.get(key);
  if (running) return response(await running);
  const promise = evaluate(authData.user.id, profile.organization_id as string, client, body.conversationId, body.requestId);
  evaluationsInFlight.set(key, promise);
  try { return response(await promise); } finally { if (evaluationsInFlight.get(key) === promise) evaluationsInFlight.delete(key); }
}
