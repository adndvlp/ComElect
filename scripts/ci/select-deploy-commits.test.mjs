import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { selectDeployCommits } from "./select-deploy-commits.mjs";

test("selects every marked title in a push whose tip is unmarked", () => {
  const commits = [
    { id: "a".repeat(40), message: "fix: checkout [deploy]" },
    { id: "b".repeat(40), message: "[deploy] test the admin flow" },
    { id: "c".repeat(40), message: "docs: update\n\n[deploy]" },
    { id: "d".repeat(40), message: "docs: literal marker [Deploy]" },
  ];

  assert.deepEqual(selectDeployCommits("push", { commits }), [
    commits[0].id,
    commits[1].id,
  ]);
});

test("skips unmarked pushes and branch deletions", () => {
  const id = "a".repeat(40);
  assert.deepEqual(
    selectDeployCommits("push", { commits: [{ id, message: "docs: update" }] }),
    [],
  );
  assert.deepEqual(selectDeployCommits("push", { deleted: true }), []);
});

function createRepository(t) {
  const directory = mkdtempSync(join(tmpdir(), "comelect-ci-"));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const git = (...args) => execFileSync("git", args, {
    cwd: directory,
    encoding: "utf8",
  }).trim();
  git("init", "--quiet");
  git("config", "user.name", "CI tests");
  git("config", "user.email", "ci@example.invalid");
  git("config", "commit.gpgsign", "false");

  return {
    directory,
    commit(message) {
      git("commit", "--allow-empty", "--quiet", "-m", message);
      return git("rev-parse", "HEAD");
    },
  };
}

test("uses Git history when GitHub may have truncated the push payload", (t) => {
  const { directory, commit } = createRepository(t);
  const before = commit("setup");
  const marked = commit("fix: checkout [deploy]");
  const after = commit("docs: update");
  const commits = Array(2048).fill({ id: after, message: "docs: update" });

  assert.deepEqual(selectDeployCommits("push", { before, after, commits }, directory), [marked]);
});

test("selects commits from the PR, excluding commits already on its base", (t) => {
  const { directory, commit } = createRepository(t);
  const base = { sha: commit("setup [deploy]") };
  const marked = commit("feat: checkout [deploy]");
  const head = { sha: commit("docs: explain CI\n[deploy]") };

  assert.deepEqual(
    selectDeployCommits("pull_request", {
      action: "opened",
      pull_request: { base, head },
    }, directory),
    [marked],
  );
});

test("a PR update only selects marked commits newly added to the PR", (t) => {
  const { directory, commit } = createRepository(t);
  const base = { sha: commit("setup") };
  const before = commit("feat: checkout [deploy]");
  const marked = commit("fix: confirm payment [deploy]");
  const head = { sha: commit("docs: explain CI") };

  assert.deepEqual(
    selectDeployCommits("pull_request", {
      action: "synchronize",
      before,
      pull_request: { base, head },
    }, directory),
    [marked],
  );
});

test("prints only the selected SHAs as JSON for the workflow", (t) => {
  const { directory } = createRepository(t);
  const id = "a".repeat(40);
  const eventPath = join(directory, "event.json");
  writeFileSync(eventPath, JSON.stringify({ commits: [{ id, message: "fix: checkout [deploy]" }] }));
  const script = fileURLToPath(new URL("./select-deploy-commits.mjs", import.meta.url));

  const output = execFileSync(process.execPath, [script], {
    cwd: directory,
    encoding: "utf8",
    env: { ...process.env, GITHUB_EVENT_NAME: "push", GITHUB_EVENT_PATH: eventPath },
  });

  assert.deepEqual(JSON.parse(output), [id]);
});
