import Database from 'better-sqlite3';
import path from 'path';
import fs from 'fs';

// Database file location
const DATA_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DATA_DIR, 'expenses.db');

// Singleton database instance
let db: Database.Database | null = null;

/**
 * SQL schema for the expense categorization database.
 * Matches the schema defined in SPECIFICATION.md.
 */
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

/**
 * Ensures the data directory exists.
 */
function ensureDataDirectory(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

/**
 * Initializes the database schema.
 * Creates all tables if they don't exist.
 */
function initializeSchema(database: Database.Database): void {
  database.exec(SCHEMA);
}

/**
 * Gets the singleton database instance.
 * Auto-initializes the schema on first access.
 * 
 * @returns The database instance
 */
export function getDatabase(): Database.Database {
  if (!db) {
    ensureDataDirectory();
    db = new Database(DB_PATH);
    
    // Enable foreign key constraints
    db.pragma('foreign_keys = ON');
    
    // Initialize schema
    initializeSchema(db);
  }
  
  return db;
}

/**
 * Closes the database connection.
 * Primarily used for testing cleanup.
 */
export function closeDatabase(): void {
  if (db) {
    db.close();
    db = null;
  }
}

/**
 * Gets the path to the database file.
 * Useful for testing and diagnostics.
 */
export function getDatabasePath(): string {
  return DB_PATH;
}

/**
 * Resets the database by deleting all data.
 * WARNING: This is destructive! Only use for testing.
 */
export function resetDatabase(): void {
  closeDatabase();
  
  if (fs.existsSync(DB_PATH)) {
    fs.unlinkSync(DB_PATH);
  }
  
  // Reinitialize
  getDatabase();
}

// TypeScript interfaces for database entities
export interface Account {
  id: number;
  name: string;
  created_at: string;
}

export interface Category {
  id: number;
  name: string;
  created_at: string;
}

export interface Subcategory {
  id: number;
  name: string;
  category_id: number;
  created_at: string;
}

export interface Transaction {
  id: number;
  account_id: number;
  date: string;
  description: string;
  amount: number;
  balance: number | null;
  status: string | null;
  reconciled: boolean | null;
  category_id: number | null;
  subcategory_id: number | null;
  created_at: string;
}

// Export schema for testing
export const SCHEMA_SQL = SCHEMA;

