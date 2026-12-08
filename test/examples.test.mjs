// Validates examples/<event>/{valid,invalid}/*.json against schemas/<event>.schema.json.
import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020.js";

const root = new URL("../", import.meta.url);
const readJson = (path) => JSON.parse(readFileSync(new URL(path, root), "utf8"));
const list = (path) => (existsSync(new URL(path, root)) ? readdirSync(new URL(path, root)) : []);

// Every event that has a schema or examples must have both.
const events = new Set([
  ...list("schemas/").map((f) => f.replace(".schema.json", "")),
  ...list("examples/"),
]);

for (const event of events) {
  test(event, () => {
    const schemaPath = `schemas/${event}.schema.json`;
    assert.ok(existsSync(new URL(schemaPath, root)), `${schemaPath} is missing`);
    const validate = new Ajv2020({ strict: true }).compile(readJson(schemaPath));

    for (const kind of ["valid", "invalid"]) {
      const files = list(`examples/${event}/${kind}/`);
      assert.ok(files.length > 0, `examples/${event}/${kind}/ needs at least one example`);
      for (const file of files) {
        const ok = validate(readJson(`examples/${event}/${kind}/${file}`));
        assert.equal(ok, kind === "valid", `${kind}/${file}: ${JSON.stringify(validate.errors)}`);
      }
    }
  });
}
