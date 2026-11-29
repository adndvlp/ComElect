import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";

const PUSH_PAYLOAD_LIMIT = 2048;
const DEPLOY_MARKER = "[deploy]";
const isCommit = (sha) => typeof sha === "string" && /^[0-9a-f]{40}$/.test(sha);

function markedCommits(commits) {
  return commits
    .filter(({ message }) => message.split(/\r?\n/, 1)[0].includes(DEPLOY_MARKER))
    .map(({ id }) => id);
}

function hasCommit(cwd, sha) {
  return isCommit(sha) && spawnSync("git", ["cat-file", "-e", `${sha}^{commit}`], {
    cwd,
    stdio: "ignore",
  }).status === 0;
}

function commitsInRange(cwd, head, excluded) {
  if (![head, ...excluded].every(isCommit)) {
    throw new Error("Expected GitHub commit SHAs to enumerate revisions for CI.");
  }

  const log = execFileSync("git", [
    "log", "-z", "--reverse", "--format=%H%x00%B", head,
    ...excluded.map((sha) => `^${sha}`), "--",
  ], { cwd, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });

  const fields = log.split("\0");
  const commits = [];
  for (let index = 0; index + 1 < fields.length; index += 2) {
    commits.push({ id: fields[index], message: fields[index + 1] });
  }
  return commits;
}

export function selectDeployCommits(eventName, event, cwd = process.cwd()) {
  if (eventName === "push") {
    if (event.deleted) return [];
    if (event.commits.length < PUSH_PAYLOAD_LIMIT) return markedCommits(event.commits);

    if (!hasCommit(cwd, event.before)) {
      throw new Error("The push commit list may be incomplete and its previous revision is unavailable.");
    }
    return markedCommits(commitsInRange(cwd, event.after, [event.before]));
  }

  if (eventName === "pull_request") {
    const { base, head } = event.pull_request;
    const excluded = [base.sha];
    if (event.action === "synchronize" && hasCommit(cwd, event.before)) {
      excluded.push(event.before);
    }
    return markedCommits(commitsInRange(cwd, head.sha, excluded));
  }

  throw new Error(`Unsupported event for test selection: ${eventName}`);
}

if (import.meta.main) {
  const event = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, "utf8"));
  const commits = selectDeployCommits(process.env.GITHUB_EVENT_NAME, event);
  process.stdout.write(`${JSON.stringify(commits)}\n`);
}
