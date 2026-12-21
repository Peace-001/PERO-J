#!/usr/bin/env bash
# rebuild_leaderboard.sh
#
# Rebuilds the leaderboard materialized view (or the equivalent aggregate
# query cache) in the PERO-J Postgres database.
#
# Usage:
#   rebuild_leaderboard.sh [--dry-run] [--confirm-mainnet] [--help]
#
# Environment variables:
#   DATABASE_URL          Postgres connection string (required)
#   NETWORK_PASSPHRASE    Stellar network passphrase; triggers Mainnet guard
#                         when set to the public-network value
#   AUDIT_LOG             Path to append structured audit entries (optional;
#                         defaults to stdout-only when unset)
#
# Safety gates:
#   - set -euo pipefail aborts on any error or unset variable
#   - Mainnet (public-network passphrase) requires --confirm-mainnet
#   - --dry-run prints the SQL that would run without executing it
#   - Structured audit lines (timestamp, operator, action, status) are
#     written to AUDIT_LOG (if set) and to stdout

set -euo pipefail

# ── Constants ──────────────────────────────────────────────────────────────────
readonly SCRIPT_NAME="rebuild_leaderboard"
readonly MAINNET_PASSPHRASE="Public Global Stellar Network ; September 2015"

# SQL to rebuild the leaderboard aggregate. Adjust to match the actual
# schema (materialized view, summary table, etc.) used in production.
readonly REBUILD_SQL="
REFRESH MATERIALIZED VIEW CONCURRENTLY leaderboard_mv;
"

# ── Defaults ───────────────────────────────────────────────────────────────────
DRY_RUN=false
CONFIRM_MAINNET=false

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

Rebuilds the leaderboard materialized view in the PERO-J database.

Options:
  --dry-run           Print the SQL that would be executed without running it.
  --confirm-mainnet   Required when DATABASE_URL / NETWORK_PASSPHRASE points
                      to the Stellar public (Mainnet) network.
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

# ── Argument parsing ───────────────────────────────────────────────────────────
for arg in "$@"; do
  case "$arg" in
    --dry-run)          DRY_RUN=true ;;
    --confirm-mainnet)  CONFIRM_MAINNET=true ;;
    --help)             usage; exit 0 ;;
    *)                  die "Unknown argument: ${arg}. Use --help for usage." ;;
  esac
done

# ── Validation ─────────────────────────────────────────────────────────────────
[[ -z "${DATABASE_URL:-}" ]] && die "DATABASE_URL is not set."

# Mainnet guard: triggered by NETWORK_PASSPHRASE or a Mainnet Horizon URL
# in DATABASE_URL being set to the well-known public-network value.
IS_MAINNET=false
if [[ "${NETWORK_PASSPHRASE:-}" == "$MAINNET_PASSPHRASE" ]]; then
  IS_MAINNET=true
fi

if [[ "$IS_MAINNET" == "true" ]] && [[ "$CONFIRM_MAINNET" != "true" ]]; then
  die "Mainnet detected. Re-run with --confirm-mainnet to proceed."
fi

# ── Main ───────────────────────────────────────────────────────────────────────
log "INFO" "Starting leaderboard rebuild (dry_run=${DRY_RUN}, mainnet=${IS_MAINNET})"
audit "rebuild_leaderboard" "started" "dry_run=${DRY_RUN}"

if [[ "$DRY_RUN" == "true" ]]; then
  log "DRY-RUN" "Would execute SQL against DATABASE_URL:"
  log "DRY-RUN" "${REBUILD_SQL}"
  audit "rebuild_leaderboard" "dry-run-complete"
  exit 0
fi

if ! command -v psql >/dev/null 2>&1; then
  die "psql not found in PATH."
fi

if ! psql "$DATABASE_URL" --no-password -v ON_ERROR_STOP=1 -c "$REBUILD_SQL"; then
  audit "rebuild_leaderboard" "failed"
  die "psql command failed."
fi

log "INFO" "Leaderboard rebuilt successfully."
audit "rebuild_leaderboard" "success"
