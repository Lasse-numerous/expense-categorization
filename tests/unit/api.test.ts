import { describe, it, expect, beforeAll, afterAll, beforeEach } from 'vitest';
import { resetDatabase, closeDatabase, getDatabase } from '../../src/lib/db';
import { importTransactions } from '../../src/lib/import';
import { CsvTransaction } from '../../src/lib/csv-parser';

// Import the route handlers
import { GET as getCategories } from '../../src/app/api/categories/route';
import { GET as getTransactions } from '../../src/app/api/transactions/route';
import { GET as getYears } from '../../src/app/api/years/route';
import { GET as getTransaction, PATCH as patchTransaction } from '../../src/app/api/transactions/[id]/route';
import { NextRequest } from 'next/server';

// Sample test data
const testTransactions: CsvTransaction[] = [
  {
    date: '2025-01-15',
    category: 'Dagligvarer',
    subcategory: 'Supermarked',
    description: 'Føtex',
    amount: -150.50,
    balance: 4850.00,
    status: 'Udført',
    reconciled: true
  },
  {
    date: '2025-01-20',
    category: 'Dagligvarer',
    subcategory: 'Bageri',
    description: 'Local Bakery',
    amount: -45.00,
    balance: 4805.00,
    status: 'Udført',
    reconciled: true
  },
  {
    date: '2025-02-10',
    category: 'Transport',
    subcategory: 'Offentlig transport',
    description: 'DSB',
    amount: -89.00,
    balance: 4716.00,
    status: 'Udført',
    reconciled: false
  },
  {
    date: '2026-01-05',
    category: 'Underholdning',
    subcategory: 'Streaming',
    description: 'Netflix',
    amount: -99.00,
    balance: 4617.00,
    status: 'Udført',
    reconciled: true
  },
  {
    date: '2025-03-01',
    category: '',
    subcategory: '',
    description: 'Uncategorized Payment',
    amount: -200.00,
    balance: 4417.00,
    status: 'Udført',
    reconciled: false
  }
];

/**
 * Helper to create a mock NextRequest for testing
 */
function createRequest(url: string, options?: RequestInit): NextRequest {
  return new NextRequest(new URL(url, 'http://localhost:3000'), options);
}

describe('API Routes', () => {
  beforeAll(() => {
    resetDatabase();
    importTransactions(testTransactions, 'Test Account');
  });

  afterAll(() => {
    closeDatabase();
  });

  describe('GET /api/categories', () => {
    it('returns categories with subcategories', async () => {
      const response = await getCategories();
      const data = await response.json();
      
      expect(response.status).toBe(200);
      expect(data.categories).toBeDefined();
      expect(Array.isArray(data.categories)).toBe(true);
      
      // Should have 3 categories: Dagligvarer, Transport, Underholdning
      expect(data.categories.length).toBe(3);
      
      // Find Dagligvarer category
      const dagligvarer = data.categories.find((c: { name: string }) => c.name === 'Dagligvarer');
      expect(dagligvarer).toBeDefined();
      expect(dagligvarer.subcategories.length).toBe(2);
      
      const subcategoryNames = dagligvarer.subcategories.map((s: { name: string }) => s.name);
      expect(subcategoryNames).toContain('Supermarked');
      expect(subcategoryNames).toContain('Bageri');
    });

    it('returns correct structure for each category', async () => {
      const response = await getCategories();
      const data = await response.json();
      
      const category = data.categories[0];
      expect(category).toHaveProperty('id');
      expect(category).toHaveProperty('name');
      expect(category).toHaveProperty('created_at');
      expect(category).toHaveProperty('subcategories');
      
      if (category.subcategories.length > 0) {
        const subcategory = category.subcategories[0];
        expect(subcategory).toHaveProperty('id');
        expect(subcategory).toHaveProperty('name');
        expect(subcategory).toHaveProperty('category_id');
        expect(subcategory).toHaveProperty('created_at');
      }
    });
  });

  describe('GET /api/transactions', () => {
    it('returns all transactions without filters', async () => {
      const request = createRequest('http://localhost:3000/api/transactions');
      const response = await getTransactions(request);
      const data = await response.json();
      
      expect(response.status).toBe(200);
      expect(data.transactions).toBeDefined();
      expect(data.transactions.length).toBe(5);
      expect(data.count).toBe(5);
      expect(typeof data.total).toBe('number');
    });

    it('filters by year correctly', async () => {
      const request = createRequest('http://localhost:3000/api/transactions?year=2025');
      const response = await getTransactions(request);
      const data = await response.json();
      
      expect(response.status).toBe(200);
      expect(data.transactions.length).toBe(4); // 4 transactions in 2025
      
      // All transactions should be from 2025
      for (const txn of data.transactions) {
        expect(txn.date.startsWith('2025')).toBe(true);
      }
    });

    it('filters by year and month correctly', async () => {
      const request = createRequest('http://localhost:3000/api/transactions?year=2025&month=1');
      const response = await getTransactions(request);
      const data = await response.json();
      
      expect(response.status).toBe(200);
      expect(data.transactions.length).toBe(2); // 2 transactions in Jan 2025
      
      // All transactions should be from January 2025
      for (const txn of data.transactions) {
        expect(txn.date.startsWith('2025-01')).toBe(true);
      }
    });

    it('returns correct total sum', async () => {
      const request = createRequest('http://localhost:3000/api/transactions?year=2025&month=1');
      const response = await getTransactions(request);
      const data = await response.json();
      
      // -150.50 + -45.00 = -195.50
      expect(data.total).toBe(-195.5);
    });

    it('includes category and subcategory names', async () => {
      const request = createRequest('http://localhost:3000/api/transactions');
      const response = await getTransactions(request);
      const data = await response.json();
      
      const categorized = data.transactions.find((t: { description: string }) => t.description === 'Føtex');
      expect(categorized.category_name).toBe('Dagligvarer');
      expect(categorized.subcategory_name).toBe('Supermarked');
      
      const uncategorized = data.transactions.find((t: { description: string }) => t.description === 'Uncategorized Payment');
      expect(uncategorized.category_name).toBeNull();
      expect(uncategorized.subcategory_name).toBeNull();
    });

    it('rejects invalid year parameter', async () => {
      const request = createRequest('http://localhost:3000/api/transactions?year=invalid');
      const response = await getTransactions(request);
      
      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain('Invalid year');
    });

    it('rejects month without year', async () => {
      const request = createRequest('http://localhost:3000/api/transactions?month=5');
      const response = await getTransactions(request);
      
      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain('requires year');
    });

    it('rejects invalid month parameter', async () => {
      const request = createRequest('http://localhost:3000/api/transactions?year=2025&month=13');
      const response = await getTransactions(request);
      
      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain('Invalid month');
    });
  });

  describe('GET /api/years', () => {
    it('returns years with transaction counts', async () => {
      const response = await getYears();
      const data = await response.json();
      
      expect(response.status).toBe(200);
      expect(data.years).toBeDefined();
      expect(Array.isArray(data.years)).toBe(true);
      
      // Should have 2 years: 2025 and 2026
      expect(data.years.length).toBe(2);
    });

    it('returns years sorted in descending order', async () => {
      const response = await getYears();
      const data = await response.json();
      
      expect(data.years[0].year).toBe(2026);
      expect(data.years[1].year).toBe(2025);
    });

    it('returns correct transaction count per year', async () => {
      const response = await getYears();
      const data = await response.json();
      
      const year2025 = data.years.find((y: { year: number }) => y.year === 2025);
      const year2026 = data.years.find((y: { year: number }) => y.year === 2026);
      
      expect(year2025.count).toBe(4);
      expect(year2026.count).toBe(1);
    });
  });

  describe('GET /api/transactions/[id]', () => {
    it('returns a single transaction by ID', async () => {
      // First get all transactions to find an ID
      const listRequest = createRequest('http://localhost:3000/api/transactions');
      const listResponse = await getTransactions(listRequest);
      const listData = await listResponse.json();
      const testId = listData.transactions[0].id;
      
      const request = createRequest(`http://localhost:3000/api/transactions/${testId}`);
      const response = await getTransaction(request, { params: Promise.resolve({ id: testId.toString() }) });
      const data = await response.json();
      
      expect(response.status).toBe(200);
      expect(data.transaction).toBeDefined();
      expect(data.transaction.id).toBe(testId);
    });

    it('returns 404 for non-existent transaction', async () => {
      const request = createRequest('http://localhost:3000/api/transactions/99999');
      const response = await getTransaction(request, { params: Promise.resolve({ id: '99999' }) });
      
      expect(response.status).toBe(404);
    });

    it('returns 400 for invalid ID', async () => {
      const request = createRequest('http://localhost:3000/api/transactions/invalid');
      const response = await getTransaction(request, { params: Promise.resolve({ id: 'invalid' }) });
      
      expect(response.status).toBe(400);
    });
  });

  describe('PATCH /api/transactions/[id]', () => {
    let testTransactionId: number;
    let dagligvarerCategoryId: number;
    let supermarkedSubcategoryId: number;
    let transportCategoryId: number;

    beforeEach(async () => {
      // Get a test transaction ID and category IDs
      const db = getDatabase();
      
      const uncategorized = db.prepare(
        "SELECT id FROM transactions WHERE description = ?"
      ).get('Uncategorized Payment') as { id: number };
      testTransactionId = uncategorized.id;
      
      const dagligvarer = db.prepare(
        "SELECT id FROM categories WHERE name = ?"
      ).get('Dagligvarer') as { id: number };
      dagligvarerCategoryId = dagligvarer.id;
      
      const supermarked = db.prepare(
        "SELECT id FROM subcategories WHERE name = ? AND category_id = ?"
      ).get('Supermarked', dagligvarerCategoryId) as { id: number };
      supermarkedSubcategoryId = supermarked.id;
      
      const transport = db.prepare(
        "SELECT id FROM categories WHERE name = ?"
      ).get('Transport') as { id: number };
      transportCategoryId = transport.id;
      
      // Reset the test transaction to uncategorized
      db.prepare('UPDATE transactions SET category_id = NULL, subcategory_id = NULL WHERE id = ?').run(testTransactionId);
    });

    it('updates category successfully', async () => {
      const request = createRequest(
        `http://localhost:3000/api/transactions/${testTransactionId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ category_id: dagligvarerCategoryId })
        }
      );
      
      const response = await patchTransaction(request, { 
        params: Promise.resolve({ id: testTransactionId.toString() }) 
      });
      const data = await response.json();
      
      expect(response.status).toBe(200);
      expect(data.transaction.category_id).toBe(dagligvarerCategoryId);
      expect(data.transaction.category_name).toBe('Dagligvarer');
    });

    it('updates subcategory and includes parent category', async () => {
      const request = createRequest(
        `http://localhost:3000/api/transactions/${testTransactionId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ 
            category_id: dagligvarerCategoryId,
            subcategory_id: supermarkedSubcategoryId 
          })
        }
      );
      
      const response = await patchTransaction(request, { 
        params: Promise.resolve({ id: testTransactionId.toString() }) 
      });
      const data = await response.json();
      
      expect(response.status).toBe(200);
      expect(data.transaction.subcategory_id).toBe(supermarkedSubcategoryId);
      expect(data.transaction.subcategory_name).toBe('Supermarked');
    });

    it('persists changes to database', async () => {
      const request = createRequest(
        `http://localhost:3000/api/transactions/${testTransactionId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ category_id: transportCategoryId })
        }
      );
      
      await patchTransaction(request, { 
        params: Promise.resolve({ id: testTransactionId.toString() }) 
      });
      
      // Verify by fetching again
      const getRequest = createRequest(`http://localhost:3000/api/transactions/${testTransactionId}`);
      const getResponse = await getTransaction(getRequest, { 
        params: Promise.resolve({ id: testTransactionId.toString() }) 
      });
      const data = await getResponse.json();
      
      expect(data.transaction.category_id).toBe(transportCategoryId);
      expect(data.transaction.category_name).toBe('Transport');
    });

    it('clears category when set to null', async () => {
      // First set a category
      const db = getDatabase();
      db.prepare('UPDATE transactions SET category_id = ? WHERE id = ?').run(dagligvarerCategoryId, testTransactionId);
      
      const request = createRequest(
        `http://localhost:3000/api/transactions/${testTransactionId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ category_id: null })
        }
      );
      
      const response = await patchTransaction(request, { 
        params: Promise.resolve({ id: testTransactionId.toString() }) 
      });
      const data = await response.json();
      
      expect(response.status).toBe(200);
      expect(data.transaction.category_id).toBeNull();
      expect(data.transaction.subcategory_id).toBeNull();
    });

    it('returns 404 for non-existent transaction', async () => {
      const request = createRequest(
        'http://localhost:3000/api/transactions/99999',
        {
          method: 'PATCH',
          body: JSON.stringify({ category_id: dagligvarerCategoryId })
        }
      );
      
      const response = await patchTransaction(request, { 
        params: Promise.resolve({ id: '99999' }) 
      });
      
      expect(response.status).toBe(404);
    });

    it('returns 400 for non-existent category', async () => {
      const request = createRequest(
        `http://localhost:3000/api/transactions/${testTransactionId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ category_id: 99999 })
        }
      );
      
      const response = await patchTransaction(request, { 
        params: Promise.resolve({ id: testTransactionId.toString() }) 
      });
      
      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain('Category not found');
    });

    it('returns 400 for non-existent subcategory', async () => {
      const request = createRequest(
        `http://localhost:3000/api/transactions/${testTransactionId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ 
            category_id: dagligvarerCategoryId,
            subcategory_id: 99999 
          })
        }
      );
      
      const response = await patchTransaction(request, { 
        params: Promise.resolve({ id: testTransactionId.toString() }) 
      });
      
      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain('Subcategory not found');
    });

    it('returns 400 for empty request body', async () => {
      const request = createRequest(
        `http://localhost:3000/api/transactions/${testTransactionId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({})
        }
      );
      
      const response = await patchTransaction(request, { 
        params: Promise.resolve({ id: testTransactionId.toString() }) 
      });
      
      expect(response.status).toBe(400);
      const data = await response.json();
      expect(data.error).toContain('No valid fields');
    });
  });
});



