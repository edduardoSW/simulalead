import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { dedupeQuestions, migrateLocalData, normalizeQuestionKey } from "../lib/local-domain.ts";
import { leadProfiles } from "../lib/leads.ts";

test("normalizes superficial punctuation and spacing without merging different questions", () => {
  assert.equal(normalizeQuestionKey("  Qual é o objetivo principal?! "), "qual e o objetivo principal");
  assert.deepEqual(dedupeQuestions([
    "Qual é o objetivo principal?",
    " qual   é o objetivo principal ! ",
    "Quem aprova o escopo?",
    "Qual é o prazo do projeto?",
  ]), ["Qual é o objetivo principal?", "Quem aprova o escopo?", "Qual é o prazo do projeto?"]);
});

test("deduplicates qualification questions during migration without changing product identity", () => {
  const data = migrateLocalData({ products: [{ id: "product-1", name: "CRM", qualificationQuestions: ["Onde estão os leads?", " Onde  estão os leads ? ", "Quem decide?"] }] });
  assert.equal(data.products[0].id, "product-1");
  assert.deepEqual(data.products[0].qualificationQuestions, ["Onde estão os leads?", "Quem decide?"]);
});

test("builds an actionable lead catalog with unique companies and contact guidance", () => {
  assert.equal(leadProfiles.length, 300);
  assert.equal(new Set(leadProfiles.map((lead) => lead.company)).size, 300);
  assert.equal(new Set(leadProfiles.map((lead) => lead.name)).size, 300);
  assert.equal(new Set(leadProfiles.map((lead) => lead.companyStory)).size, 300);
  assert.equal(new Set(leadProfiles.map((lead) => lead.currentMoment)).size, 300);
  assert.equal(leadProfiles.filter((lead) => lead.difficulty === "Fácil").length, 100);
  assert.equal(leadProfiles.filter((lead) => lead.difficulty === "Intermediário").length, 100);
  assert.equal(leadProfiles.filter((lead) => lead.difficulty === "Difícil").length, 100);
  assert.ok(new Set(leadProfiles.map((lead) => lead.segment)).size >= 10);
  assert.ok(leadProfiles.every((lead) => lead.contactChannel && lead.outreachHook && lead.recommendedOpening));
  assert.ok(new Set(leadProfiles.map((lead) => lead.contactChannel)).size >= 4);
});

test("rebuilds the synthetic catalog without deleting history", async () => {
  const service = await readFile(new URL("../lib/local-service.ts", import.meta.url), "utf8");
  assert.match(service, /export function rebuildSyntheticCatalog/);
  const rebuild = service.slice(
    service.indexOf("export function rebuildSyntheticCatalog"),
    service.indexOf("export class LocalApplicationService"),
  );
  assert.match(rebuild, /return \{\.\.\.data,products,accounts,opportunities\}/);
  assert.doesNotMatch(rebuild, /conversations:\[\]/);
});
