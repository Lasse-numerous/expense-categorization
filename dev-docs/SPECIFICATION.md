# Private Expense Categorization App - Demo Specification

## Overview

A private expense categorization application that helps users get an overview of their expenses based on uploaded bank account statement CSV files. The app provides AI-assisted categorization and manual category assignment.

## Tech Stack

- **Frontend**: Next.js (existing codebase), CopilotKit UI components
- **Backend API**: Next.js API routes (database access)
- **AI Agent**: PydanticAI with ag-ui framework (separate service, Phase 5)
- **Database**: SQLite (file-based SQL database)
- **Testing**: TypeScript/Next.js tests + Playwright (e2e)

### Architecture

```
┌─────────────┐      ┌─────────────────┐      ┌──────────┐
│   Frontend  │ ───▶ │  Next.js API    │ ───▶ │  SQLite  │
│   (React)   │      │  Routes         │      │  (file)  │
└─────────────┘      └─────────────────┘      └──────────┘
                            ▲
                            │ (Phase 5)
                     ┌──────┴──────┐
                     │ Python Agent │
                     │ (PydanticAI) │
                     └─────────────┘
```

- Next.js API routes handle all database operations
- Python agent is a separate service for AI features (added in Phase 5)
- Agent calls Next.js APIs (same as frontend) for data access

---

## Core Features

### 1. CSV Upload

- File upload component for bank statement CSV files
- Expected CSV format (semicolon-separated, Danish locale):
  - `Dato` - Date (DD.MM.YYYY)
  - `Kategori` - Category (from bank, used as default)
  - `Underkategori` - Subcategory (from bank)
  - `Tekst` - Description/merchant
  - `Beløb` - Amount (Danish format: "-1.234,56")
  - `Saldo` - Balance
  - `Status` - Transaction status
  - `Afstemt` - Reconciled flag
- Parse and import transactions into SQLite database
- Handle duplicate detection (same date + amount + description)
- **Account assignment**: On upload, user must select existing account or create new account for the imported transactions

### 2. Accounts

- User can create and manage multiple accounts (e.g., "Nordea Checking", "Mastercard")
- Each transaction belongs to one account
- When uploading CSV, user selects or creates the target account
- View transactions filtered by account

### 3. Transaction Viewer

- List view of all transactions
- Filter/view by:
  - Account
  - Year
  - Month
- Display transaction details: date, description, amount, category, subcategory
- Show sum totals for filtered view
- Currency: DKK only

### 4. Categorization System

Two methods for categorizing transactions:

#### 4.1 AI Agent Assisted
- User can ask the AI agent to categorize uncategorized transactions
- Agent analyzes transaction descriptions and suggests categories/subcategories
- User confirms or adjusts suggestions via chat

#### 4.2 Manual Assignment
- User manually assigns/changes category and subcategory for individual transactions
- Changes persist in SQLite database

### 5. Category Summary

- View expense sums grouped by category and subcategory
- Toggle between year/month views

---

## Database Schema (SQLite)

```sql
-- Accounts table
CREATE TABLE accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Categories table
CREATE TABLE categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Subcategories table
CREATE TABLE subcategories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category_id INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id),
  UNIQUE(name, category_id)
);

-- Transactions table
CREATE TABLE transactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  account_id INTEGER NOT NULL,
  date DATE NOT NULL,
  description TEXT NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  balance DECIMAL(10,2),
  status TEXT,
  reconciled BOOLEAN,
  category_id INTEGER,
  subcategory_id INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (account_id) REFERENCES accounts(id),
  FOREIGN KEY (category_id) REFERENCES categories(id),
  FOREIGN KEY (subcategory_id) REFERENCES subcategories(id)
);
```

---

## UI Components

1. **UploadCard** - CSV file upload with account selection/creation
2. **AccountSelector** - Dropdown to filter by account
3. **TransactionList** - Paginated transaction table with category/subcategory columns
4. **CategorySummary** - Expense totals by category/subcategory
5. **PeriodSelector** - Year/month toggle

---

## Agent Tools

The PydanticAI agent should expose tools for:

- `categorize_transactions` - AI suggests categories for uncategorized transactions
- `get_transactions` - Retrieve transactions (with optional filters: account, date)
- `set_transaction_category` - Update category/subcategory for a transaction
- `get_categories` - Get list of categories with their subcategories
- `get_accounts` - Get list of accounts
- `get_summary` - Get expense sums by category for a period

---

## Testing Requirements

### Unit/Integration Tests (TypeScript/Next.js)
- CSV parsing logic (semicolon separator, Danish number format)
- Transaction filtering by account and date
- Category/subcategory assignment
- Sum calculations

### E2E Tests (Playwright)
- Upload CSV file with account selection
- Create new account during upload
- View transactions by account/month/year
- Manual category assignment
- AI-assisted categorization via chat

---

## Out of Scope (for demo)

- Rule-based pattern matching (postponed)
- Multi-currency support
- User authentication
- Data export
- Income vs expense separation in summary

---

## Development Workflow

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
