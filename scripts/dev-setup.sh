#!/usr/bin/env bash
#
# Contributor onboarding script for the project.
#
# Verifies required toolchains, bootstraps local environment files, and
# installs package dependencies for the frontend, indexer, and oracle.
#
# Usage:
#   ./scripts/dev-setup.sh
#
set -euo pipefail

# Resolve repository root regardless of where the script is invoked from.
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
REPO_ROOT="$(cd "${SCRIPT_DIR}/.." && pwd)"
cd "${REPO_ROOT}"

# ---------------------------------------------------------------------------
# Output helpers
# ---------------------------------------------------------------------------
if [[ -t 1 ]]; then
  RED='\033[0;31m'
  GREEN='\033[0;32m'
  YELLOW='\033[0;33m'
  BLUE='\033[0;34m'
  BOLD='\033[1m'
  RESET='\033[0m'
else
  RED=''
  GREEN=''
  YELLOW=''
  BLUE=''
  BOLD=''
  RESET=''
fi

info() { printf '%b\n' "${BLUE}[info]${RESET} $*"; }
ok() { printf '%b\n' "${GREEN}[ok]${RESET} $*"; }
warn() { printf '%b\n' "${YELLOW}[warn]${RESET} $*"; }
fail() { printf '%b\n' "${RED}[fail]${RESET} $*" >&2; }

MISSING=()

record_missing() {
  MISSING+=("$1")
}

# ---------------------------------------------------------------------------
# Toolchain checks
# ---------------------------------------------------------------------------
check_node() {
  local required_major=20

  if ! command -v node >/dev/null 2>&1; then
    fail "node not found (requires >= ${required_major})."
    record_missing "Node.js >= ${required_major} — install from https://nodejs.org/en/download (or use nvm: https://github.com/nvm-sh/nvm)"
    return
  fi

  local version major
  version="$(node --version 2>/dev/null | sed 's/^v//')"
  major="${version%%.*}"

  if [[ -z "${major}" || ! "${major}" =~ ^[0-9]+$ ]]; then
    fail "Unable to determine node version (got '${version}')."
    record_missing "Node.js >= ${required_major} — install from https://nodejs.org/en/download"
    return
  fi

  if (( major < required_major )); then
    fail "node v${version} is too old (requires >= ${required_major})."
    record_missing "Node.js >= ${required_major} — install from https://nodejs.org/en/download (or use nvm: https://github.com/nvm-sh/nvm)"
    return
  fi

  ok "node v${version}"
}

check_rustc() {
  if ! command -v rustc >/dev/null 2>&1; then
    fail "rustc not found."
    record_missing "Rust toolchain — install from https://rustup.rs"
    return
  fi

  local version
  version="$(rustc --version 2>/dev/null | awk '{print $2}')"
  ok "rustc ${version:-unknown}"
}

check_wasm_target() {
  if ! command -v rustup >/dev/null 2>&1; then
    fail "rustup not found (needed to verify the wasm32-unknown-unknown target)."
    record_missing "rustup — install from https://rustup.rs"
    return
  fi

  if rustup target list --installed 2>/dev/null | grep -qx 'wasm32-unknown-unknown'; then
    ok "wasm32-unknown-unknown target installed"
  else
    fail "Rust target wasm32-unknown-unknown is not installed."
    record_missing "wasm32-unknown-unknown target — run: rustup target add wasm32-unknown-unknown"
  fi
}

check_docker() {
  if ! command -v docker >/dev/null 2>&1; then
    fail "docker not found."
    record_missing "Docker — install from https://docs.docker.com/get-docker/"
    return
  fi

  local version
  version="$(docker --version 2>/dev/null | sed 's/^Docker version //' | awk -F',' '{print $1}')"
  ok "docker ${version:-unknown}"
}

# ---------------------------------------------------------------------------
# Environment bootstrap
# ---------------------------------------------------------------------------
bootstrap_env() {
  if [[ -f "${REPO_ROOT}/.env" ]]; then
    ok ".env already exists — leaving it untouched"
    return
  fi

  if [[ -f "${REPO_ROOT}/.env.example" ]]; then
    cp "${REPO_ROOT}/.env.example" "${REPO_ROOT}/.env"
    ok "Copied .env.example to .env"
  else
    warn ".env.example not found — skipping .env creation"
  fi
}

# ---------------------------------------------------------------------------
# Dependency installation
# ---------------------------------------------------------------------------
install_dependencies() {
  local dir="$1"
  local label="$2"

  if [[ ! -d "${REPO_ROOT}/${dir}" ]]; then
    warn "${label} directory '${dir}' not found — skipping"
    return
  fi

  if [[ ! -f "${REPO_ROOT}/${dir}/package.json" ]]; then
    warn "${label} has no package.json in '${dir}' — skipping"
    return
  fi

  info "Installing ${label} dependencies (${dir})..."
  if (cd "${REPO_ROOT}/${dir}" && npm install); then
    ok "${label} dependencies installed"
  else
    fail "Failed to install ${label} dependencies"
    return 1
  fi
}

# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
main() {
  info "Checking required toolchains..."

  check_node
  check_rustc
  check_wasm_target
  check_docker

  if (( ${#MISSING[@]} > 0 )); then
    printf '\n'
    fail "Missing prerequisites (${#MISSING[@]}):"
    for item in "${MISSING[@]}"; do
      printf '  - %s\n' "${item}" >&2
    done
    printf '\n'
    fail "Please install the missing tools above and re-run ./scripts/dev-setup.sh"
    exit 1
  fi

  printf '\n'
  ok "All required toolchains are present"

  printf '\n'
  info "Bootstrapping environment..."
  bootstrap_env

  printf '\n'
  info "Installing dependencies..."
  install_dependencies "frontend" "frontend"
  install_dependencies "indexer" "indexer"
  install_dependencies "oracle" "oracle"

  printf '\n'
  ok "Setup complete!"
  printf '\n'
  info "Optional: enable local git hooks with:"
  printf '  git config core.hooksPath .githooks\n'
}

main "$@"