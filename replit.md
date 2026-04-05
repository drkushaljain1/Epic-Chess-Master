# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Artifacts

### Epic 3D Chess (`artifacts/3d-chess`)
- Full 3D chess game built with React Three Fiber, @react-three/drei, and postprocessing
- Complete chess logic: all piece movements, castling, en passant, check/checkmate/stalemate detection
- Stunning visual effects: bloom, chromatic aberration, vignette, ambient particles, glowing pieces
- Immersive dark fantasy environment: mystic pillars, star field, glowing ground runes
- Interactive UI: player panels, move history, coordinate labels, game status
- State managed with Zustand
- Preview path: `/`

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM
- **Validation**: Zod (`zod/v4`), `drizzle-zod`
- **API codegen**: Orval (from OpenAPI spec)
- **Build**: esbuild (CJS bundle)

## Key Commands

- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- `pnpm --filter @workspace/api-server run dev` — run API server locally

See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details.
