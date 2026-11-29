import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { test } from "node:test";
import yaml from "js-yaml";

const document = yaml.load(readFileSync("docs/openapi.yaml", "utf8"));
const root = "app/(frontend)/api";

test("OpenAPI lists each implemented storefront operation", () => {
  const actual = new Map();
  for (const item of readdirSync(root, { recursive: true, withFileTypes: true })) {
    if (!item.isFile() || item.name !== "route.ts") continue;
    const directory = relative(root, item.parentPath).split(sep).join("/").replace(/\[([^\]]+)\]/g, "{$1}");
    const route = "/api/" + directory;
    const source = readFileSync(join(item.parentPath, item.name), "utf8");
    actual.set(route, [...source.matchAll(/export (?:async )?function (GET|POST|PUT|PATCH|DELETE)\b/g)]
      .map(([, method]) => method.toLowerCase()).sort());
  }
  assert.equal(document.openapi, "3.1.1");
  assert.deepEqual(Object.keys(document.paths).sort(), [...actual.keys()].sort());
  for (const [route, methods] of actual) {
    assert.deepEqual(Object.keys(document.paths[route]).sort(), methods, route);
  }
});

test("OpenAPI schema pointers and security schemes resolve", () => {
  const operations = new Set();
  function check(value) {
    if (value === null || typeof value !== "object") return;
    if (value.$ref) {
      assert.match(value.$ref, /^#\//);
      const keys = value.$ref.slice(2).split("/").map((key) => key.replaceAll("~1", "/").replaceAll("~0", "~"));
      assert.ok(keys.reduce((current, key) => current?.[key], document), "Unresolved " + value.$ref);
    }
    if (value.operationId) {
      assert.ok(!operations.has(value.operationId), "Duplicate " + value.operationId);
      operations.add(value.operationId);
    }
    if (Array.isArray(value.security)) {
      for (const alternative of value.security) {
        for (const scheme of Object.keys(alternative)) assert.ok(document.components.securitySchemes[scheme], scheme);
      }
    }
    for (const child of Object.values(value)) check(child);
  }
  check(document);
});
