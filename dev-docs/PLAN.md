# Implementation Plan - Phase 1: Demo MVP

> Goal: Fastest path to a realistic, functional demo of the transaction/categorization view with manual editing.

---

## Strategy

1. **Database first** - Build SQLite schema and import logic
2. **Bootstrap with real data** - Use example CSV to seed database on startup
3. **Full app shell, partial function** - User sees complete UI structure, but only transaction view is functional

---

## Scope

**In Scope:**
- Database layer with full schema
- CSV import/bootstrap with example data
- Full app shell (header, navigation tabs, layout)
- Transaction list with filtering (year/month)
- Manual inline category editing

**Out of Scope (Phase 1):**
- AI-assisted categorization (CopilotKit sidebar hidden or disabled)
- CSV upload UI (data comes from bootstrap only)
- Account selector (single hardcoded account)
- Summary cards

---

## Phase 1 Tasks

### Task 1: Database Setup & CSV Import

Build the SQLite database layer and CSV parsing/import logic in Next.js/TypeScript.

#### 1.1 SQLite Database Schema ✅
- [x] Add `better-sqlite3` package for SQLite access
- [x] Create database initialization module (`src/lib/db.ts`)
- [x] Implement schema from SPECIFICATION.md (accounts, categories, subcategories, transactions)
- [x] Database file location: `data/expenses.db`
- [x] Auto-initialize schema on first access

**Tests:** ✅
- Unit: Schema creates all tables with correct columns and constraints
- Unit: Database file is created in correct location

#### 1.2 CSV Parser ✅
- [x] Create CSV parser module (`src/lib/csv-parser.ts`)
- [x] Parse semicolon-separated CSV with Danish locale
- [x] Handle encoding (file uses Windows-1252 or similar for æøå)
- [x] Parse Danish date format (DD.MM.YYYY → Date)
- [x] Parse Danish number format ("-1.234,56" → -1234.56)
- [x] Extract all columns: Dato, Kategori, Underkategori, Tekst, Beløb, Saldo, Status, Afstemt

**Tests:** ✅
- Unit: Parses example CSV file correctly (spot check 5 transactions)
- Unit: Handles Danish characters (æ, ø, å) in categories
- Unit: Converts Danish amounts to numbers correctly
- Unit: Parses dates to Date objects

#### 1.3 Import Logic ✅
- [x] Create import module (`src/lib/import.ts`)
- [x] Create/lookup account by name (hardcoded "Demo Account" for bootstrap)
- [x] Create categories and subcategories from CSV data (upsert logic)
- [x] Insert transactions with foreign key references
- [x] Skip duplicate transactions (same date + description + amount)

**Tests:** ✅
- Unit: Categories are created and deduplicated
- Unit: Subcategories linked to correct parent category
- Unit: Duplicate transactions are skipped on re-import
- E2E: Import full example CSV, verify transaction count matches (267 rows)

#### 1.4 Bootstrap Script ✅
- [x] Create bootstrap script (`scripts/bootstrap.ts`)
- [x] Script runs import on example CSV from dev-docs/
- [x] Script is idempotent (can run multiple times safely)
- [x] Add `npm run bootstrap` command to package.json

**Tests:** ✅
- E2E: Run bootstrap, verify database contains expected data
- E2E: Run bootstrap twice, verify no duplicates created

---

### Task 2: Next.js API Routes ✅

Expose database operations to the frontend via Next.js API routes.

#### 2.1 Read Endpoints ✅
- [x] `GET /api/categories` - List categories with subcategories (`src/app/api/categories/route.ts`)
- [x] `GET /api/transactions?year=&month=` - Filtered transaction list (`src/app/api/transactions/route.ts`)
- [x] `GET /api/years` - List years with transaction data (`src/app/api/years/route.ts`)

**Tests:** ✅
- Unit: Each endpoint returns correct data structure
- Unit: Transaction filters work correctly (year, month)
- E2E: Fetch transactions, verify response matches database

#### 2.2 Write Endpoints ✅
- [x] `PATCH /api/transactions/[id]` - Update category/subcategory (`src/app/api/transactions/[id]/route.ts`)

**Tests:** ✅
- Unit: Category update persists to database
- Unit: Returns updated transaction data
- E2E: Update category via API, verify change persisted

---

### Task 3: App Shell & Transaction Viewer UI ✅

Build the full app layout with functional transaction view.

#### 3.1 App Shell Layout ✅
- [x] Remove existing demo components (proverbs, weather, moon)
- [x] Create header with app title ("Expense Tracker")
- [x] Create tab navigation: "Transactions" | "Summary" | "Upload" | "Accounts"
- [x] Only "Transactions" tab is active/functional
- [x] Other tabs show "Coming soon" placeholder
- [x] Hide or remove CopilotKit sidebar for now

**Tests:** ✅
- E2E: App loads without errors
- E2E: Header and tabs are visible
- E2E: Clicking disabled tabs shows placeholder message

#### 3.2 Period Selector ✅
- [x] Year tabs (derived from transaction data via API)
- [x] Month pills with "All" option
- [x] Selection updates URL query params and refetches data

**Tests:** ✅
- E2E: Years are populated from data
- E2E: Can switch between years
- E2E: Can select month, transaction list updates

#### 3.3 Transaction List ✅
- [x] Fetch transactions from API on load and filter change
- [x] Display table: Date, Description, Category, Subcategory, Amount
- [x] Format amounts as Danish locale (1.234,56 kr)
- [x] Show total sum at bottom of list
- [x] Highlight uncategorized transactions (amber background)
- [x] Responsive: table on desktop, cards on mobile

**Tests:** ✅
- E2E: Transactions display on page load
- E2E: Changing period updates transaction list
- E2E: Total sum is visible and correct for current filter
- E2E: Uncategorized rows have distinct styling

#### 3.4 Inline Category Editing ✅
- [x] Click category cell → dropdown with category options
- [x] Select category → updates subcategory dropdown options
- [x] Select subcategory → saves to API
- [x] Visual feedback on save (brief highlight)
- [x] Dropdown is searchable/filterable

**Tests:** ✅
- E2E: Click category cell opens dropdown
- E2E: Select category, subcategory options update
- E2E: Select subcategory, change is saved
- E2E: Reload page, category change persisted

---

## Definition of Done (Phase 1) ✅

- [x] App starts with full shell visible (header, tabs)
- [x] Transaction list displays bootstrapped example data
- [x] User can filter by year and month
- [x] User can manually change category/subcategory inline
- [x] Changes persist to SQLite database
- [x] Non-functional tabs show placeholder
- [x] All tests passing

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

[optional body]

[optional footer]
```

**Types:** `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`

**Scopes:** `db`, `csv`, `import`, `api`, `ui`, `test`

---

## Test Commands

```bash
# Unit tests (TypeScript/Next.js)
npm test

# E2E tests (Playwright)
npm run test:e2e

# Bootstrap database
npm run bootstrap
```

---

## File Structure (Expected After Phase 1)

```
data/
├── expenses.db               # SQLite database (gitignored)
dev-docs/
├── example-import-file-2025-2026.csv
├── SPECIFICATION.md
├── UX_SPECIFICATION.md
├── PLAN.md
├── agent.md
scripts/
├── bootstrap.ts              # Database seeding script
src/
├── app/
│   ├── layout.tsx            # App shell with header/tabs
│   ├── page.tsx              # Redirects to /transactions
│   ├── api/
│   │   ├── categories/
│   │   │   └── route.ts      # GET categories
│   │   ├── transactions/
│   │   │   ├── route.ts      # GET transactions
│   │   │   └── [id]/
│   │   │       └── route.ts  # PATCH transaction
│   │   └── years/
│   │       └── route.ts      # GET years
│   ├── transactions/
│   │   └── page.tsx          # Transaction viewer
│   ├── summary/
│   │   └── page.tsx          # Placeholder
│   ├── upload/
│   │   └── page.tsx          # Placeholder
│   └── accounts/
│       └── page.tsx          # Placeholder
├── components/
│   ├── Header.tsx
│   ├── TabNav.tsx
│   ├── TransactionList.tsx
│   ├── PeriodSelector.tsx
│   ├── CategoryDropdown.tsx
│   └── Placeholder.tsx
├── lib/
│   ├── types.ts              # Shared TypeScript types
│   ├── db.ts                 # SQLite database access
│   ├── csv-parser.ts         # CSV parsing logic
│   ├── import.ts             # Import logic
│   └── api.ts                # API client functions (frontend)
tests/
├── unit/
│   ├── csv-parser.test.ts
│   ├── db.test.ts
│   └── import.test.ts
├── e2e/
│   ├── app-shell.spec.ts
│   ├── transaction-view.spec.ts
│   └── category-edit.spec.ts
```

---

## Next Phases (Not Yet Planned)

- Phase 2: Summary cards with category breakdown
- Phase 3: Account selector and multi-account support  
- Phase 4: CSV upload UI
- Phase 5: AI-assisted categorization (CopilotKit integration)
