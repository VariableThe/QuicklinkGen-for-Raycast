# Quicklinks AI

Quicklinks AI is a Raycast extension that scans Chromium browser history, ranks frequently used websites, and exports them as Raycast Quicklinks, generic JSON, or CSV.

## Features

- Detects Google Chrome, Brave, Arc, Microsoft Edge, Opera, Vivaldi, and Chromium.
- Detects browser profiles automatically.
- Copies locked History SQLite databases to a temporary location before reading.
- Normalizes URLs by removing tracking parameters and merging duplicates.
- Filters browser internals, local files, localhost, extension URLs, and blank pages.
- Scores entries using configurable weights for frequency, recency, typed visits, and repeat usage.
- Provides a searchable checklist with Top 25, 50, 100, custom limits, preview, and export actions.

## Install

```bash
npm install
npm run dev
```

Raycast will open the extension in development mode. Run **Generate Quicklinks** from Raycast.

## Usage

1. Open Raycast and run **Generate Quicklinks**.
2. Choose a browser/profile scope from the dropdown.
3. Choose Top 25, 50, 100, All, or Custom.
4. Toggle entries on or off.
5. Open **Preview Quicklinks** to inspect the generated payload.
6. Use export actions to copy or save:
   - Raycast Quicklinks JSON
   - Generic JSON
   - CSV

## Importing into Raycast

After saving Raycast Quicklinks JSON:

1. Open Raycast.
2. Run the **Import Quicklinks** command from the root search.
3. Select the saved JSON file. The file is a top-level array of `{ "name", "link" }` objects, the format Raycast's import expects.

If your Raycast version does not have the Import Quicklinks command, copy entries from the preview and create Quicklinks manually.

## Development

```bash
npm run test
npm run typecheck
npm run lint
npm run build
```

## Architecture

```text
src/
  browser/      Browser/profile detection and SQLite access
  history/      Parsing, filtering, normalization, scoring
  quicklinks/   Quicklink generation and export formats
  ui/           Raycast views and command wiring
  utils/        Paths, temp files, and logging
```

Business logic is intentionally isolated from Raycast UI components so normalization and scoring can be tested independently.
