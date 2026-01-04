# Agent Context

> Quick reference for AI development agents working on this project.

## Project Overview

Private expense categorization app demo. Users upload bank statement CSVs and categorize transactions with AI assistance.

**Current Phase:** Phase 1 - MVP demo with manual categorization only.

---

## Documentation

| File | Contains |
|------|----------|
| [SPECIFICATION.md](./SPECIFICATION.md) | Technical requirements, database schema, feature list |
| [UX_SPECIFICATION.md](./UX_SPECIFICATION.md) | UI layout, components, interactions, visual design |
| [PLAN.md](./PLAN.md) | Implementation tasks with subtasks and test requirements |
| [example-import-file-2025-2026.csv](./example-import-file-2025-2026.csv) | Sample bank statement data (Danish format, 267 transactions) |

---

## Tech Stack

- **Frontend:** Next.js 16, React 19, Tailwind CSS 4
- **Backend API:** Next.js API routes (handles database access)
- **Database:** SQLite via `better-sqlite3`
- **Testing:** Playwright (E2E), Vitest (TypeScript unit tests)
- **AI Agent:** Python 3.12+, PydanticAI, CopilotKit + ag-ui (Phase 5, separate service)

---

## Key Commands

```bash
# Install dependencies
npm install

# Bootstrap database with example data
npm run bootstrap

# Run dev server
npm run dev

# Run tests
npm test           # TypeScript unit tests
npm run test:e2e   # Playwright E2E tests
```

---

## Current Task Context

Refer to [PLAN.md](./PLAN.md) for detailed task breakdown.

**Phase 1 Progress:**
- ✅ Task 1.1: SQLite Database Schema (complete)
- ✅ Task 1.2: CSV Parser (complete)
- ✅ Task 1.3: Import Logic (complete)
- ✅ Task 1.4: Bootstrap Script (complete)
- ✅ Task 2: Next.js API Routes (complete)
- ✅ Task 3: App Shell & Transaction Viewer UI (complete)

**Phase 1 Complete!** 🎉

---

## Data Format

CSV uses Danish locale:
- Separator: semicolon (`;`)
- Date: `DD.MM.YYYY`
- Amounts: `"-1.234,56"` (thousands separator: `.`, decimal: `,`)
- Encoding: Windows-1252 (contains æøå)

See example in [example-import-file-2025-2026.csv](./example-import-file-2025-2026.csv).

---

## Database Location

SQLite database: `data/expenses.db` (gitignored)

Schema defined in [SPECIFICATION.md](./SPECIFICATION.md#database-schema-sqlite).

---

## Testing Requirements

Every task must have passing tests before completion:
- **Unit tests:** Logic validation (parsing, calculations, API responses)
- **E2E tests:** User flows (filtering, editing, persistence)

Test requirements per task are specified in [PLAN.md](./PLAN.md).

---

## Workflow

Each subtask should follow this process:
1. Implement the feature/fix
2. Write and run tests
3. Fix any linter errors
4. **Commit work using conventional commits with scope**

### Commit Format

```
<type>(<scope>): <description>
```

**Types:** `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`

**Scopes:** `db`, `csv`, `import`, `api`, `ui`, `test`

---

## Conventions

- Use absolute paths in terminal commands
- TypeScript/React code in `src/`
- API routes in `src/app/api/` (Next.js route handlers)
- React components in `src/components/`
- Shared logic in `src/lib/` (db, csv-parser, import, types)
- Database file at `data/expenses.db`
- Python agent code in `agent/src/` (Phase 5 only)

---

## Notes

- Single user, no authentication
- DKK currency only
- CopilotKit sidebar is hidden in Phase 1
- Non-functional tabs show placeholder content

