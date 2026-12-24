# Contributing

Thanks for your interest in contributing! This document describes the process for opening issues and submitting pull requests.

## Architecture Overview

For a high-level view of how the Soroban contracts, indexer/API, PostgreSQL, Redis, oracle daemon, status page, and React frontend fit together—including data flow, port assignments, and Redis channels—see [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## Local Development Setup

Run the one-command setup script to verify your toolchain (`node >= 20`, `rustc`, the `wasm32-unknown-unknown` target, and `docker`), create `.env` from `.env.example` if needed, and install dependencies:

```bash
./scripts/dev-setup.sh
```

The script reports any missing tools with install links so you can fix them before continuing.

### Local Git Hooks (optional)

Enable the repository's lightweight hooks to catch common issues before you push:

```bash
git config core.hooksPath .githooks
```

The `.githooks/pre-commit` hook checks for unresolved Git conflict markers (`<<<<<<<`, `=======`, `>>>>>>>`), runs `scripts/lint-migrations.js` when `indexer/migrations/` changes, and runs `cargo fmt --check` when `contracts/` changes. To disable the hooks, run `git config --unset core.hooksPath`.

## Reporting Issues
=======

Before opening a new issue, please search existing issues to avoid duplicates. When opening an issue, use the appropriate issue template if one is available (see `.github/ISSUE_TEMPLATE/`). Include a clear description, steps to reproduce, expected vs. actual behavior, and your environment where relevant.

## Branch Naming

Create a branch off `main` using a short, descriptive name prefixed by the type of change:

- `feat/<short-description>` — new feature
- `fix/<short-description>` — bug fix
- `docs/<short-description>` — documentation only
- `chore/<short-description>` — maintenance, tooling, dependencies
- `refactor/<short-description>` — code change that neither fixes a bug nor adds a feature

Example: `fix/contracts-page-pagination`.

## Commit Style

We follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<optional scope>): <short summary>

<optional body>
```
<type>(<scope>): <subject>

<body>

<footer>
```

### Type

- `feat`: A new feature
- `fix`: A bug fix
- `test`: Adding or updating tests
- `docs`: Documentation changes
- `refactor`: Code refactoring without feature or bug fix
- `perf`: Performance improvement
- `chore`: Dependency updates, build config, etc.

### Scope (optional)

The area affected by the change:
- `contract` — on-chain contract code
- `indexer` — Node.js indexer and API
- `frontend` — React frontend
- `db` — database schema or migrations

### Subject

- Use the imperative mood ("add feature" not "added feature")
- Do not capitalize the first letter
- Do not end with a period
- Maximum 50 characters

### Body (optional)

- Explain *what* and *why*, not *how*
- Wrap at 72 characters
- Reference related issues: `Closes #123`, `Relates to #456`

### Footer (optional)

- Breaking changes: `BREAKING CHANGE: description`
- Issue references: `Closes #123`

### Examples

```
feat(indexer): add SEP-41 token symbol decoding

Decode SEP-41 mint/burn/transfer events with correct symbol and decimals.
Fetch token metadata from on-chain contract storage.

Closes #89
```

```
fix(contract): prevent reentrancy in submit_event

Add state lock during event processing to prevent concurrent submissions
from corrupting the event sequence.

Relates to #92
```

## Pull Request Guidelines

### Changelog Workflow

Keep unreleased conventional commits visible while developing:

```bash
make changelog-preview
make changelog
```

Use `make changelog-preview` to inspect the generated entries without changing
the working tree. Run `make changelog` when the updated `CHANGELOG.md` should
be included in a commit. The release workflow also regenerates the changelog
from the complete commit history.

### Before You Start

1. **Open an issue first** for large or breaking changes to discuss the approach
2. **Check existing PRs** to avoid duplicate work
3. **Create a feature branch** from `main`

### PR Checklist

Before submitting a PR, ensure:

- [ ] Branch follows the naming convention (`feat/`, `fix/`, etc.)
- [ ] Commits follow Conventional Commits format
- [ ] Changes are focused on a single concern (one feature or fix per PR)
- [ ] **All tests pass:** `make test` (contract), `npm test` (indexer/frontend)
- [ ] **Types check:** `npm run type-check` in `indexer/` and `frontend/`
- [ ] **Linting passes:** `npm run lint` in `indexer/` and `frontend/`
- [ ] **Code is formatted:** `cargo fmt` (contract), `npm run format` (indexer/frontend)
- [ ] **New code includes tests** (aim for > 80% coverage for critical logic)
- [ ] **Documentation is updated** (README.md, API docs, inline comments for complex logic)
- [ ] **No secrets in code** (no API keys, private keys, or credentials)
- [ ] **Commit messages are clear and descriptive**

### PR Description Template

```markdown
## Description
Brief summary of the change and why it is needed.

## Type of Change
- [ ] Bug fix (non-breaking)
- [ ] New feature (non-breaking)
- [ ] Breaking change

## Motivation
Why is this change necessary? What problem does it solve?

## Testing
How was this tested? Include steps to reproduce or test cases.

## Screenshots (if applicable)
Include screenshots for UI changes.

## Checklist
- [ ] Tests pass locally
- [ ] No linting errors
- [ ] Documentation updated
- [ ] No secrets or credentials added
```

## Code Style

### Rust (Contract)

- Follow [Rust conventions](https://rust-lang.github.io/api-guidelines/)
- Use `cargo fmt` for automatic formatting
- Use `cargo clippy` for linting
- Aim for > 80% test coverage for critical logic

### JavaScript/TypeScript (Indexer & Frontend)

- Use **Prettier** for formatting (configured in `.prettierrc`)
- Use **ESLint** for linting (configured in `.eslintrc`)
- Use **TypeScript** for type safety
- Prefer `const` over `let` or `var`
- Use async/await over `.then()` chains
- Add JSDoc comments for public functions and exports

Run code style checks:
```bash
# Indexer
cd indexer
npm run lint
npm run format

# Frontend
cd frontend
npm run lint
npm run format
```

## Testing

### Contract Tests

Write tests for all contract functions using the Soroban test framework:

```bash
make test
```

### Updating Snapshots

Some tests use snapshot testing to verify output consistency. To update snapshots locally:

```bash
UPDATE_SNAPSHOTS=1 cargo test
```

This will regenerate snapshot files for any tests that have changed expected output.

### Indexer & Frontend Tests

Write unit and integration tests:

```bash
# Indexer
cd indexer
npm test

# Frontend
cd frontend
npm test
```

The indexer migration integration test requires `DATABASE_URL` and creates a
disposable schema in that PostgreSQL database. CI provides an isolated
PostgreSQL service for the test suite.

Aim for > 80% coverage of critical paths (decoder logic, API endpoints, UI components).

## Documentation

- Update **README.md** if you add or change user-facing features
- Add **inline comments** for complex logic, especially in the decoder
- Include **JSDoc** for public functions
- Document **breaking changes** in the PR description

## Filing a Good Bug Report

### Use the Bug Report Template

1. Go to [Issues](https://github.com/PERO-J/PERO-J/issues)
2. Click "New Issue" → "Bug Report"
3. Fill out all sections:

### Bug Report Template

```markdown
## Description
A clear description of what the bug is.

## Steps to Reproduce
1. Set up environment with [specific configuration]
2. Run [command or action]
3. Observe [actual behavior]

## Expected Behavior
What should have happened instead.

## Environment
- OS: [e.g., macOS, Linux]
- Node.js version: [output of `node --version`]
- Rust version: [output of `rustc --version`]
- PostgreSQL version: [output of `psql --version`]
- Stellar CLI version: [output of `stellar version`]

## Logs
Include relevant error messages or logs (wrap in code blocks):
```bash
[paste error or log output]
```
```

## Additional Context
Add any other context, screenshots, or relevant links.
```

### Tips for Good Bug Reports

- **Be specific:** "Decoder fails on SEP-41 mint events" is better than "Something broke"
- **Provide reproducibility steps:** We must be able to reproduce the bug to fix it
- **Include environment details:** Version mismatches are a common cause
- **Attach logs:** Always include the full error message and stack trace
- **One bug per issue:** Don't combine multiple bugs in one report

## Review Process

1. A maintainer will review your PR within 5 business days
2. Changes may be requested; push new commits to your branch
3. Once approved, a maintainer will merge and delete your feature branch
4. Your contribution will be credited in the release notes

Common types: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`. Keep the summary in the imperative mood and under ~72 characters. Reference the related issue in the body when applicable (e.g. `Closes #841`).

## Pull Request Requirements

Before opening a pull request:

1. Run the required test suites and make sure they pass:
   - `cargo test` for the Rust backend/indexer.
   - `npm test` for the frontend.
2. Keep changes focused on a single issue; avoid unrelated refactors.
3. Update documentation and tests when behavior changes.
4. Fill out the pull request template (`.github/pull_request_template.md`), describing what changed and how it was tested.

A pull request should:

- Target the `main` branch.
- Have a descriptive title and a linked issue.
- Pass CI checks.
- Be reviewed and approved before merging.

## Questions

If anything here is unclear, open an issue and we'll be happy to help.
# Environment setup

Copy `.env.example` to `.env`, fill in local values, then run
`node scripts/check-env.mjs --mode=local` before starting the services.
