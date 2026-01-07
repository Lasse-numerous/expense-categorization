import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import {
  getOrCreateAccount,
  getOrCreateCategory,
  getOrCreateSubcategory,
  transactionExists,
  importTransactions,
  getTransactionCount,
  getCategoriesWithSubcategories,
} from '../../src/lib/import';
import { closeDatabase, resetDatabase } from '../../src/lib/db';
import { parseCsvFile, CsvTransaction } from '../../src/lib/csv-parser';

// Test data directory
const DATA_DIR = path.join(process.cwd(), 'data');
const EXAMPLE_CSV_PATH = path.join(process.cwd(), 'dev-docs', 'example-import-file-2025-2026.csv');

describe('Import Module', () => {
  beforeEach(() => {
    // Reset database before each test
    resetDatabase();
  });

  afterEach(() => {
    // Clean up database connection
    closeDatabase();
  });

  describe('getOrCreateAccount', () => {
    it('creates a new account when it does not exist', () => {
      const account = getOrCreateAccount('Test Account');
      
      expect(account).toBeDefined();
      expect(account.name).toBe('Test Account');
      expect(account.id).toBeGreaterThan(0);
    });

    it('returns existing account when it already exists', () => {
      const account1 = getOrCreateAccount('Test Account');
      const account2 = getOrCreateAccount('Test Account');
      
      expect(account1.id).toBe(account2.id);
      expect(account1.name).toBe(account2.name);
    });

    it('creates multiple different accounts', () => {
      const account1 = getOrCreateAccount('Account 1');
      const account2 = getOrCreateAccount('Account 2');
      
      expect(account1.id).not.toBe(account2.id);
      expect(account1.name).toBe('Account 1');
      expect(account2.name).toBe('Account 2');
    });
  });

  describe('getOrCreateCategory', () => {
    it('creates a new category when it does not exist', () => {
      const category = getOrCreateCategory('Food & Drink');
      
      expect(category).toBeDefined();
      expect(category.name).toBe('Food & Drink');
      expect(category.id).toBeGreaterThan(0);
    });

    it('returns existing category when it already exists', () => {
      const category1 = getOrCreateCategory('Transport');
      const category2 = getOrCreateCategory('Transport');
      
      expect(category1.id).toBe(category2.id);
    });

    it('handles Danish characters (æ, ø, å)', () => {
      const category = getOrCreateCategory('Øvrige udgifter');
      
      expect(category.name).toBe('Øvrige udgifter');
    });
  });

  describe('getOrCreateSubcategory', () => {
    it('creates a new subcategory when it does not exist', () => {
      const category = getOrCreateCategory('Food');
      const subcategory = getOrCreateSubcategory('Groceries', category.id);
      
      expect(subcategory).toBeDefined();
      expect(subcategory.name).toBe('Groceries');
      expect(subcategory.category_id).toBe(category.id);
    });

    it('returns existing subcategory when it already exists', () => {
      const category = getOrCreateCategory('Food');
      const sub1 = getOrCreateSubcategory('Groceries', category.id);
      const sub2 = getOrCreateSubcategory('Groceries', category.id);
      
      expect(sub1.id).toBe(sub2.id);
    });

    it('allows same subcategory name in different categories', () => {
      const food = getOrCreateCategory('Food');
      const transport = getOrCreateCategory('Transport');
      
      const sub1 = getOrCreateSubcategory('Other', food.id);
      const sub2 = getOrCreateSubcategory('Other', transport.id);
      
      expect(sub1.id).not.toBe(sub2.id);
      expect(sub1.category_id).toBe(food.id);
      expect(sub2.category_id).toBe(transport.id);
    });
  });

  describe('transactionExists', () => {
    it('returns false when no matching transaction exists', () => {
      const account = getOrCreateAccount('Test Account');
      
      const exists = transactionExists(account.id, '2025-01-01', 'Test Transaction', -100.00);
      
      expect(exists).toBe(false);
    });

    it('returns true when matching transaction exists', () => {
      const account = getOrCreateAccount('Test Account');
      
      // Import a transaction
      const transactions: CsvTransaction[] = [{
        date: '2025-01-01',
        category: 'Test Category',
        subcategory: 'Test Subcategory',
        description: 'Test Transaction',
        amount: -100.00,
        balance: 5000.00,
        status: 'Udført',
        reconciled: true
      }];
      
      importTransactions(transactions, 'Test Account');
      
      const exists = transactionExists(account.id, '2025-01-01', 'Test Transaction', -100.00);
      
      expect(exists).toBe(true);
    });
  });

  describe('importTransactions', () => {
    it('imports transactions and returns correct statistics', () => {
      const transactions: CsvTransaction[] = [
        {
          date: '2025-01-01',
          category: 'Food',
          subcategory: 'Groceries',
          description: 'Supermarket',
          amount: -150.00,
          balance: 4850.00,
          status: 'Udført',
          reconciled: true
        },
        {
          date: '2025-01-02',
          category: 'Transport',
          subcategory: 'Public Transit',
          description: 'Bus ticket',
          amount: -25.00,
          balance: 4825.00,
          status: 'Udført',
          reconciled: true
        }
      ];
      
      const result = importTransactions(transactions, 'Demo Account');
      
      expect(result.imported).toBe(2);
      expect(result.skipped).toBe(0);
      expect(result.total).toBe(2);
      expect(result.categoriesCreated).toBe(2);
      expect(result.subcategoriesCreated).toBe(2);
    });

    it('creates categories and subcategories from CSV data', () => {
      const transactions: CsvTransaction[] = [
        {
          date: '2025-01-01',
          category: 'Dagligvarer',
          subcategory: 'Supermarked',
          description: 'Føtex',
          amount: -200.00,
          balance: 4800.00,
          status: 'Udført',
          reconciled: true
        }
      ];
      
      importTransactions(transactions, 'Demo Account');
      
      const categories = getCategoriesWithSubcategories();
      const dagligvarer = categories.find(c => c.name === 'Dagligvarer');
      
      expect(dagligvarer).toBeDefined();
      expect(dagligvarer!.subcategories).toHaveLength(1);
      expect(dagligvarer!.subcategories[0].name).toBe('Supermarked');
    });

    it('deduplicates categories across multiple transactions', () => {
      const transactions: CsvTransaction[] = [
        {
          date: '2025-01-01',
          category: 'Food',
          subcategory: 'Groceries',
          description: 'Store 1',
          amount: -100.00,
          balance: 4900.00,
          status: 'Udført',
          reconciled: true
        },
        {
          date: '2025-01-02',
          category: 'Food',
          subcategory: 'Groceries',
          description: 'Store 2',
          amount: -50.00,
          balance: 4850.00,
          status: 'Udført',
          reconciled: true
        },
        {
          date: '2025-01-03',
          category: 'Food',
          subcategory: 'Restaurants',
          description: 'Restaurant',
          amount: -75.00,
          balance: 4775.00,
          status: 'Udført',
          reconciled: true
        }
      ];
      
      const result = importTransactions(transactions, 'Demo Account');
      
      expect(result.imported).toBe(3);
      expect(result.categoriesCreated).toBe(1); // Only "Food" created once
      expect(result.subcategoriesCreated).toBe(2); // "Groceries" and "Restaurants"
      
      const categories = getCategoriesWithSubcategories();
      expect(categories).toHaveLength(1);
      expect(categories[0].subcategories).toHaveLength(2);
    });

    it('links subcategories to correct parent category', () => {
      const transactions: CsvTransaction[] = [
        {
          date: '2025-01-01',
          category: 'Food',
          subcategory: 'Other',
          description: 'Food item',
          amount: -50.00,
          balance: 4950.00,
          status: 'Udført',
          reconciled: true
        },
        {
          date: '2025-01-02',
          category: 'Transport',
          subcategory: 'Other',
          description: 'Transport item',
          amount: -30.00,
          balance: 4920.00,
          status: 'Udført',
          reconciled: true
        }
      ];
      
      importTransactions(transactions, 'Demo Account');
      
      const categories = getCategoriesWithSubcategories();
      
      const food = categories.find(c => c.name === 'Food');
      const transport = categories.find(c => c.name === 'Transport');
      
      expect(food).toBeDefined();
      expect(transport).toBeDefined();
      expect(food!.subcategories).toHaveLength(1);
      expect(transport!.subcategories).toHaveLength(1);
      expect(food!.subcategories[0].name).toBe('Other');
      expect(transport!.subcategories[0].name).toBe('Other');
      expect(food!.subcategories[0].id).not.toBe(transport!.subcategories[0].id);
    });

    it('skips duplicate transactions on re-import', () => {
      const transactions: CsvTransaction[] = [
        {
          date: '2025-01-01',
          category: 'Food',
          subcategory: 'Groceries',
          description: 'Supermarket',
          amount: -100.00,
          balance: 4900.00,
          status: 'Udført',
          reconciled: true
        }
      ];
      
      // First import
      const result1 = importTransactions(transactions, 'Demo Account');
      expect(result1.imported).toBe(1);
      expect(result1.skipped).toBe(0);
      
      // Second import (same data)
      const result2 = importTransactions(transactions, 'Demo Account');
      expect(result2.imported).toBe(0);
      expect(result2.skipped).toBe(1);
      
      // Should only have 1 transaction
      expect(getTransactionCount()).toBe(1);
    });

    it('handles transactions without category', () => {
      const transactions: CsvTransaction[] = [
        {
          date: '2025-01-01',
          category: '',
          subcategory: '',
          description: 'Unknown transaction',
          amount: -50.00,
          balance: 4950.00,
          status: 'Udført',
          reconciled: false
        }
      ];
      
      const result = importTransactions(transactions, 'Demo Account');
      
      expect(result.imported).toBe(1);
      expect(result.categoriesCreated).toBe(0);
      expect(result.subcategoriesCreated).toBe(0);
    });

    it('handles transactions with category but no subcategory', () => {
      const transactions: CsvTransaction[] = [
        {
          date: '2025-01-01',
          category: 'Miscellaneous',
          subcategory: '',
          description: 'Random item',
          amount: -25.00,
          balance: 4975.00,
          status: 'Udført',
          reconciled: true
        }
      ];
      
      const result = importTransactions(transactions, 'Demo Account');
      
      expect(result.imported).toBe(1);
      expect(result.categoriesCreated).toBe(1);
      expect(result.subcategoriesCreated).toBe(0);
    });
  });

  describe('Full CSV Import (E2E)', () => {
    it('imports full example CSV and verifies transaction count (267 rows)', () => {
      // Skip if example file doesn't exist
      if (!fs.existsSync(EXAMPLE_CSV_PATH)) {
        console.warn('Skipping test: example CSV file not found');
        return;
      }
      
      const transactions = parseCsvFile(EXAMPLE_CSV_PATH);
      const result = importTransactions(transactions, 'Demo Account');
      
      expect(result.total).toBe(267);
      expect(result.imported).toBe(267);
      expect(result.skipped).toBe(0);
      
      // Verify database count
      expect(getTransactionCount()).toBe(267);
    });

    it('re-importing full CSV creates no duplicates', () => {
      // Skip if example file doesn't exist
      if (!fs.existsSync(EXAMPLE_CSV_PATH)) {
        console.warn('Skipping test: example CSV file not found');
        return;
      }
      
      const transactions = parseCsvFile(EXAMPLE_CSV_PATH);
      
      // First import
      const result1 = importTransactions(transactions, 'Demo Account');
      expect(result1.imported).toBe(267);
      
      // Second import
      const result2 = importTransactions(transactions, 'Demo Account');
      expect(result2.imported).toBe(0);
      expect(result2.skipped).toBe(267);
      
      // Still only 267 transactions
      expect(getTransactionCount()).toBe(267);
    });
  });
});



