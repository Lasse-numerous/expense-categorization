#!/usr/bin/env npx tsx
/**
 * Bootstrap Script
 * 
 * Seeds the database with example transaction data from the CSV file.
 * This script is idempotent - running it multiple times will not create duplicates.
 * 
 * Usage:
 *   npm run bootstrap
 *   npx tsx scripts/bootstrap.ts
 */

import path from 'path';
import fs from 'fs';
import { parseCsvFile } from '../src/lib/csv-parser';
import { importTransactions, getTransactionCount } from '../src/lib/import';
import { getDatabase, closeDatabase, getDatabasePath } from '../src/lib/db';

// Configuration
const EXAMPLE_CSV_PATH = path.join(process.cwd(), 'dev-docs', 'example-import-file-2025-2026.csv');
const DEMO_ACCOUNT_NAME = 'Demo Account';

async function bootstrap(): Promise<void> {
  console.log('🚀 Starting database bootstrap...\n');

  // Check if CSV file exists
  if (!fs.existsSync(EXAMPLE_CSV_PATH)) {
    console.error(`❌ Error: Example CSV file not found at ${EXAMPLE_CSV_PATH}`);
    process.exit(1);
  }

  try {
    // Initialize database (creates schema if needed)
    console.log(`📁 Database location: ${getDatabasePath()}`);
    getDatabase();
    console.log('✅ Database initialized\n');

    // Check current transaction count
    const beforeCount = getTransactionCount();
    console.log(`📊 Current transactions in database: ${beforeCount}`);

    // Parse CSV file
    console.log(`📄 Parsing CSV file: ${EXAMPLE_CSV_PATH}`);
    const transactions = parseCsvFile(EXAMPLE_CSV_PATH);
    console.log(`   Found ${transactions.length} transactions in CSV\n`);

    // Import transactions
    console.log(`📥 Importing transactions to account: "${DEMO_ACCOUNT_NAME}"`);
    const result = importTransactions(transactions, DEMO_ACCOUNT_NAME);

    // Report results
    console.log('\n📈 Import Results:');
    console.log(`   ✅ Imported: ${result.imported}`);
    console.log(`   ⏭️  Skipped (duplicates): ${result.skipped}`);
    console.log(`   📂 Categories created: ${result.categoriesCreated}`);
    console.log(`   📁 Subcategories created: ${result.subcategoriesCreated}`);

    // Final count
    const afterCount = getTransactionCount();
    console.log(`\n📊 Total transactions in database: ${afterCount}`);

    if (result.imported > 0) {
      console.log('\n✨ Bootstrap complete! Database is ready.');
    } else if (result.skipped > 0) {
      console.log('\n✨ Bootstrap complete! All transactions were already imported.');
    } else {
      console.log('\n⚠️  Bootstrap complete, but no transactions were processed.');
    }

  } catch (error) {
    console.error('\n❌ Bootstrap failed:', error instanceof Error ? error.message : error);
    process.exit(1);
  } finally {
    // Always close the database connection
    closeDatabase();
  }
}

// Run bootstrap
bootstrap();



