import assert from "node:assert/strict";
import test from "node:test";
import { dedupeQuestions, migrateLocalData, normalizeQuestionKey } from "../lib/local-domain.ts";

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
