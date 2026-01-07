import { NextRequest, NextResponse } from 'next/server';
import { getDatabase, type Transaction } from '@/lib/db';

/**
 * Request body for PATCH /api/transactions/[id]
 */
interface UpdateTransactionBody {
  category_id?: number | null;
  subcategory_id?: number | null;
}

/**
 * Extended transaction with category and subcategory names.
 */
interface TransactionWithCategories extends Transaction {
  category_name: string | null;
  subcategory_name: string | null;
}

/**
 * PATCH /api/transactions/[id]
 * 
 * Updates a transaction's category and/or subcategory.
 * 
 * Request Body:
 * ```json
 * {
 *   "category_id": 1,
 *   "subcategory_id": 2
 * }
 * ```
 * 
 * To clear a category or subcategory, pass null:
 * ```json
 * {
 *   "category_id": null,
 *   "subcategory_id": null
 * }
 * ```
 * 
 * Response: Updated transaction with category names
 */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idParam } = await params;
    const id = parseInt(idParam, 10);
    
    if (isNaN(id)) {
      return NextResponse.json(
        { error: 'Invalid transaction ID' },
        { status: 400 }
      );
    }
    
    const db = getDatabase();
    
    // Check if transaction exists
    const existing = db.prepare('SELECT id FROM transactions WHERE id = ?').get(id);
    if (!existing) {
      return NextResponse.json(
        { error: 'Transaction not found' },
        { status: 404 }
      );
    }
    
    // Parse request body
    const body: UpdateTransactionBody = await request.json();
    
    // Build update query
    const updates: string[] = [];
    const values: (number | null)[] = [];
    
    if ('category_id' in body) {
      // Validate category exists if not null
      if (body.category_id !== null) {
        const category = db.prepare('SELECT id FROM categories WHERE id = ?').get(body.category_id);
        if (!category) {
          return NextResponse.json(
            { error: 'Category not found' },
            { status: 400 }
          );
        }
      }
      updates.push('category_id = ?');
      values.push(body.category_id ?? null);
      
      // If category is being cleared, also clear subcategory
      if (body.category_id === null && !('subcategory_id' in body)) {
        updates.push('subcategory_id = ?');
        values.push(null);
      }
    }
    
    if ('subcategory_id' in body) {
      // Validate subcategory exists and belongs to the right category if not null
      if (body.subcategory_id !== null) {
        const subcategory = db.prepare(
          'SELECT id, category_id FROM subcategories WHERE id = ?'
        ).get(body.subcategory_id) as { id: number; category_id: number } | undefined;
        
        if (!subcategory) {
          return NextResponse.json(
            { error: 'Subcategory not found' },
            { status: 400 }
          );
        }
        
        // Verify subcategory belongs to the specified category (if provided) or the existing one
        const expectedCategoryId = 'category_id' in body ? body.category_id : null;
        if (expectedCategoryId !== null && subcategory.category_id !== expectedCategoryId) {
          return NextResponse.json(
            { error: 'Subcategory does not belong to the specified category' },
            { status: 400 }
          );
        }
        
        // If no category_id in body, ensure the existing transaction's category matches
        if (expectedCategoryId === null) {
          const txn = db.prepare('SELECT category_id FROM transactions WHERE id = ?').get(id) as { category_id: number | null };
          if (txn.category_id !== subcategory.category_id) {
            // Automatically update category to match subcategory's parent
            updates.push('category_id = ?');
            values.push(subcategory.category_id);
          }
        }
      }
      updates.push('subcategory_id = ?');
      values.push(body.subcategory_id ?? null);
    }
    
    if (updates.length === 0) {
      return NextResponse.json(
        { error: 'No valid fields to update' },
        { status: 400 }
      );
    }
    
    // Execute update
    values.push(id);
    db.prepare(`UPDATE transactions SET ${updates.join(', ')} WHERE id = ?`).run(...values);
    
    // Fetch updated transaction with category names
    const updated = db.prepare(`
      SELECT 
        t.*,
        c.name as category_name,
        s.name as subcategory_name
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      LEFT JOIN subcategories s ON t.subcategory_id = s.id
      WHERE t.id = ?
    `).get(id) as TransactionWithCategories;
    
    return NextResponse.json({ transaction: updated });
  } catch (error) {
    console.error('Error updating transaction:', error);
    
    if (error instanceof SyntaxError) {
      return NextResponse.json(
        { error: 'Invalid JSON in request body' },
        { status: 400 }
      );
    }
    
    return NextResponse.json(
      { error: 'Failed to update transaction' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/transactions/[id]
 * 
 * Returns a single transaction by ID.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: idParam } = await params;
    const id = parseInt(idParam, 10);
    
    if (isNaN(id)) {
      return NextResponse.json(
        { error: 'Invalid transaction ID' },
        { status: 400 }
      );
    }
    
    const db = getDatabase();
    
    const transaction = db.prepare(`
      SELECT 
        t.*,
        c.name as category_name,
        s.name as subcategory_name
      FROM transactions t
      LEFT JOIN categories c ON t.category_id = c.id
      LEFT JOIN subcategories s ON t.subcategory_id = s.id
      WHERE t.id = ?
    `).get(id) as TransactionWithCategories | undefined;
    
    if (!transaction) {
      return NextResponse.json(
        { error: 'Transaction not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json({ transaction });
  } catch (error) {
    console.error('Error fetching transaction:', error);
    return NextResponse.json(
      { error: 'Failed to fetch transaction' },
      { status: 500 }
    );
  }
}



