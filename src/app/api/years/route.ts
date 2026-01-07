import { NextResponse } from 'next/server';
import { getDatabase } from '@/lib/db';

/**
 * Year with transaction count for the year selector.
 */
export interface YearInfo {
  year: number;
  count: number;
}

/**
 * GET /api/years
 * 
 * Returns list of years that have transaction data, sorted descending.
 * 
 * Response:
 * ```json
 * {
 *   "years": [
 *     { "year": 2026, "count": 50 },
 *     { "year": 2025, "count": 217 }
 *   ]
 * }
 * ```
 */
export async function GET() {
  try {
    const db = getDatabase();
    
    // Get distinct years with transaction counts
    const years = db.prepare(`
      SELECT 
        CAST(strftime('%Y', date) AS INTEGER) as year,
        COUNT(*) as count
      FROM transactions
      GROUP BY strftime('%Y', date)
      ORDER BY year DESC
    `).all() as YearInfo[];
    
    return NextResponse.json({ years });
  } catch (error) {
    console.error('Error fetching years:', error);
    return NextResponse.json(
      { error: 'Failed to fetch years' },
      { status: 500 }
    );
  }
}



