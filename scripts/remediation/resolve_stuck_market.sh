#!/usr/bin/env bash
# resolve_stuck_market.sh
#
# Manually resolves a prediction market that is stuck in an unresolved state
# by directly updating the markets table in Postgres.
#
# Usage:
#   resolve_stuck_market.sh --market-id <id> --outcome <yes|no|void>
#                           [--dry-run] [--confirm-mainnet] [--help]
#
# Environment variables:
#   DATABASE_URL          Postgres connection string (required)
#   NETWORK_PASSPHRASE    Stellar network passphrase; triggers Mainnet guard
#   AUDIT_LOG             Path to append structured audit entries (optional)
#
# Safety gates:
#   - set -euo pipefail
#   - --market-id and --outcome are validated before any mutation
#   - Mainnet requires --confirm-mainnet
#   - --dry-run prints SQL without executing it

set -euo pipefail

# ── Constants ──────────────────────────────────────────────────────────────────
readonly SCRIPT_NAME="resolve_stuck_market"
readonly MAINNET_PASSPHRASE="Public Global Stellar Network ; September 2015"
readonly VALID_OUTCOMES="yes no void"

# ── Defaults ───────────────────────────────────────────────────────────────────
DRY_RUN=false
CONFIRM_MAINNET=false
MARKET_ID=""
OUTCOME=""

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
Usage: $(basename "$0") --market-id <id> --outcome <yes|no|void> [OPTIONS]

Manually resolves a stuck prediction market by updating its resolved state.

Options:
  --market-id <id>    Market identifier to resolve (required; alphanumeric,
                      hyphens, and underscores only).
  --outcome <value>   Resolution outcome: yes, no, or void (required).
  --dry-run           Print the SQL that would be executed without running it.
  --confirm-mainnet   Required when targeting the Stellar public network.
  --help              Show this help message and exit.

Environment variables:
  DATABASE_URL         Postgres connection string (required).
  NETWORK_PASSPHRASE   Triggers Mainnet confirmation guard when set to the
                       public-network passphrase.
  AUDIT_LOG            Path to append structured audit log entries (optional).
EOF
}

die() {
  log "ERROR" "$*"
  exit 1
}

is_valid_outcome() {
  local outcome="$1"
  local valid
  for valid in $VALID_OUTCOMES; do
    [[ "$valid" == "$outcome" ]] && return 0
  done
  return 1
}

# market-id must be non-empty and contain only alphanumerics, hyphens, underscores.
is_valid_market_id() {
  local id="$1"
  [[ -n "$id" ]] && [[ "$id" =~ ^[A-Za-z0-9_-]+$ ]]
}

# ── Argument parsing ───────────────────────────────────────────────────────────
while [[ $# -gt 0 ]]; do
  case "$1" in
    --market-id)
      [[ $# -lt 2 ]] && die "--market-id requires a value."
      MARKET_ID="$2"
      shift 2
      ;;
    --outcome)
      [[ $# -lt 2 ]] && die "--outcome requires a value."
      OUTCOME="$2"
      shift 2
      ;;
    --dry-run)          DRY_RUN=true;         shift ;;
    --confirm-mainnet)  CONFIRM_MAINNET=true;  shift ;;
    --help)             usage; exit 0 ;;
    *)                  die "Unknown argument: ${1}. Use --help for usage." ;;
  esac
done

# ── Validation ─────────────────────────────────────────────────────────────────
[[ -z "${DATABASE_URL:-}" ]] && die "DATABASE_URL is not set."
[[ -z "$MARKET_ID" ]]        && die "--market-id is required."
[[ -z "$OUTCOME" ]]          && die "--outcome is required."

is_valid_market_id "$MARKET_ID" \
  || die "Invalid --market-id '${MARKET_ID}'. Use alphanumerics, hyphens, and underscores only."

is_valid_outcome "$OUTCOME" \
  || die "Invalid --outcome '${OUTCOME}'. Must be one of: ${VALID_OUTCOMES}."

IS_MAINNET=false
if [[ "${NETWORK_PASSPHRASE:-}" == "$MAINNET_PASSPHRASE" ]]; then
  IS_MAINNET=true
fi

if [[ "$IS_MAINNET" == "true" ]] && [[ "$CONFIRM_MAINNET" != "true" ]]; then
  die "Mainnet detected. Re-run with --confirm-mainnet to proceed."
fi

# ── Build SQL ──────────────────────────────────────────────────────────────────
# Single-quoted string literals in SQL are safe here because MARKET_ID and
# OUTCOME are validated above against strict allow-lists before substitution.
RESOLVE_SQL="
UPDATE markets
   SET resolved    = TRUE,
       outcome     = '${OUTCOME}',
       updated_at  = NOW()
 WHERE id = '${MARKET_ID}'
   AND resolved IS NOT TRUE;
"

# ── Main ───────────────────────────────────────────────────────────────────────
log "INFO" "Resolving market '${MARKET_ID}' to outcome '${OUTCOME}' (dry_run=${DRY_RUN}, mainnet=${IS_MAINNET})"
audit "resolve_stuck_market" "started" "market_id=${MARKET_ID} outcome=${OUTCOME} dry_run=${DRY_RUN}"

if [[ "$DRY_RUN" == "true" ]]; then
  log "DRY-RUN" "Would execute SQL against DATABASE_URL:"
  log "DRY-RUN" "${RESOLVE_SQL}"
  audit "resolve_stuck_market" "dry-run-complete" "market_id=${MARKET_ID}"
  exit 0
fi

if ! command -v psql >/dev/null 2>&1; then
  die "psql not found in PATH."
fi

if ! psql "$DATABASE_URL" --no-password -v ON_ERROR_STOP=1 -c "$RESOLVE_SQL"; then
  audit "resolve_stuck_market" "failed" "market_id=${MARKET_ID}"
  die "psql command failed."
fi

log "INFO" "Market '${MARKET_ID}' resolved to '${OUTCOME}' successfully."
audit "resolve_stuck_market" "success" "market_id=${MARKET_ID} outcome=${OUTCOME}"
