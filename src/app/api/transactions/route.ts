import { NextRequest, NextResponse } from 'next/server';
import { getDatabase, type Transaction } from '@/lib/db';

/**
 * Extended transaction with category and subcategory names for display.
 */
export interface TransactionWithCategories extends Transaction {
  category_name: string | null;
  subcategory_name: string | null;
}

/**
 * GET /api/transactions
 * 
 * Returns transactions with optional filtering by year and month.
 * 
 * Query Parameters:
 * - year (optional): Filter by year (e.g., 2025)
 * - month (optional): Filter by month (1-12). Requires year to be set.
 * 
 * Response:
 * ```json
 * {
 *   "transactions": [
 *     {
 *       "id": 1,
 *       "account_id": 1,
 *       "date": "2025-01-15",
 *       "description": "Supermarket",
 *       "amount": -150.00,
 *       "balance": 4850.00,
 *       "status": "Udført",
 *       "reconciled": true,
 *       "category_id": 1,
 *       "subcategory_id": 2,
 *       "category_name": "Dagligvarer",
 *       "subcategory_name": "Supermarked",
 *       "created_at": "2025-01-04T..."
 *     }
 *   ],
 *   "total": -1500.00,
 *   "count": 10
 * }
 * ```
 */
export async function GET(request: NextRequest) {
  try {
    const db = getDatabase();
    const searchParams = request.nextUrl.searchParams;
    
    // Parse query parameters
    const yearParam = searchParams.get('year');
    const monthParam = searchParams.get('month');
    
    const year = yearParam ? parseInt(yearParam, 10) : null;
    const month = monthParam ? parseInt(monthParam, 10) : null;
    
    // Validate parameters
    if (year !== null && isNaN(year)) {
      return NextResponse.json(
        { error: 'Invalid year parameter' },
        { status: 400 }
      );
    }
    
    if (month !== null) {
      if (isNaN(month) || month < 1 || month > 12) {
        return NextResponse.json(
          { error: 'Invalid month parameter (must be 1-12)' },
          { status: 400 }
        );
      }
      if (year === null) {
        return NextResponse.json(
          { error: 'Month filter requires year parameter' },
          { status: 400 }
        );
      }
    }
    
    // Build query with optional filters
    let query = `
      SELECT 
        t.*,
        c.name as category_name,
        s.name as subcategory_name
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      LEFT JOIN subcategories s ON t.subcategory_id = s.id
    `;
    
    const conditions: string[] = [];
    const params: (string | number)[] = [];
    
    if (year !== null) {
      conditions.push("strftime('%Y', t.date) = ?");
      params.push(year.toString());
      
      if (month !== null) {
        conditions.push("strftime('%m', t.date) = ?");
        params.push(month.toString().padStart(2, '0'));
      }
    }
    
    if (conditions.length > 0) {
      query += ' WHERE ' + conditions.join(' AND ');
    }
    
    query += ' ORDER BY t.date DESC, t.id DESC';
    
    // Execute query
    const transactions = db.prepare(query).all(...params) as TransactionWithCategories[];
    
    // Calculate total
    const total = transactions.reduce((sum, t) => sum + t.amount, 0);
    
    return NextResponse.json({
      transactions,
      total: Math.round(total * 100) / 100, // Round to 2 decimal places
      count: transactions.length
    });
  } catch (error) {
    console.error('Error fetching transactions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch transactions' },
      { status: 500 }
    );
  }
}



