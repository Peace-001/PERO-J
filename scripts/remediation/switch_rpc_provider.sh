#!/usr/bin/env bash
# switch_rpc_provider.sh
#
# Switches the Soroban RPC endpoint used by the pero-indexer by patching
# the SOROBAN_RPC_URL value in the pero-config ConfigMap, then triggers a
# rollout restart of the pero-indexer Deployment so it picks up the change.
#
# Usage:
#   switch_rpc_provider.sh --rpc-url <url> [--namespace <ns>]
#                          [--dry-run] [--confirm-mainnet] [--help]
#
# Environment variables:
#   KUBECONFIG            Path to kubeconfig (optional)
#   KUBE_CONTEXT          kubectl context to use (optional)
#   NETWORK_PASSPHRASE    Triggers Mainnet guard when set to the public-network value
#   AUDIT_LOG             Path to append structured audit entries (optional)
#
# Safety gates:
#   - set -euo pipefail
#   - RPC URL is validated (must start with https:// or http://)
#   - Namespace validated against RFC 1123 rules
#   - Mainnet requires --confirm-mainnet
#   - --dry-run prints all kubectl commands without executing them

set -euo pipefail

# ── Constants ──────────────────────────────────────────────────────────────────
readonly SCRIPT_NAME="switch_rpc_provider"
readonly MAINNET_PASSPHRASE="Public Global Stellar Network ; September 2015"
readonly CONFIGMAP_NAME="pero-config"
readonly DEPLOYMENT_NAME="pero-indexer"
readonly DEFAULT_NAMESPACE="default"
readonly ROLLOUT_TIMEOUT="120s"

# ── Defaults ───────────────────────────────────────────────────────────────────
DRY_RUN=false
CONFIRM_MAINNET=false
NAMESPACE="$DEFAULT_NAMESPACE"
RPC_URL=""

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
Usage: $(basename "$0") --rpc-url <url> [OPTIONS]

Switches the Soroban RPC endpoint in the pero-config ConfigMap and restarts
the pero-indexer Deployment to pick up the change.

Options:
  --rpc-url <url>     New Soroban RPC URL (required; must start with
                      https:// or http://).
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

is_valid_namespace() {
  local ns="$1"
  [[ -n "$ns" ]] && [[ "$ns" =~ ^[a-z0-9][a-z0-9-]{0,61}[a-z0-9]$|^[a-z0-9]$ ]]
}

# Accept http:// and https:// URLs only. The host portion must be non-empty.
is_valid_rpc_url() {
  local url="$1"
  [[ "$url" =~ ^https?://[^[:space:]]+$ ]]
}

# ── Argument parsing ───────────────────────────────────────────────────────────
while [[ $# -gt 0 ]]; do
  case "$1" in
    --rpc-url)
      [[ $# -lt 2 ]] && die "--rpc-url requires a value."
      RPC_URL="$2"
      shift 2
      ;;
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
[[ -z "$RPC_URL" ]] && die "--rpc-url is required."

is_valid_rpc_url "$RPC_URL" \
  || die "Invalid --rpc-url '${RPC_URL}'. Must start with https:// or http://."

is_valid_namespace "$NAMESPACE" \
  || die "Invalid namespace '${NAMESPACE}'. Must match RFC 1123 label rules."

# Build base kubectl command.
KUBECTL_BASE="kubectl"
if [[ -n "${KUBE_CONTEXT:-}" ]]; then
  KUBECTL_BASE="kubectl --context=${KUBE_CONTEXT}"
fi

IS_MAINNET=false
if [[ "${NETWORK_PASSPHRASE:-}" == "$MAINNET_PASSPHRASE" ]]; then
  IS_MAINNET=true
fi

ACTIVE_CONTEXT=""
if command -v kubectl >/dev/null 2>&1; then
  ACTIVE_CONTEXT="$(${KUBECTL_BASE} config current-context 2>/dev/null || true)"
fi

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
log "INFO" "Switching RPC provider to '${RPC_URL}' (namespace='${NAMESPACE}', dry_run=${DRY_RUN}, mainnet=${IS_MAINNET})"
audit "switch_rpc_provider" "started" "rpc_url=${RPC_URL} namespace=${NAMESPACE} dry_run=${DRY_RUN}"

PATCH_CMD="${KUBECTL_BASE} patch configmap/${CONFIGMAP_NAME} --namespace=${NAMESPACE} --type=merge --patch={\"data\":{\"SOROBAN_RPC_URL\":\"${RPC_URL}\"}}"
RESTART_CMD="${KUBECTL_BASE} rollout restart deployment/${DEPLOYMENT_NAME} --namespace=${NAMESPACE}"
WAIT_CMD="${KUBECTL_BASE} rollout status deployment/${DEPLOYMENT_NAME} --namespace=${NAMESPACE} --timeout=${ROLLOUT_TIMEOUT}"

if [[ "$DRY_RUN" == "true" ]]; then
  log "DRY-RUN" "Would run: ${PATCH_CMD}"
  log "DRY-RUN" "Would run: ${RESTART_CMD}"
  log "DRY-RUN" "Would run: ${WAIT_CMD}"
  audit "switch_rpc_provider" "dry-run-complete" "rpc_url=${RPC_URL} namespace=${NAMESPACE}"
  exit 0
fi

# Step 1 — patch the ConfigMap.
log "INFO" "Patching ConfigMap '${CONFIGMAP_NAME}'..."
PATCH_JSON="{\"data\":{\"SOROBAN_RPC_URL\":\"${RPC_URL}\"}}"
if ! ${KUBECTL_BASE} patch "configmap/${CONFIGMAP_NAME}" \
       "--namespace=${NAMESPACE}" \
       --type=merge \
       "--patch=${PATCH_JSON}"; then
  audit "switch_rpc_provider" "failed" "rpc_url=${RPC_URL} phase=patch"
  die "kubectl patch configmap failed."
fi

log "INFO" "ConfigMap patched. Triggering rollout restart of '${DEPLOYMENT_NAME}'..."

# Step 2 — restart the deployment.
if ! ${KUBECTL_BASE} rollout restart "deployment/${DEPLOYMENT_NAME}" \
       "--namespace=${NAMESPACE}"; then
  audit "switch_rpc_provider" "failed" "rpc_url=${RPC_URL} phase=restart"
  die "kubectl rollout restart failed."
fi

log "INFO" "Waiting for rollout to complete (timeout=${ROLLOUT_TIMEOUT})..."

# Step 3 — wait for healthy rollout.
if ! ${KUBECTL_BASE} rollout status "deployment/${DEPLOYMENT_NAME}" \
       "--namespace=${NAMESPACE}" \
       "--timeout=${ROLLOUT_TIMEOUT}"; then
  audit "switch_rpc_provider" "failed" "rpc_url=${RPC_URL} phase=rollout-wait"
  die "Rollout did not complete within ${ROLLOUT_TIMEOUT}."
fi

log "INFO" "RPC provider switched to '${RPC_URL}' and deployment is healthy."
audit "switch_rpc_provider" "success" "rpc_url=${RPC_URL} namespace=${NAMESPACE}"
