import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const shaPattern = /^[a-f0-9]{40}$/;
const betaTag = /^v(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)\.(?:0|[1-9]\d*)-beta\.[1-9]\d*$/;

export function releaseVersion(tag) {
  if (typeof tag !== "string" || !betaTag.test(tag)) throw new Error("Use a numbered beta tag such as v0.1.0-beta.1.");
  return tag.slice(1);
}

export function candidate({ tag, expected, branch, cwd = process.cwd() }) {
  const version = releaseVersion(tag);
  if (!shaPattern.test(expected ?? "")) throw new Error("Enter the exact reviewed commit SHA.");
  const git = (args, input) => execFileSync("git", args, {
    cwd, input, encoding: "utf8", stdio: [input === undefined ? "ignore" : "pipe", "pipe", "ignore"],
  });
  const ref = "refs/tags/" + tag;
  let sha;
  try {
    if (git(["cat-file", "-t", ref]).trim() !== "tag") throw new Error();
    sha = git(["rev-parse", "--verify", ref + "^{commit}"]).trim();
  } catch {
    throw new Error("The beta requires an existing annotated tag.");
  }
  if (sha !== expected) throw new Error("The tag must resolve to the exact reviewed commit SHA.");
  try {
    git(["merge-base", "--is-ancestor", sha, branch]);
  } catch {
    throw new Error("The tagged revision must be reachable from the default branch.");
  }
  if (!git(["show", "-s", "--format=%s", sha]).includes("[deploy]")) {
    throw new Error("The tagged commit subject must have the [deploy] marker.");
  }
  const packageData = JSON.parse(git(["show", sha + ":package.json"]));
  if (packageData.version !== version) throw new Error("The beta tag must match the package version.");
  const packageLicense = packageData.license;
  if (packageLicense !== "SEE LICENSE IN LICENSE") {
    throw new Error("Record the approved project license in LICENSE and package.json.");
  }
  let license;
  try {
    license = git(["show", sha + ":LICENSE"]).trim();
  } catch {
    throw new Error("The tagged revision must contain the approved LICENSE.");
  }
  if (!license) throw new Error("The tagged revision must contain the approved LICENSE.");
  const files = git(["ls-tree", "-r", "--name-only", "-z", sha]);
  const attributes = git(["check-attr", "--source", sha, "-z", "--stdin", "export-ignore"], files).split("\0");
  const excluded = attributes.some((value, index) => index % 3 === 2 && value === "set");
  if (excluded) throw new Error("The release tree contains internal files excluded from the public snapshot.");
  return { sha, version };
}

export async function requireTestEvidence({ repo, sha, read }) {
  if (!shaPattern.test(sha ?? "")) throw new Error("A full SHA is required to verify tests.");
  const path = "/repos/" + repo + "/actions";
  const { workflow_runs: runs } = await read(path + "/workflows/tests.yml/runs?event=push&head_sha=" + sha + "&per_page=100");
  const run = runs?.find((entry) => entry.event === "push" && entry.head_sha === sha
    && entry.head_repository?.full_name?.toLowerCase() === repo.toLowerCase());
  if (run?.status !== "completed" || run.conclusion !== "success" || !Number.isSafeInteger(run.id)
    || !Number.isSafeInteger(run.run_attempt)) {
    throw new Error("The exact tagged revision requires a successful push run of the Tests workflow.");
  }

  const required = new Set([`Tests (${sha})`, `Visual tests (${sha})`, "Marked commit checks"]);
  for (let page = 1; required.size; page += 1) {
    const { jobs } = await read(path + `/runs/${run.id}/attempts/${run.run_attempt}/jobs?per_page=100&page=${page}`);
    for (const job of jobs ?? []) {
      if (job.status === "completed" && job.conclusion === "success") required.delete(job.name);
    }
    if (jobs?.length !== 100) break;
  }
  if (required.size) throw new Error("The required exact-SHA jobs are missing or incomplete.");
  return run.id;
}

export function githubReader(token) {
  if (!token) throw new Error("A GitHub token with Actions read access is required.");
  return async (path) => {
    const response = await fetch("https://api.github.com" + path, {
      headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + token },
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`GitHub could not verify release evidence (HTTP ${response.status}).`);
    return response.json();
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const { RELEASE_TAG: tag, RELEASE_SHA: expected, RELEASE_BRANCH: branch, GITHUB_REPOSITORY: repo,
      GH_TOKEN: token, GITHUB_OUTPUT: output } = process.env;
    const { sha, version } = candidate({ tag, expected, branch });
    const run = await requireTestEvidence({ repo, sha, read: githubReader(token) });
    if (output) appendFileSync(output, `sha=${sha}\nversion=${version}\nrun=${run}\n`);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
