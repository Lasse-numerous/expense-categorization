# UX Specification - Private Expense Categorization App

> Reference: [SPECIFICATION.md](./SPECIFICATION.md)

---

## Design Principles

1. **Progressive Disclosure** - Show essential information first, details on demand
2. **Conversational AI** - The CopilotKit sidebar is always available for natural language interaction
3. **Direct Manipulation** - Users can edit categories inline without modal dialogs
4. **Clear Feedback** - Every action provides immediate visual feedback
5. **Minimal Friction** - Reduce clicks to accomplish common tasks

---

## Layout Structure

```
┌─────────────────────────────────────────────────────────────────────┐
│  Header: App Title + Account Selector                               │
├─────────────────────────────────────────────────────────────────────┤
│                                                          │          │
│  ┌─────────────────────────────────────────────────────┐ │ Copilot  │
│  │  Period Selector (Year/Month tabs)                  │ │ Kit      │
│  └─────────────────────────────────────────────────────┘ │ Sidebar  │
│                                                          │          │
│  ┌─────────────────────────────────────────────────────┐ │          │
│  │  Summary Cards (category totals)                    │ │          │
│  └─────────────────────────────────────────────────────┘ │          │
│                                                          │          │
│  ┌─────────────────────────────────────────────────────┐ │          │
│  │  Transaction List                                   │ │          │
│  │  (scrollable, inline editing)                       │ │          │
│  └─────────────────────────────────────────────────────┘ │          │
│                                                          │          │
│  ┌─────────────────────────────────────────────────────┐ │          │
│  │  Upload Zone (collapsible)                          │ │          │
│  └─────────────────────────────────────────────────────┘ │          │
│                                                          │          │
└─────────────────────────────────────────────────────────────────────┘
```

---

## Component Specifications

### 1. Header Bar

**Purpose**: Global navigation and context

| Element | Behavior |
|---------|----------|
| App Logo/Title | Static, links to home view |
| Account Selector | Dropdown with all accounts + "All Accounts" option |
| Upload Button | Opens upload flow (alternative to upload zone) |

**Account Selector Details**:
- Shows current account name with subtle account icon
- Dropdown lists accounts alphabetically
- "All Accounts" at top shows aggregated view
- "+ New Account" option at bottom of dropdown

---

### 2. Period Selector

**Purpose**: Filter transactions by time period

**Design**: Horizontal tab bar with two levels

```
┌─────────────────────────────────────────────────────────┐
│  2024  │  [2025]  │  2026                               │  ← Year tabs
├─────────────────────────────────────────────────────────┤
│  All │ Jan │ Feb │ Mar │ Apr │ May │ Jun │ ...         │  ← Month pills
└─────────────────────────────────────────────────────────┘
```

**Behavior**:
- Years shown as tabs (only years with data)
- Months shown as horizontal scrollable pills
- "All" shows full year
- Selected month highlighted with accent color
- Totals update immediately on selection

---

### 3. Summary Cards

**Purpose**: At-a-glance expense overview by category

**Design**: Horizontal scrollable card row

```
┌──────────────┐  ┌──────────────┐  ┌──────────────┐
│ Transport    │  │ Dagligvarer  │  │ Bolig        │  →
│ -4.523 kr    │  │ -2.156 kr    │  │ -1.890 kr    │
│ ████████░░░  │  │ █████░░░░░░  │  │ ████░░░░░░░  │
└──────────────┘  └──────────────┘  └──────────────┘
```

**Card Elements**:
- Category name (truncated if long)
- Total amount for selected period
- Mini progress bar (relative to largest category)
- Click to expand → shows subcategory breakdown

**Expanded State** (inline accordion):
```
┌────────────────────────────────────────┐
│ Transport                    -4.523 kr │
├────────────────────────────────────────┤
│   Brændstof                  -1.200 kr │
│   Parkering                    -823 kr │
│   Andet                      -2.500 kr │
└────────────────────────────────────────┘
```

---

### 4. Transaction List

**Purpose**: View and edit individual transactions

**Design**: Clean table with inline editing

```
┌────────┬─────────────────────────────┬──────────────┬─────────────────┬───────────┐
│ Date   │ Description                 │ Category     │ Subcategory     │ Amount    │
├────────┼─────────────────────────────┼──────────────┼─────────────────┼───────────┤
│ 02.01  │ Tesla Inc. Hilleroed        │ Transport ▼  │ Brændstof ▼     │  -40,48   │
│ 03.01  │ MobilePay EASY PARK A/S     │ Transport ▼  │ Parkering ▼     │  -16,00   │
│ 05.01  │ Fra Danske Konto            │ [Assign] ▼   │ —               │ 5.500,00  │
└────────┴─────────────────────────────┴──────────────┴─────────────────┴───────────┘
```

**Interaction Details**:

| Element | Click Behavior |
|---------|----------------|
| Category cell | Opens inline dropdown to change category |
| Subcategory cell | Opens inline dropdown (filtered by selected category) |
| Uncategorized row | Highlighted with subtle warning background |
| "[Assign]" placeholder | Indicates uncategorized, prompts selection |

**Visual States**:
- Positive amounts: Green text
- Negative amounts: Default text (expenses are the norm)
- Uncategorized: Light amber background
- Recently edited: Brief highlight animation

**Pagination**:
- Infinite scroll with "Load more" at bottom
- Or: Page numbers if dataset is large (50 per page)

---

### 5. Upload Zone

**Purpose**: Import bank statement CSV files

**Design**: Collapsible section at bottom, expands on interaction

**Collapsed State**:
```
┌─────────────────────────────────────────────────────────┐
│  ╋  Drop CSV file here or click to upload               │
└─────────────────────────────────────────────────────────┘
```

**Drag Active State**:
```
┌─────────────────────────────────────────────────────────┐
│  ┌ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┐  │
│  │              Drop file to upload                 │  │
│  └ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ┘  │
└─────────────────────────────────────────────────────────┘
```

**Account Selection Step** (after file selected):
```
┌─────────────────────────────────────────────────────────┐
│  📄 kontoudtog-2025.csv (267 transactions)              │
│                                                         │
│  Select account for these transactions:                 │
│  ┌─────────────────────────────────────┐                │
│  │ Nordea Checking                   ▼ │                │
│  └─────────────────────────────────────┘                │
│  ○ Create new account: [____________]                   │
│                                                         │
│  [Cancel]                              [Import]         │
└─────────────────────────────────────────────────────────┘
```

**Import Progress**:
- Show progress bar during import
- Display count: "Imported 150 of 267 transactions..."
- Handle duplicates silently (skip) with summary at end

**Success State**:
```
┌─────────────────────────────────────────────────────────┐
│  ✓ Imported 245 transactions (22 duplicates skipped)    │
│                                         [View Import]   │
└─────────────────────────────────────────────────────────┘
```

---

### 6. CopilotKit Sidebar

**Purpose**: AI-assisted categorization and natural language queries

**Position**: Right side, always visible (collapsible on mobile)

**Initial Greeting**:
```
👋 Hi! I can help you categorize your expenses.

Try asking:
• "Categorize my uncategorized transactions"
• "What did I spend on transport in January?"
• "Set all Tesla transactions to Transport > Brændstof"
```

**AI Categorization Flow**:

1. User: "Categorize my uncategorized transactions"
2. Agent shows Generative UI card:
   ```
   ┌────────────────────────────────────────┐
   │ 🔍 Analyzing 12 transactions...        │
   └────────────────────────────────────────┘
   ```
3. Agent presents suggestions as interactive card:
   ```
   ┌────────────────────────────────────────┐
   │ Category Suggestions                   │
   ├────────────────────────────────────────┤
   │ ☑ Tesla Inc. → Transport > Brændstof  │
   │ ☑ Spotify → Fornøjelser > Film/musik  │
   │ ☑ MENY.DK → Dagligvarer > Supermarked │
   │ ☐ Lommepenge → ? (skip)               │
   ├────────────────────────────────────────┤
   │ [Apply Selected]        [Edit & Apply] │
   └────────────────────────────────────────┘
   ```
4. User can check/uncheck, then apply
5. Transaction list updates in real-time

**Query Examples**:
- "Show me all uncategorized transactions" → filters list
- "How much did I spend in March?" → shows summary
- "What's my biggest expense category?" → answers with data

---

## Interaction Flows

### Flow 1: First-Time Upload

```
┌─────────┐     ┌─────────────┐     ┌────────────────┐     ┌──────────┐
│ Drop    │ ──▶ │ File parsed │ ──▶ │ Create account │ ──▶ │ Import   │
│ CSV     │     │ (preview)   │     │ (first time)   │     │ complete │
└─────────┘     └─────────────┘     └────────────────┘     └──────────┘
```

### Flow 2: Manual Category Edit

```
┌─────────────┐     ┌────────────────┐     ┌──────────────┐
│ Click cell  │ ──▶ │ Dropdown opens │ ──▶ │ Select item  │
│ (category)  │     │ (searchable)   │     │ (auto-saves) │
└─────────────┘     └────────────────┘     └──────────────┘
```
- No confirm button needed
- Dropdown closes on selection
- Cell shows brief save animation

### Flow 3: AI-Assisted Categorization

```
┌─────────────┐     ┌──────────────┐     ┌────────────────┐     ┌──────────┐
│ User asks   │ ──▶ │ Agent shows  │ ──▶ │ User reviews/  │ ──▶ │ Applied  │
│ in chat     │     │ suggestions  │     │ edits list     │     │ to data  │
└─────────────┘     └──────────────┘     └────────────────┘     └──────────┘
```

---

## Responsive Behavior

### Desktop (≥1024px)
- Full layout as shown above
- CopilotKit sidebar always visible (280px width)

### Tablet (768px - 1023px)
- CopilotKit sidebar collapsed by default (toggle button)
- Summary cards scroll horizontally
- Transaction list maintains all columns

### Mobile (<768px)
- CopilotKit as bottom sheet (swipe up to open)
- Summary cards stack vertically (2 per row)
- Transaction list: card layout instead of table
  ```
  ┌─────────────────────────────────┐
  │ 02.01.2025              -40,48  │
  │ Tesla Inc. Hilleroed            │
  │ Transport > Brændstof      [▼]  │
  └─────────────────────────────────┘
  ```

---

## Visual Design Tokens

### Colors (CSS Variables)

```css
:root {
  /* Primary - for interactive elements */
  --color-primary: #2563eb;
  --color-primary-hover: #1d4ed8;
  
  /* Semantic */
  --color-positive: #059669;  /* Income amounts */
  --color-negative: #64748b;  /* Expense amounts (muted, as default) */
  --color-warning: #f59e0b;   /* Uncategorized indicator */
  
  /* Surface */
  --color-surface: #ffffff;
  --color-surface-alt: #f8fafc;
  --color-border: #e2e8f0;
  
  /* Text */
  --color-text: #1e293b;
  --color-text-muted: #64748b;
}
```

### Typography

- **Font**: System font stack (or specify if desired)
- **Headings**: Semibold, tracking tight
- **Body**: Regular, 14px base
- **Amounts**: Tabular numbers (monospace for alignment)

### Spacing Scale

```
4px - xs
8px - sm  
12px - md
16px - lg
24px - xl
32px - 2xl
```

---

## Accessibility

- All interactive elements keyboard accessible
- Category dropdowns navigable with arrow keys
- ARIA labels for icon-only buttons
- Color contrast meets WCAG AA
- Focus states clearly visible
- Screen reader announcements for async updates

---

## Micro-interactions

| Trigger | Animation |
|---------|-----------|
| Category saved | Brief green checkmark flash |
| Row hover | Subtle background highlight |
| Card expand | Smooth height transition (200ms) |
| Import progress | Animated progress bar |
| Period change | Fade transition on data (150ms) |
| Drag file over zone | Border pulse + scale up |

---

## Empty States

### No Transactions
```
┌─────────────────────────────────────────────────────────┐
│                                                         │
│           📊 No transactions yet                        │
│                                                         │
│     Upload a bank statement CSV to get started          │
│                                                         │
│              [Upload CSV]                               │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### No Transactions in Period
```
┌─────────────────────────────────────────────────────────┐
│                                                         │
│     No transactions in March 2025                       │
│                                                         │
│     ← Try selecting a different period                  │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

---

## Error Handling

| Error | User Message | Recovery |
|-------|--------------|----------|
| Invalid CSV format | "This file doesn't match the expected bank statement format" | Show expected format hint |
| Network error | "Couldn't save changes. Retrying..." | Auto-retry with backoff |
| AI unavailable | "AI assistant is temporarily unavailable" | Manual categorization still works |



