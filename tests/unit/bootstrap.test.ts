import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { execSync } from 'child_process';
import path from 'path';
import fs from 'fs';
import Database from 'better-sqlite3';

// Test configuration
const PROJECT_ROOT = process.cwd();
const DATA_DIR = path.join(PROJECT_ROOT, 'data');
const DB_PATH = path.join(DATA_DIR, 'expenses.db');

/**
 * Reset database by deleting the file directly.
 * We avoid using the db module here to prevent conflicts with the bootstrap script
 * which runs in a separate process.
 */
function resetDatabaseFile(): void {
  // Delete database file if it exists
  if (fs.existsSync(DB_PATH)) {
    fs.unlinkSync(DB_PATH);
  }
  // Also delete any journal/wal files
  const walPath = DB_PATH + '-wal';
  const shmPath = DB_PATH + '-shm';
  if (fs.existsSync(walPath)) fs.unlinkSync(walPath);
  if (fs.existsSync(shmPath)) fs.unlinkSync(shmPath);
}

describe('Bootstrap Script (E2E)', () => {
  beforeEach(() => {
    // Reset database before each test by deleting the file
    resetDatabaseFile();
  });

  afterEach(() => {
    // No cleanup needed - database persists for inspection if needed
  });

  it('bootstrap script runs successfully and populates database', () => {
    // Run bootstrap script
    const output = execSync('npm run bootstrap', {
      cwd: PROJECT_ROOT,
      encoding: 'utf-8',
      timeout: 30000
    });

    // Verify script completed successfully
    expect(output).toContain('Bootstrap complete');
    expect(output).toContain('Imported: 267');

    // Verify database was created
    expect(fs.existsSync(DB_PATH)).toBe(true);

    // Open database and verify data
    const db = new Database(DB_PATH);
    db.pragma('foreign_keys = ON');

    try {
      // Verify transaction count
      const transactionCount = (db.prepare('SELECT COUNT(*) as count FROM transactions').get() as { count: number }).count;
      expect(transactionCount).toBe(267);

      // Verify account was created
      const account = db.prepare("SELECT * FROM accounts WHERE name = ?").get('Demo Account') as { id: number; name: string } | undefined;
      expect(account).toBeDefined();
      expect(account!.name).toBe('Demo Account');

      // Verify categories were created
      const categoryCount = (db.prepare('SELECT COUNT(*) as count FROM categories').get() as { count: number }).count;
      expect(categoryCount).toBeGreaterThan(0);

      // Verify subcategories were created
      const subcategoryCount = (db.prepare('SELECT COUNT(*) as count FROM subcategories').get() as { count: number }).count;
      expect(subcategoryCount).toBeGreaterThan(0);
    } finally {
      db.close();
    }
  });

  it('running bootstrap twice does not create duplicates', () => {
    // First run
    const output1 = execSync('npm run bootstrap', {
      cwd: PROJECT_ROOT,
      encoding: 'utf-8',
      timeout: 30000
    });

    expect(output1).toContain('Imported: 267');

    // Second run
    const output2 = execSync('npm run bootstrap', {
      cwd: PROJECT_ROOT,
      encoding: 'utf-8',
      timeout: 30000
    });

    // Verify second run skipped all duplicates
    expect(output2).toContain('Imported: 0');
    expect(output2).toContain('Skipped (duplicates): 267');
    expect(output2).toContain('All transactions were already imported');

    // Verify database still has only 267 transactions
    const db = new Database(DB_PATH);
    db.pragma('foreign_keys = ON');

    try {
      const transactionCount = (db.prepare('SELECT COUNT(*) as count FROM transactions').get() as { count: number }).count;
      expect(transactionCount).toBe(267);
    } finally {
      db.close();
    }
  });

  it('bootstrap creates correct categories from example data', () => {
    // Run bootstrap
    execSync('npm run bootstrap', {
      cwd: PROJECT_ROOT,
      encoding: 'utf-8',
      timeout: 30000
    });

    const db = new Database(DB_PATH);
    db.pragma('foreign_keys = ON');

    try {
      // Get all categories
      const categories = db.prepare('SELECT name FROM categories ORDER BY name').all() as { name: string }[];
      const categoryNames = categories.map(c => c.name);

      // Verify some expected categories exist (based on Danish bank categories)
      // These are typical categories from the example CSV
      expect(categoryNames.length).toBeGreaterThan(0);

      // Verify each category has at least one subcategory or transaction
      for (const category of categories) {
        const subcategoryCount = (db.prepare(
          'SELECT COUNT(*) as count FROM subcategories WHERE category_id = (SELECT id FROM categories WHERE name = ?)'
        ).get(category.name) as { count: number }).count;

        const transactionCount = (db.prepare(
          'SELECT COUNT(*) as count FROM transactions WHERE category_id = (SELECT id FROM categories WHERE name = ?)'
        ).get(category.name) as { count: number }).count;

        // Either has subcategories or transactions
        expect(subcategoryCount + transactionCount).toBeGreaterThan(0);
      }
    } finally {
      db.close();
    }
  });

  it('transactions have correct foreign key references', () => {
    // Run bootstrap
    execSync('npm run bootstrap', {
      cwd: PROJECT_ROOT,
      encoding: 'utf-8',
      timeout: 30000
    });

    const db = new Database(DB_PATH);
    db.pragma('foreign_keys = ON');

    try {
      // All transactions should reference a valid account
      const orphanedAccountTransactions = db.prepare(`
        SELECT COUNT(*) as count FROM transactions t
        LEFT JOIN accounts a ON t.account_id = a.id
        WHERE a.id IS NULL
      `).get() as { count: number };
      expect(orphanedAccountTransactions.count).toBe(0);

      // All categorized transactions should reference valid categories
      const orphanedCategoryTransactions = db.prepare(`
        SELECT COUNT(*) as count FROM transactions t
        WHERE t.category_id IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM categories c WHERE c.id = t.category_id)
      `).get() as { count: number };
      expect(orphanedCategoryTransactions.count).toBe(0);

      // All transactions with subcategories should reference valid subcategories
      const orphanedSubcategoryTransactions = db.prepare(`
        SELECT COUNT(*) as count FROM transactions t
        WHERE t.subcategory_id IS NOT NULL
        AND NOT EXISTS (SELECT 1 FROM subcategories s WHERE s.id = t.subcategory_id)
      `).get() as { count: number };
      expect(orphanedSubcategoryTransactions.count).toBe(0);

      // All subcategories should belong to their transaction's category
      const mismatchedSubcategories = db.prepare(`
        SELECT COUNT(*) as count FROM transactions t
        JOIN subcategories s ON t.subcategory_id = s.id
        WHERE t.category_id != s.category_id
      `).get() as { count: number };
      expect(mismatchedSubcategories.count).toBe(0);
    } finally {
      db.close();
    }
  });
});

