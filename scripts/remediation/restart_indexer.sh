#!/usr/bin/env bash
# restart_indexer.sh
#
# Rolls out a restart of the pero-indexer Kubernetes Deployment by issuing
# a zero-downtime rollout restart, then waits for it to complete.
#
# Usage:
#   restart_indexer.sh [--namespace <ns>] [--dry-run] [--confirm-mainnet]
#                      [--help]
#
# Environment variables:
#   KUBECONFIG            Path to kubeconfig (optional; defaults to kubectl default)
#   KUBE_CONTEXT          kubectl context to use (optional)
#   NETWORK_PASSPHRASE    Triggers Mainnet guard when set to the public-network value
#   AUDIT_LOG             Path to append structured audit entries (optional)
#
# Safety gates:
#   - set -euo pipefail
#   - Namespace is validated to contain only safe k8s label characters
#   - Mainnet (public-network passphrase or a context name containing "prod"
#     or "mainnet") requires --confirm-mainnet
#   - --dry-run prints the kubectl commands without running them

set -euo pipefail

# ── Constants ──────────────────────────────────────────────────────────────────
readonly SCRIPT_NAME="restart_indexer"
readonly MAINNET_PASSPHRASE="Public Global Stellar Network ; September 2015"
readonly DEPLOYMENT_NAME="pero-indexer"
readonly DEFAULT_NAMESPACE="default"
readonly ROLLOUT_TIMEOUT="120s"

# ── Defaults ───────────────────────────────────────────────────────────────────
DRY_RUN=false
CONFIRM_MAINNET=false
NAMESPACE="$DEFAULT_NAMESPACE"

# ── Helpers ────────────────────────────────────────────────────────────────────
log() {
  local level="$1"
  shift
  local ts
  ts="$(date -u +%Y-%m-%dT%H:%M:%SZ)"
  local msg="[${ts}] [${SCRIPT_NAME}] [${level}] $*"
  echo "$msg"
  if [[ -n "${AUDIT_LOG:-}" ]]; then
    echo "$msg" >> "$AUDIT_LOG"
  fi
}

audit() {
  log "AUDIT" "operator=$(id -un) action=$1 status=$2 ${3:-}"
}

usage() {
  cat <<EOF
Usage: $(basename "$0") [OPTIONS]

Restarts the pero-indexer Kubernetes Deployment via a rollout restart.

Options:
  --namespace <ns>    Kubernetes namespace (default: ${DEFAULT_NAMESPACE}).
  --dry-run           Print the kubectl commands without executing them.
  --confirm-mainnet   Required when NETWORK_PASSPHRASE is the public-network
                      value, or when the active kube-context name contains
                      "prod" or "mainnet".
  --help              Show this help message and exit.

Environment variables:
  KUBECONFIG           Path to kubeconfig (optional).
  KUBE_CONTEXT         kubectl context to use (optional).
  NETWORK_PASSPHRASE   Triggers Mainnet guard when set to the public-network
                       passphrase.
  AUDIT_LOG            Path to append structured audit log entries (optional).
EOF
}

die() {
  log "ERROR" "$*"
  exit 1
}

# Kubernetes namespaces follow RFC 1123 label rules.
is_valid_namespace() {
  local ns="$1"
  [[ -n "$ns" ]] && [[ "$ns" =~ ^[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$|^[a-z0-9]$ ]]
}

# ── Argument parsing ───────────────────────────────────────────────────────────
while [[ $# -gt 0 ]]; do
  case "$1" in
    --namespace)
      [[ $# -lt 2 ]] && die "--namespace requires a value."
      NAMESPACE="$2"
      shift 2
      ;;
    --dry-run)          DRY_RUN=true;         shift ;;
    --confirm-mainnet)  CONFIRM_MAINNET=true;  shift ;;
    --help)             usage; exit 0 ;;
    *)                  die "Unknown argument: ${1}. Use --help for usage." ;;
  esac
done

# ── Validation ─────────────────────────────────────────────────────────────────
is_valid_namespace "$NAMESPACE" \
  || die "Invalid namespace '${NAMESPACE}'. Must match RFC 1123 label rules."

# Build the base kubectl command, optionally injecting context.
KUBECTL_BASE="kubectl"
if [[ -n "${KUBE_CONTEXT:-}" ]]; then
  KUBECTL_BASE="kubectl --context=${KUBE_CONTEXT}"
fi

# Mainnet guard: triggered by NETWORK_PASSPHRASE or a context name that
# contains "prod" or "mainnet" (case-insensitive).
IS_MAINNET=false
if [[ "${NETWORK_PASSPHRASE:-}" == "$MAINNET_PASSPHRASE" ]]; then
  IS_MAINNET=true
fi

ACTIVE_CONTEXT=""
if command -v kubectl >/dev/null 2>&1; then
  ACTIVE_CONTEXT="$(${KUBECTL_BASE} config current-context 2>/dev/null || true)"
fi

# Use a lowercase copy for the pattern match only.
active_context_lower="${ACTIVE_CONTEXT,,}"
if [[ "$active_context_lower" == *"prod"* ]] || [[ "$active_context_lower" == *"mainnet"* ]]; then
  IS_MAINNET=true
fi

if [[ "$IS_MAINNET" == "true" ]] && [[ "$CONFIRM_MAINNET" != "true" ]]; then
  die "Mainnet detected (context='${ACTIVE_CONTEXT}'). Re-run with --confirm-mainnet to proceed."
fi

if ! command -v kubectl >/dev/null 2>&1; then
  if [[ "$DRY_RUN" != "true" ]]; then
    die "kubectl not found in PATH."
  fi
  log "WARN" "kubectl not found; continuing in --dry-run mode."
fi

# ── Main ───────────────────────────────────────────────────────────────────────
log "INFO" "Restarting deployment '${DEPLOYMENT_NAME}' in namespace '${NAMESPACE}' (dry_run=${DRY_RUN}, mainnet=${IS_MAINNET})"
audit "restart_indexer" "started" "namespace=${NAMESPACE} context=${ACTIVE_CONTEXT:-unset} dry_run=${DRY_RUN}"

RESTART_CMD="${KUBECTL_BASE} rollout restart deployment/${DEPLOYMENT_NAME} --namespace=${NAMESPACE}"
WAIT_CMD="${KUBECTL_BASE} rollout status deployment/${DEPLOYMENT_NAME} --namespace=${NAMESPACE} --timeout=${ROLLOUT_TIMEOUT}"

if [[ "$DRY_RUN" == "true" ]]; then
  log "DRY-RUN" "Would run: ${RESTART_CMD}"
  log "DRY-RUN" "Would run: ${WAIT_CMD}"
  audit "restart_indexer" "dry-run-complete" "namespace=${NAMESPACE}"
  exit 0
fi

if ! ${KUBECTL_BASE} rollout restart "deployment/${DEPLOYMENT_NAME}" "--namespace=${NAMESPACE}"; then
  audit "restart_indexer" "failed" "namespace=${NAMESPACE} phase=restart"
  die "kubectl rollout restart failed."
fi

log "INFO" "Waiting for rollout to complete (timeout=${ROLLOUT_TIMEOUT})..."

if ! ${KUBECTL_BASE} rollout status "deployment/${DEPLOYMENT_NAME}" "--namespace=${NAMESPACE}" "--timeout=${ROLLOUT_TIMEOUT}"; then
  audit "restart_indexer" "failed" "namespace=${NAMESPACE} phase=rollout-wait"
  die "Rollout did not complete within ${ROLLOUT_TIMEOUT}."
fi

log "INFO" "Deployment '${DEPLOYMENT_NAME}' restarted and healthy."
audit "restart_indexer" "success" "namespace=${NAMESPACE}"
