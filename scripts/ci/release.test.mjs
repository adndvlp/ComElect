import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { candidate, requireTestEvidence, releaseVersion } from "../release/verify.mjs";

const repo = "pochtlan/comelect";
const sha = "a".repeat(40);
const run = {
  id: 42, run_attempt: 2, event: "push", status: "completed",
  head_sha: sha, conclusion: "success", head_repository: { full_name: repo },
};
const jobs = [`Tests (${sha})`, `Visual tests (${sha})`, "Marked commit checks"]
  .map((name) => ({ name, conclusion: "success", status: "completed" }));

test("only accepts numbered beta tags", () => {
  assert.equal(releaseVersion("v0.1.0-beta.1"), "0.1.0-beta.1");
  for (const tag of ["v0.1.0", "main", "v0.1.0-beta.1/other", "v00.1.0-beta.1", "--help", "v0.1.0-beta.0"]) {
    assert.throws(() => releaseVersion(tag), /beta tag/i);
  }
});

test("requires the newest push run and all exact-SHA jobs to succeed", async () => {
  const labels = [];
  function evidence(runs, attempts) {
    return requireTestEvidence({
      repo, sha, async read(path) {
        labels.push(path);
        return path.includes("/jobs") ? { jobs: attempts } : { workflow_runs: runs };
      },
    });
  }
  assert.equal(await evidence([run], jobs), 42);
  assert.match(labels[0], /head_sha=a{40}/);
  assert.match(labels[1], /42\/attempts\/2\/jobs/);
  await assert.rejects(evidence([{ ...run, conclusion: "failure" }, run], jobs), /successful push/i);
  await assert.rejects(evidence([{ ...run, head_sha: "b".repeat(40) }], jobs), /successful push/i);
  await assert.rejects(evidence([{ ...run, event: "pull_request" }], jobs), /successful push/i);
  await assert.rejects(evidence([{ ...run, head_repository: { full_name: "another/fork" } }], jobs), /successful push/i);
  await assert.rejects(evidence([run], jobs.slice(1)), /missing|incomplete/i);
  await assert.rejects(evidence([run], jobs.map((job) => ({ ...job, conclusion: "skipped" }))), /missing|incomplete/i);
});

test("requires a licensed, clean beta tag on the branch and the exact dispatch revision", () => {
  const root = mkdtempSync(join(tmpdir(), "comelect-release-test-"));
  const git = (...args) => execFileSync("git", args, { cwd: root, encoding: "utf8" }).trim();
  const write = (name, content) => writeFileSync(join(root, name), content);
  const commit = (message) => {
    git("add", ".");
    git("commit", "-m", message);
    return git("rev-parse", "HEAD");
  };
  try {
    git("init", "--initial-branch=main");
    git("config", "user.name", "Release Test");
    git("config", "user.email", "test@example.invalid");
    write("package.json", '{"version":"0.1.0-beta.1","license":"SEE LICENSE IN LICENSE"}');
    write(".gitattributes", "/private.md export-ignore\n");
    const inputs = { tag: "v0.1.0-beta.1", branch: "refs/heads/main", cwd: root };
    commit("Initial development revision");
    git("tag", inputs.tag);
    assert.throws(() => candidate({ ...inputs, expected: git("rev-parse", "HEAD") }), /annotated/i);
    git("tag", "-d", inputs.tag);
    git("tag", "-a", inputs.tag, "-m", "Beta test");
    assert.throws(() => candidate({ ...inputs, expected: git("rev-parse", "HEAD") }), /marker|deploy/i);

    write("LICENSE", "Approved release fixture license");
    write("private.md", "Private synthetic fixture");
    const unfiltered = commit("Add release candidate [deploy]");
    git("tag", "-fa", inputs.tag, "-m", "Beta test");
    assert.throws(() => candidate({ ...inputs, expected: unfiltered }), /excluded|internal/i);
    git("rm", "private.md");
    const clean = commit("Remove internal fixture [deploy]");
    git("tag", "-fa", inputs.tag, "-m", "Beta test");
    assert.deepEqual(candidate({ ...inputs, expected: clean }), { sha: clean, version: "0.1.0-beta.1" });
    assert.throws(() => candidate({ ...inputs, expected: unfiltered }), /exact|revision|commit SHA/i);
    assert.match(readFileSync(join(root, "LICENSE"), "utf8"), /Approved/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
