import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const root = new URL("../", import.meta.url);

test("models a multi-contact buying committee without exposing unknown contacts", async () => {
  const [migration, leads, api, context] = await Promise.all([
    readFile(new URL("supabase/migrations/202609050002_b2b_buying_committee.sql", root), "utf8"),
    readFile(new URL("lib/leads.ts", root), "utf8"),
    readFile(new URL("app/api/simulate/route.ts", root), "utf8"),
    readFile(new URL("lib/simulation-context.ts", root), "utf8"),
  ]);
  for (const table of ["simulated_accounts", "simulated_contacts", "conversation_participants", "contact_handoffs", "organization_invitations"]) {
    assert.match(migration, new RegExp(`create table public\\.${table}`));
  }
  assert.match(migration, /case when cp\.status='unknown' then null else c\.name end/);
  assert.match(migration, /force row level security/g);
  assert.match(leads, /buyingRole:"gatekeeper"/);
  assert.match(leads, /buyingRole:"decision_maker"/);
  assert.match(`${api}\n${context}`, /gatekeeper só encaminha/i);
  assert.match(`${api}\n${context}`, /Nao revele o mapa interno completo|não revele o mapa interno completo/i);
});

test("uses Supabase exclusively without a local database fallback", async () => {
  const [landingPage, loginPage, repository, workspace] = await Promise.all([
    readFile(new URL("app/page.tsx", root), "utf8"),
    readFile(new URL("app/entrar/page.tsx", root), "utf8"),
    readFile(new URL("lib/supabase-repository.ts", root), "utf8"),
    readFile(new URL("components/LocalWorkspace.tsx", root), "utf8"),
  ]);
  assert.match(landingPage, /<ProductLanding/);
  assert.match(loginPage, /<SupabaseWorkspace/);
  assert.match(repository, /workspace_states/);
  assert.doesNotMatch(workspace, /IndexedDbRepository|sessionStorage|MODO LOCAL|AMBIENTE LOCAL/);
});

test("protects the lead catalog against normalized multi-tenant duplicates without deleting data", async () => {
  const migration = await readFile(new URL("supabase/migrations/202612240002_lead_catalog_integrity.sql", root), "utf8");
  assert.match(migration, /lead_catalog_duplicate_report/);
  assert.match(migration, /lead_profiles_org_normalized_name_uidx/);
  assert.match(migration, /simulated_accounts_org_normalized_name_uidx/);
  assert.match(migration, /run public\.lead_catalog_duplicate_report\(\)/);
  assert.doesNotMatch(migration, /delete from public\.(lead_profiles|simulated_accounts)/i);
});

test("keeps the synthetic seed idempotent across all unique constraints", async () => {
  const seed = await readFile(new URL("supabase/seed.sql", root), "utf8");
  assert.doesNotMatch(seed, /on conflict \(id\) do nothing/i);
  assert.equal((seed.match(/on conflict do nothing/gi) || []).length, 7);
});
