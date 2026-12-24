import assert from "node:assert/strict";
import test from "node:test";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";

import {
  clearLastWorkspaceLocation,
  readLastWorkspaceLocation,
  resolveWorkspaceLocation,
  sanitizeWorkspaceLocation,
  saveLastWorkspaceLocation,
  pathForSection,
  sectionFromPath,
} from "../lib/workspace-routes.ts";

const scope = {
  conversationIds: new Set(["conversation-1"]),
  scenarioIds: new Set(["scenario-1"]),
};

function memoryStorage() {
  const values = new Map();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  };
}

test("keeps the public landing separate from the authenticated dashboard", () => {
  assert.equal(pathForSection("home"), "/home");
  assert.equal(sectionFromPath("/"), null);
  assert.equal(sectionFromPath("/home"), "home");
});

test("restores only valid and authorized workspace locations", () => {
  assert.equal(resolveWorkspaceLocation("/home", "/conversas?conversation=conversation-1", scope), "/conversas?conversation=conversation-1");
  assert.equal(resolveWorkspaceLocation("/home", "/conversas?conversation=other-user", scope), "/conversas");
  assert.equal(resolveWorkspaceLocation("/configuracoes", "/conversas?conversation=conversation-1", scope), "/configuracoes");
  assert.equal(sanitizeWorkspaceLocation("https://evil.example/steal", scope), null);
});

test("stores navigation per user and clears it on logout", () => {
  const storage = memoryStorage();
  saveLastWorkspaceLocation(storage, "seller-1", "/treinamentos?training=scenario-1");
  assert.equal(readLastWorkspaceLocation(storage, "seller-1"), "/treinamentos?training=scenario-1");
  assert.equal(readLastWorkspaceLocation(storage, "seller-2"), null);
  clearLastWorkspaceLocation(storage, "seller-1");
  assert.equal(readLastWorkspaceLocation(storage, "seller-1"), null);
});

test("keeps workspace surfaces fluid on tablet and mobile widths", async () => {
  const css = await readFile(resolve("app/globals.css"), "utf8");
  assert.match(css, /@media\(max-width:900px\)[\s\S]*\.lead-browser-filters\{grid-template-columns:repeat\(2,minmax\(0,1fr\)\)\}/);
  assert.match(css, /\.opportunity-table>button\{min-width:0;width:100%;grid-template-columns:minmax\(0,1fr\) minmax\(0,1fr\)/);
  assert.match(css, /@media\(max-width:680px\)[\s\S]*\.lead-browser-filters\{grid-template-columns:1fr\}/);
  assert.match(css, /\.opportunity-table>button>span:last-child\{grid-column:auto\}/);
  assert.match(css, /@media\(max-width:480px\)[\s\S]*\.local-chat-compose textarea\{flex:1 1 100%;width:100%/);
  assert.match(css, /@media\(max-width:360px\)[\s\S]*\.local-conversations>section>header strong\{display:none\}/);
});
