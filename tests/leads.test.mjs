import assert from "node:assert/strict";
import test from "node:test";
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
  assert.ok(leadProfiles.every((lead) => lead.contactChannel && lead.outreachHook && lead.recommendedOpening));
  assert.ok(new Set(leadProfiles.map((lead) => lead.contactChannel)).size >= 4);
});
