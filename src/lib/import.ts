import { getDatabase, type Account, type Category, type Subcategory, type Transaction } from './db';
import { CsvTransaction } from './csv-parser';

/**
 * Result of an import operation.
 */
export interface ImportResult {
  /** Number of transactions imported */
  imported: number;
  /** Number of duplicate transactions skipped */
  skipped: number;
  /** Total transactions processed */
  total: number;
  /** Account ID used for import */
  accountId: number;
  /** Number of categories created */
  categoriesCreated: number;
  /** Number of subcategories created */
  subcategoriesCreated: number;
}

/**
 * Gets or creates an account by name.
 * 
 * @param accountName - Name of the account
 * @returns The account record
 */
export function getOrCreateAccount(accountName: string): Account {
  const db = getDatabase();
  
  // Try to find existing account
  const existing = db.prepare('SELECT * FROM accounts WHERE name = ?').get(accountName) as Account | undefined;
  
  if (existing) {
    return existing;
  }
  
  // Create new account
  const result = db.prepare('INSERT INTO accounts (name) VALUES (?)').run(accountName);
  
  return db.prepare('SELECT * FROM accounts WHERE id = ?').get(result.lastInsertRowid) as Account;
}

/**
 * Gets or creates a category by name.
 * 
 * @param categoryName - Name of the category
 * @returns The category record
 */
export function getOrCreateCategory(categoryName: string): Category {
  const db = getDatabase();
  
  // Try to find existing category
  const existing = db.prepare('SELECT * FROM categories WHERE name = ?').get(categoryName) as Category | undefined;
  
  if (existing) {
    return existing;
  }
  
  // Create new category
  const result = db.prepare('INSERT INTO categories (name) VALUES (?)').run(categoryName);
  
  return db.prepare('SELECT * FROM categories WHERE id = ?').get(result.lastInsertRowid) as Category;
}

/**
 * Gets or creates a subcategory by name within a category.
 * 
 * @param subcategoryName - Name of the subcategory
 * @param categoryId - ID of the parent category
 * @returns The subcategory record
 */
export function getOrCreateSubcategory(subcategoryName: string, categoryId: number): Subcategory {
  const db = getDatabase();
  
  // Try to find existing subcategory within this category
  const existing = db.prepare(
    'SELECT * FROM subcategories WHERE name = ? AND category_id = ?'
  ).get(subcategoryName, categoryId) as Subcategory | undefined;
  
  if (existing) {
    return existing;
  }
  
  // Create new subcategory
  const result = db.prepare(
    'INSERT INTO subcategories (name, category_id) VALUES (?, ?)'
  ).run(subcategoryName, categoryId);
  
  return db.prepare('SELECT * FROM subcategories WHERE id = ?').get(result.lastInsertRowid) as Subcategory;
}

/**
 * Checks if a transaction already exists (duplicate detection).
 * A transaction is considered a duplicate if it has the same date, description, and amount.
 * 
 * @param accountId - Account ID
 * @param date - Transaction date (ISO format)
 * @param description - Transaction description
 * @param amount - Transaction amount
 * @returns true if a duplicate exists
 */
export function transactionExists(
  accountId: number,
  date: string,
  description: string,
  amount: number
): boolean {
  const db = getDatabase();
  
  const existing = db.prepare(`
    SELECT 1 FROM transactions 
    WHERE account_id = ? AND date = ? AND description = ? AND amount = ?
    LIMIT 1
  `).get(accountId, date, description, amount);
  
  return existing !== undefined;
}

/**
 * Inserts a transaction into the database.
 * 
 * @param accountId - Account ID
 * @param transaction - CSV transaction data
 * @param categoryId - Category ID (can be null)
 * @param subcategoryId - Subcategory ID (can be null)
 * @returns The inserted transaction
 */
export function insertTransaction(
  accountId: number,
  transaction: CsvTransaction,
  categoryId: number | null,
  subcategoryId: number | null
): Transaction {
  const db = getDatabase();
  
  const result = db.prepare(`
    INSERT INTO transactions (
      account_id, date, description, amount, balance, status, reconciled, 
      category_id, subcategory_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    accountId,
    transaction.date,
    transaction.description,
    transaction.amount,
    transaction.balance,
    transaction.status,
    transaction.reconciled ? 1 : 0,
    categoryId,
    subcategoryId
  );
  
  return db.prepare('SELECT * FROM transactions WHERE id = ?').get(result.lastInsertRowid) as Transaction;
}

/**
 * Imports transactions from parsed CSV data into the database.
 * 
 * Features:
 * - Creates or looks up the account by name
 * - Creates categories and subcategories on the fly (upsert)
 * - Skips duplicate transactions (same date + description + amount)
 * 
 * @param transactions - Array of parsed CSV transactions
 * @param accountName - Name of the account to import into
 * @returns Import result with statistics
 */
export function importTransactions(
  transactions: CsvTransaction[],
  accountName: string
): ImportResult {
  const db = getDatabase();
  
  // Track statistics
  let imported = 0;
  let skipped = 0;
  let categoriesCreated = 0;
  let subcategoriesCreated = 0;
  
  // Cache for categories and subcategories to avoid repeated lookups
  const categoryCache = new Map<string, Category>();
  const subcategoryCache = new Map<string, Subcategory>();
  
  // Get or create account
  const account = getOrCreateAccount(accountName);
  
  // Count existing categories/subcategories before import
  const existingCategoryCount = (db.prepare('SELECT COUNT(*) as count FROM categories').get() as { count: number }).count;
  const existingSubcategoryCount = (db.prepare('SELECT COUNT(*) as count FROM subcategories').get() as { count: number }).count;
  
  // Use a transaction for performance and atomicity
  const importTransaction = db.transaction(() => {
    for (const tx of transactions) {
      // Skip duplicates
      if (transactionExists(account.id, tx.date, tx.description, tx.amount)) {
        skipped++;
        continue;
      }
      
      let categoryId: number | null = null;
      let subcategoryId: number | null = null;
      
      // Handle category (if present)
      if (tx.category && tx.category.trim()) {
        const categoryName = tx.category.trim();
        
        // Check cache first
        let category = categoryCache.get(categoryName);
        if (!category) {
          category = getOrCreateCategory(categoryName);
          categoryCache.set(categoryName, category);
        }
        categoryId = category.id;
        
        // Handle subcategory (if present and has parent category)
        if (tx.subcategory && tx.subcategory.trim()) {
          const subcategoryName = tx.subcategory.trim();
          const cacheKey = `${categoryId}:${subcategoryName}`;
          
          // Check cache first
          let subcategory = subcategoryCache.get(cacheKey);
          if (!subcategory) {
            subcategory = getOrCreateSubcategory(subcategoryName, categoryId);
            subcategoryCache.set(cacheKey, subcategory);
          }
          subcategoryId = subcategory.id;
        }
      }
      
      // Insert transaction
      insertTransaction(account.id, tx, categoryId, subcategoryId);
      imported++;
    }
  });
  
  // Execute the transaction
  importTransaction();
  
  // Count new categories/subcategories created
  const finalCategoryCount = (db.prepare('SELECT COUNT(*) as count FROM categories').get() as { count: number }).count;
  const finalSubcategoryCount = (db.prepare('SELECT COUNT(*) as count FROM subcategories').get() as { count: number }).count;
  
  categoriesCreated = finalCategoryCount - existingCategoryCount;
  subcategoriesCreated = finalSubcategoryCount - existingSubcategoryCount;
  
  return {
    imported,
    skipped,
    total: transactions.length,
    accountId: account.id,
    categoriesCreated,
    subcategoriesCreated
  };
}

/**
 * Gets all categories with their subcategories.
 * 
 * @returns Array of categories with subcategories
 */
export function getCategoriesWithSubcategories(): Array<Category & { subcategories: Subcategory[] }> {
  const db = getDatabase();
  
  const categories = db.prepare('SELECT * FROM categories ORDER BY name').all() as Category[];
  
  return categories.map(category => ({
    ...category,
    subcategories: db.prepare(
      'SELECT * FROM subcategories WHERE category_id = ? ORDER BY name'
    ).all(category.id) as Subcategory[]
  }));
}

/**
 * Gets the count of transactions in the database.
 * 
 * @param accountId - Optional account ID to filter by
 * @returns Number of transactions
 */
export function getTransactionCount(accountId?: number): number {
  const db = getDatabase();
  
  if (accountId !== undefined) {
    return (db.prepare('SELECT COUNT(*) as count FROM transactions WHERE account_id = ?').get(accountId) as { count: number }).count;
  }
  
  return (db.prepare('SELECT COUNT(*) as count FROM transactions').get() as { count: number }).count;
}



