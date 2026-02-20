# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

This is an Obsidian plugin that creates markdown-backed Kanban boards. The plugin allows users to create and manage task boards stored as markdown files within their Obsidian vault.

Each list in the kanban is represented as an <h2> heading (denoted by markdown `##`). The h2 heading is followed by a <ul> list, with the items below that heading.

## Build & Development Commands

### Development

```bash
# Development mode with watch (default)
npm run dev

# Type checking
npm run typecheck

# Linting
npm run lint
npm run lint:fix

# Format code
npm run prettier
npm run clean  # Runs prettier + lint:fix
```

### Build

```bash
# Development build (creates main.js and styles.css)
npm run build

# Production build (minified, no sourcemaps)
node esbuild.config.mjs production
```

## Architecture

### Core Components

**Plugin Entry Point (`main.ts`)**

- `KanbanPlugin` - Main plugin class extending Obsidian's `Plugin`
- Manages multiple `StateManager` instances (one per kanban file)
- Handles view registration and window management
- Maintains `windowRegistry` for multi-window support

**View Layer (`KanbanView.tsx`)**

- `KanbanView` extends `TextFileView` - Obsidian's custom view for kanban files
- Renders kanban boards and handles file I/O
- Manages markdown preview cache and rendering queue
- Emits events for hotkeys and interactions

**State Management (`StateManager.ts`)**

- Central state manager for each kanban board
- Coordinates between file content and UI state
- Manages parser and board updates
- Notifies registered views of state changes
- One StateManager per TFile, can have multiple views

**Drag & Drop (`DragDropApp.tsx`, `src/dnd/`)**

- Custom drag-and-drop system using Preact
- `DndContext` provides drag state to child components
- `DragOverlay` shows preview during drag
- Handles item and lane reordering
- Supports cross-board dragging

### Data Flow

```
Markdown File → Parser → AST → Board State → React Components → UI
     ↑                                                              ↓
     └──────────────── User edits / DnD events ────────────────────┘
```

1. **Parsing**: `parseMarkdown.ts` converts markdown → AST
2. **Hydration**: `hydrateBoard.ts` enriches board with metadata (dates, tags, linked files)
3. **Rendering**: React/Preact components render the UI
4. **Serialization**: `boardToMd()` converts board state back to markdown
5. **Patching**: Uses `immutable-json-patch` to efficiently detect changes

### Parser System (`src/parsers/`)

**Format Handlers**

- `List.ts` - Primary format handler implementing `BaseFormat` interface
- `formats/list.ts` - Core list parsing logic (AST ↔ Board conversion)

**Markdown Extensions** (`extensions/`)

- `taskList.ts` - Parses task list items with checkboxes
- `tag.ts` - Extracts hashtags from card content
- `internalMarkdownLink.ts` - Handles `[[wiki-links]]`
- `blockid.ts` - Supports block references with `^blockid`
- `genericWrapped.ts` - Parses wrapped syntax (dates, times, etc.)

**Metadata Handling** (`helpers/`)

- `inlineMetadata.ts` - Extracts inline metadata (key:: value)
- `hydrateBoard.ts` - Enriches items with file metadata, Dataview integration
- `ast.ts` - AST manipulation utilities
- `parser.ts` - File accessor helpers

### Component Structure (`src/components/`)

**Board Components**

- `Kanban.tsx` - Main board container with lanes
- `Lane/` - Column components (header, items, settings)
- `Item/` - Card components with drag support
- `Table/` - Alternative table view

**Utilities**

- `context.ts` - React context for passing KanbanView down the tree
- `helpers.ts` - Utility functions for component logic
- `MarkdownRenderer/` - Wraps Obsidian's markdown renderer

### Settings System

**Global vs Local Settings**

- Global settings: Plugin-level defaults in `Settings.ts`
- Local settings: Per-board, stored in markdown file as JSON in `%% kanban:settings %%` comment block
- Settings are compiled (global + local overrides) in `StateManager.compiledSettings`

**Key Settings**

- Date/time formats and triggers
- Tag colors and sorting
- Lane width, card display options
- Metadata field mappings

## Important Patterns

### Immutable Updates

Uses `immutability-helper` for all state updates:

```typescript
update(board, {
  children: {
    [laneIndex]: {
      children: { $push: [newItem] },
    },
  },
});
```

### React Aliasing

Uses Preact for smaller bundle size, aliased as React:

- `package.json`: `"react": "npm:@preact/compat"`
- `tsconfig.json`: Path mappings for React types
- JSX config: `"jsxImportSource": "preact"`

### Multi-Window Support

Plugin manages multiple windows (main + popouts):

- `windowRegistry` maps Window → views
- Drag-and-drop works across windows
- Each window has its own React app root

### Frontmatter Detection

Files must have `kanban-plugin: board` in frontmatter to be recognized:

```yaml
---
kanban-plugin: board
---
```

### Dataview Integration

Optionally integrates with Dataview plugin to show file metadata on cards. Checks for Dataview availability and uses its API to fetch page metadata.

## Common Development Tasks

### Adding New Metadata Fields

1. Define field in `ItemMetadata` interface (`components/types.ts`)
2. Parse field in appropriate extension (`parsers/extensions/`)
3. Hydrate field in `hydrateBoard.ts`
4. Render field in Item component
5. Handle serialization in `boardToMd()`

### Modifying Parser Behavior

1. Update AST parsing in `parseMarkdown.ts` or extension files
2. Update `astToUnhydratedBoard()` in `formats/list.ts`
3. Update `boardToMd()` to serialize changes
4. Use `generatedKeys` in `List.ts` to exclude fields from diff

### Adding Settings

1. Add to `KanbanSettings` interface in `Settings.ts`
2. Create UI in `KanbanSettingsTab`
3. Access via `stateManager.getSetting(key)`
4. Handle serialization in `settingsToCodeblock()`

## Testing During Development

There are no automated tests. Manual testing workflow:

1. Run `npm run dev` to start watch mode
2. In Obsidian: Open Developer Tools (Ctrl+Shift+I)
3. Create/open a kanban board markdown file
4. Make changes, check console for errors
5. Plugin auto-reloads on file changes (in dev mode)

## Key Dependencies

- **Obsidian API** - Core plugin functionality
- **Preact** - UI framework (aliased as React)
- **mdast-util-\*** - Markdown AST parsing/serialization
- **immutability-helper** - Immutable state updates
- **fast-json-patch** - Efficient board diffing
- **mark.js** - Search highlighting
- **moment** - Date handling
- **Dataview** (optional) - File metadata integration

## Build System

Uses esbuild with custom configuration (`esbuild.config.mjs`):

- Bundles TypeScript + LESS styles
- Custom buffer polyfill (`buffer-es6.mjs`)
- Replaces global `setTimeout`, `requestAnimationFrame` with `activeWindow.*` for multi-window support
- Development: inline sourcemaps, watch mode
- Production: minified, no sourcemaps
- Output: `main.js` + `styles.css`
