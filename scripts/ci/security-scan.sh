#!/usr/bin/env bash
set -euo pipefail

scanner=ghcr.io/aquasecurity/trivy@sha256:8f6bb947dbc528902e11f2f5be52f7b519f6a39d5d148f41166f2040499768fb
reports="${RUNNER_TEMP:-/tmp}/test-results"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
mkdir -p "$reports" "$work/source"
git archive HEAD | tar -x -C "$work/source"
docker save comelect:local -o "$work/comelect.tar"

scan() {
  docker run --rm -v "$work:/scan:ro" -v "$work/cache:/root/.cache/trivy" "$scanner" "$@" --format json
}

# Keep locations and rules for secret findings without publishing matched values.
scan fs --scanners secret,vuln /scan/source \
  | jq 'del(.. | .Match?, .Code?)' > "$reports/repository-scan.json"
scan image --scanners vuln,secret --input /scan/comelect.tar \
  | jq 'del(.. | .Match?, .Code?)' > "$reports/runtime-image-scan.json"
