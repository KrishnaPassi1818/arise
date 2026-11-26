# Contributing to ARISE

## Branch & Commit Conventions

- Branch naming: `phase-N/agent-task` (e.g., `phase-3/domain-xp-curve`).
- Commit messages: Conventional Commits (`feat:`, `fix:`, `docs:`, `test:`, `chore:`).
- Package manager: **Bun** (`bun.lock`). Do not mix `npm`, `yarn`, or `pnpm` lockfiles.

## Definition of Done

- Acceptance criteria satisfied.
- Loading, empty, error, and offline states handled.
- Zod validation at boundaries.
- Unit / integration tests added or updated.
- Typecheck and tests pass (`bun run typecheck && bun test`).
- Documentation updated when contracts or balance rules change.
