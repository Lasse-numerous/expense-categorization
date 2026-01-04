import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';

// Use a test-specific database path
const TEST_DATA_DIR = path.join(process.cwd(), 'data');
const TEST_DB_PATH = path.join(TEST_DATA_DIR, 'test-expenses.db');

// Schema SQL (same as in db.ts)
const SCHEMA = `
-- Accounts table
CREATE TABLE IF NOT EXISTS accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Categories table
CREATE TABLE IF NOT EXISTS categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT UNIQUE NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Subcategories table
CREATE TABLE IF NOT EXISTS subcategories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  category_id INTEGER NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (category_id) REFERENCES categories(id),
  UNIQUE(name, category_id)
);

-- Transactions table
CREATE TABLE IF NOT EXISTS transactions (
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

-- Index for faster transaction queries by date
CREATE INDEX IF NOT EXISTS idx_transactions_date ON transactions(date);

-- Index for faster transaction queries by account
CREATE INDEX IF NOT EXISTS idx_transactions_account ON transactions(account_id);

-- Index for faster transaction queries by category
CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions(category_id);
`;

describe('Database Schema', () => {
  let db: Database.Database;

  beforeEach(() => {
    // Ensure data directory exists
    if (!fs.existsSync(TEST_DATA_DIR)) {
      fs.mkdirSync(TEST_DATA_DIR, { recursive: true });
    }

    // Remove test database if it exists
    if (fs.existsSync(TEST_DB_PATH)) {
      fs.unlinkSync(TEST_DB_PATH);
    }

    // Create fresh database
    db = new Database(TEST_DB_PATH);
    db.pragma('foreign_keys = ON');
    db.exec(SCHEMA);
  });

  afterEach(() => {
    if (db) {
      db.close();
    }
    // Clean up test database
    if (fs.existsSync(TEST_DB_PATH)) {
      fs.unlinkSync(TEST_DB_PATH);
    }
  });

  describe('Table Creation', () => {
    it('creates accounts table', () => {
      const tableInfo = db.prepare("PRAGMA table_info(accounts)").all() as Array<{
        cid: number;
        name: string;
        type: string;
        notnull: number;
        dflt_value: string | null;
        pk: number;
      }>;
      
      expect(tableInfo).toHaveLength(3);
      
      const columns = tableInfo.map(col => col.name);
      expect(columns).toContain('id');
      expect(columns).toContain('name');
      expect(columns).toContain('created_at');
    });

    it('creates categories table', () => {
      const tableInfo = db.prepare("PRAGMA table_info(categories)").all() as Array<{
        cid: number;
        name: string;
        type: string;
        notnull: number;
        dflt_value: string | null;
        pk: number;
      }>;
      
      expect(tableInfo).toHaveLength(3);
      
      const columns = tableInfo.map(col => col.name);
      expect(columns).toContain('id');
      expect(columns).toContain('name');
      expect(columns).toContain('created_at');
    });

    it('creates subcategories table', () => {
      const tableInfo = db.prepare("PRAGMA table_info(subcategories)").all() as Array<{
        cid: number;
        name: string;
        type: string;
        notnull: number;
        dflt_value: string | null;
        pk: number;
      }>;
      
      expect(tableInfo).toHaveLength(4);
      
      const columns = tableInfo.map(col => col.name);
      expect(columns).toContain('id');
      expect(columns).toContain('name');
      expect(columns).toContain('category_id');
      expect(columns).toContain('created_at');
    });

    it('creates transactions table', () => {
      const tableInfo = db.prepare("PRAGMA table_info(transactions)").all() as Array<{
        cid: number;
        name: string;
        type: string;
        notnull: number;
        dflt_value: string | null;
        pk: number;
      }>;
      
      expect(tableInfo).toHaveLength(11);
      
      const columns = tableInfo.map(col => col.name);
      expect(columns).toContain('id');
      expect(columns).toContain('account_id');
      expect(columns).toContain('date');
      expect(columns).toContain('description');
      expect(columns).toContain('amount');
      expect(columns).toContain('balance');
      expect(columns).toContain('status');
      expect(columns).toContain('reconciled');
      expect(columns).toContain('category_id');
      expect(columns).toContain('subcategory_id');
      expect(columns).toContain('created_at');
    });
  });

  describe('Constraints', () => {
    it('enforces unique account names', () => {
      db.prepare("INSERT INTO accounts (name) VALUES (?)").run('Test Account');
      
      expect(() => {
        db.prepare("INSERT INTO accounts (name) VALUES (?)").run('Test Account');
      }).toThrow(/UNIQUE constraint failed/);
    });

    it('enforces unique category names', () => {
      db.prepare("INSERT INTO categories (name) VALUES (?)").run('Test Category');
      
      expect(() => {
        db.prepare("INSERT INTO categories (name) VALUES (?)").run('Test Category');
      }).toThrow(/UNIQUE constraint failed/);
    });

    it('enforces unique subcategory names within a category', () => {
      db.prepare("INSERT INTO categories (name) VALUES (?)").run('Food');
      const category = db.prepare("SELECT id FROM categories WHERE name = ?").get('Food') as { id: number };
      
      db.prepare("INSERT INTO subcategories (name, category_id) VALUES (?, ?)").run('Groceries', category.id);
      
      expect(() => {
        db.prepare("INSERT INTO subcategories (name, category_id) VALUES (?, ?)").run('Groceries', category.id);
      }).toThrow(/UNIQUE constraint failed/);
    });

    it('allows same subcategory name in different categories', () => {
      db.prepare("INSERT INTO categories (name) VALUES (?)").run('Food');
      db.prepare("INSERT INTO categories (name) VALUES (?)").run('Entertainment');
      
      const food = db.prepare("SELECT id FROM categories WHERE name = ?").get('Food') as { id: number };
      const entertainment = db.prepare("SELECT id FROM categories WHERE name = ?").get('Entertainment') as { id: number };
      
      // Should not throw - same name in different categories is allowed
      db.prepare("INSERT INTO subcategories (name, category_id) VALUES (?, ?)").run('Other', food.id);
      db.prepare("INSERT INTO subcategories (name, category_id) VALUES (?, ?)").run('Other', entertainment.id);
      
      const subcategories = db.prepare("SELECT * FROM subcategories WHERE name = ?").all('Other');
      expect(subcategories).toHaveLength(2);
    });

    it('enforces foreign key on subcategory category_id', () => {
      expect(() => {
        db.prepare("INSERT INTO subcategories (name, category_id) VALUES (?, ?)").run('Test', 9999);
      }).toThrow(/FOREIGN KEY constraint failed/);
    });

    it('enforces foreign key on transaction account_id', () => {
      expect(() => {
        db.prepare(`
          INSERT INTO transactions (account_id, date, description, amount) 
          VALUES (?, ?, ?, ?)
        `).run(9999, '2025-01-01', 'Test', -100);
      }).toThrow(/FOREIGN KEY constraint failed/);
    });

    it('enforces NOT NULL on required fields', () => {
      db.prepare("INSERT INTO accounts (name) VALUES (?)").run('Test Account');
      const account = db.prepare("SELECT id FROM accounts WHERE name = ?").get('Test Account') as { id: number };
      
      expect(() => {
        db.prepare(`
          INSERT INTO transactions (account_id, date, description, amount) 
          VALUES (?, ?, ?, ?)
        `).run(account.id, null, 'Test', -100);
      }).toThrow(/NOT NULL constraint failed/);

      expect(() => {
        db.prepare(`
          INSERT INTO transactions (account_id, date, description, amount) 
          VALUES (?, ?, ?, ?)
        `).run(account.id, '2025-01-01', null, -100);
      }).toThrow(/NOT NULL constraint failed/);
    });
  });

  describe('Indexes', () => {
    it('creates index on transactions.date', () => {
      const indexes = db.prepare(`
        SELECT name FROM sqlite_master 
        WHERE type = 'index' AND tbl_name = 'transactions' AND name = 'idx_transactions_date'
      `).all();
      
      expect(indexes).toHaveLength(1);
    });

    it('creates index on transactions.account_id', () => {
      const indexes = db.prepare(`
        SELECT name FROM sqlite_master 
        WHERE type = 'index' AND tbl_name = 'transactions' AND name = 'idx_transactions_account'
      `).all();
      
      expect(indexes).toHaveLength(1);
    });

    it('creates index on transactions.category_id', () => {
      const indexes = db.prepare(`
        SELECT name FROM sqlite_master 
        WHERE type = 'index' AND tbl_name = 'transactions' AND name = 'idx_transactions_category'
      `).all();
      
      expect(indexes).toHaveLength(1);
    });
  });

  describe('Database File', () => {
    it('creates database file in correct location', () => {
      expect(fs.existsSync(TEST_DB_PATH)).toBe(true);
    });

    it('database file is in data directory', () => {
      const dbDir = path.dirname(TEST_DB_PATH);
      expect(dbDir).toBe(TEST_DATA_DIR);
    });
  });

  describe('Data Operations', () => {
    it('can insert and retrieve an account', () => {
      db.prepare("INSERT INTO accounts (name) VALUES (?)").run('My Bank Account');
      
      const account = db.prepare("SELECT * FROM accounts WHERE name = ?").get('My Bank Account') as {
        id: number;
        name: string;
        created_at: string;
      };
      
      expect(account).toBeDefined();
      expect(account.name).toBe('My Bank Account');
      expect(account.id).toBeGreaterThan(0);
      expect(account.created_at).toBeDefined();
    });

    it('can insert a complete transaction with relations', () => {
      // Create account
      db.prepare("INSERT INTO accounts (name) VALUES (?)").run('Test Account');
      const account = db.prepare("SELECT id FROM accounts WHERE name = ?").get('Test Account') as { id: number };
      
      // Create category
      db.prepare("INSERT INTO categories (name) VALUES (?)").run('Food');
      const category = db.prepare("SELECT id FROM categories WHERE name = ?").get('Food') as { id: number };
      
      // Create subcategory
      db.prepare("INSERT INTO subcategories (name, category_id) VALUES (?, ?)").run('Groceries', category.id);
      const subcategory = db.prepare("SELECT id FROM subcategories WHERE name = ?").get('Groceries') as { id: number };
      
      // Insert transaction
      db.prepare(`
        INSERT INTO transactions (account_id, date, description, amount, balance, status, reconciled, category_id, subcategory_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).run(account.id, '2025-01-04', 'Supermarket purchase', -123.45, 5000.00, 'Udført', 1, category.id, subcategory.id);
      
      // Retrieve and verify
      const transaction = db.prepare(`
        SELECT t.*, c.name as category_name, s.name as subcategory_name
        FROM transactions t
        LEFT JOIN categories c ON t.category_id = c.id
        LEFT JOIN subcategories s ON t.subcategory_id = s.id
        WHERE t.description = ?
      `).get('Supermarket purchase') as {
        id: number;
        account_id: number;
        date: string;
        description: string;
        amount: number;
        balance: number;
        status: string;
        reconciled: number;
        category_id: number;
        subcategory_id: number;
        category_name: string;
        subcategory_name: string;
      };
      
      expect(transaction).toBeDefined();
      expect(transaction.amount).toBe(-123.45);
      expect(transaction.balance).toBe(5000.00);
      expect(transaction.category_name).toBe('Food');
      expect(transaction.subcategory_name).toBe('Groceries');
    });
  });
});

