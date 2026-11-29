#!/usr/bin/env bash
set -euo pipefail

scanner=ghcr.io/aquasecurity/trivy@sha256:8f6bb947dbc528902e11f2f5be52f7b519f6a39d5d148f41166f2040499768fb
reports="${RUNNER_TEMP:-/tmp}/test-results"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
mkdir -p "$reports" "$work/source" "$work/cache"
git archive HEAD | tar -x -C "$work/source"
docker save comelect:local -o "$work/comelect.tar"

trivy() {
  docker run --rm --user "$(id -u):$(id -g)" \
    -v "$work:/scan:ro" -v "$work/cache:/scan-cache" "$scanner" --cache-dir /scan-cache "$@"
}

scan() {
  trivy "$@" --format json
}

# Keep locations and rules for secret findings without publishing matched values.
scan fs --scanners secret,vuln /scan/source \
  | jq 'del(.. | .Match?, .Code?)' > "$reports/repository-scan.json"
scan image --scanners vuln,secret --input /scan/comelect.tar \
  | jq 'del(.. | .Match?, .Code?)' > "$reports/runtime-image-scan.json"


if [[ ${COMELECT_RELEASE_SCAN:-0} == 1 ]]; then
  jq -e '[.Results[]?.Secrets[]?] | length == 0' "$reports/repository-scan.json" >/dev/null
  jq -e '[.Results[]?.Secrets[]?] | length == 0' "$reports/runtime-image-scan.json" >/dev/null
  jq -e '[.Results[]?.Vulnerabilities[]? | select(.Severity == "HIGH" or .Severity == "CRITICAL")] | length == 0' \
    "$reports/runtime-image-scan.json" >/dev/null
  trivy image --input /scan/comelect.tar --format cyclonedx \
    > "$reports/runtime-sbom.cdx.json"
fi
