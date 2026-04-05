# Workspace

## Overview

pnpm workspace monorepo using TypeScript. Each package manages its own dependencies.

## Artifacts

### Epic 3D Chess (`artifacts/3d-chess`)
- Full 3D chess game built with React Three Fiber, @react-three/drei, and postprocessing
- Complete chess logic: all piece movements, castling, en passant, check/checkmate/stalemate detection
- AI opponent with minimax + alpha-beta pruning (Easy/Medium/Hard difficulty)
- Game modes: Player vs Player, Player vs AI (play as White or Black)
- Pawn promotion dialog with piece selection
- Stunning visual effects: bloom, chromatic aberration, vignette, film grain noise, ambient particles, glowing pieces
- Immersive dark fantasy environment: mystic pillars with energy beams, star field, glowing ground runes, nebula clouds
- Sound system: Web Audio API procedural sounds for all game events (move, capture, check, castle, promote, game over, select, undo)
- Animated piece movement: smooth arc interpolation when pieces move across the board
- Capture particle effects: burst particles on piece captures
- Undo/redo: full state history with undo support (undoes 2 moves in AI mode to revert both player + AI)
- Enhanced board: ornate frame with corner posts, edge trim, pulsing inlay
- Interactive UI: player panels with captured pieces/score, move history (auto-scroll, algebraic notation), settings panel, board coordinates, sound toggle
- State managed with Zustand
- Preview path: `/`

**CRITICAL**: `@replit/vite-plugin-cartographer` and `@replit/vite-plugin-dev-banner` MUST NOT be used — they inject `data-component-name` HTML attributes onto R3F fiber nodes, which are Three.js objects (not DOM elements), causing `Cannot convert undefined or null to object` crash.

**Chess piece architecture**: All piece geometry uses child `<group position={...}>` with inline geometry — never `geometry.translate()` (geometry mutation causes re-render bugs in React).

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
