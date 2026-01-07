import { NextResponse } from 'next/server';
import { getDatabase, type Category, type Subcategory } from '@/lib/db';

/**
 * Category with nested subcategories for API response.
 */
export interface CategoryWithSubcategories extends Category {
  subcategories: Subcategory[];
}

/**
 * GET /api/categories
 * 
 * Returns all categories with their subcategories.
 * 
 * Response:
 * ```json
 * {
 *   "categories": [
 *     {
 *       "id": 1,
 *       "name": "Food",
 *       "created_at": "2025-01-04T...",
 *       "subcategories": [
 *         { "id": 1, "name": "Groceries", "category_id": 1, "created_at": "..." },
 *         { "id": 2, "name": "Restaurants", "category_id": 1, "created_at": "..." }
 *       ]
 *     }
 *   ]
 * }
 * ```
 */
export async function GET() {
  try {
    const db = getDatabase();
    
    // Get all categories
    const categories = db.prepare('SELECT * FROM categories ORDER BY name').all() as Category[];
    
    // Get subcategories for each category
    const categoriesWithSubs: CategoryWithSubcategories[] = categories.map(category => ({
      ...category,
      subcategories: db.prepare(
        'SELECT * FROM subcategories WHERE category_id = ? ORDER BY name'
      ).all(category.id) as Subcategory[]
    }));
    
    return NextResponse.json({ categories: categoriesWithSubs });
  } catch (error) {
    console.error('Error fetching categories:', error);
    return NextResponse.json(
      { error: 'Failed to fetch categories' },
      { status: 500 }
    );
  }
}



