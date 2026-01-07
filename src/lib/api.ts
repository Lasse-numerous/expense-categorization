/**
 * API client functions for frontend use.
 */

import type {
  TransactionsResponse,
  CategoriesResponse,
  YearsResponse,
  UpdateTransactionResponse,
} from './types';

/**
 * Fetch transactions with optional year/month filters.
 */
export async function fetchTransactions(
  year?: number,
  month?: number
): Promise<TransactionsResponse> {
  const params = new URLSearchParams();
  if (year) params.set('year', year.toString());
  if (month) params.set('month', month.toString());

  const url = `/api/transactions${params.toString() ? '?' + params.toString() : ''}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error('Failed to fetch transactions');
  }

  return response.json();
}

/**
 * Fetch all categories with subcategories.
 */
export async function fetchCategories(): Promise<CategoriesResponse> {
  const response = await fetch('/api/categories');

  if (!response.ok) {
    throw new Error('Failed to fetch categories');
  }

  return response.json();
}

/**
 * Fetch years with transaction data.
 */
export async function fetchYears(): Promise<YearsResponse> {
  const response = await fetch('/api/years');

  if (!response.ok) {
    throw new Error('Failed to fetch years');
  }

  return response.json();
}

/**
 * Update a transaction's category and/or subcategory.
 */
export async function updateTransactionCategory(
  id: number,
  categoryId: number | null,
  subcategoryId: number | null
): Promise<UpdateTransactionResponse> {
  const response = await fetch(`/api/transactions/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      category_id: categoryId,
      subcategory_id: subcategoryId,
    }),
  });

  if (!response.ok) {
    throw new Error('Failed to update transaction');
  }

  return response.json();
}

/**
 * Format amount as Danish currency (1.234,56 kr)
 */
export function formatDanishAmount(amount: number): string {
  const formatted = new Intl.NumberFormat('da-DK', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
  return `${formatted} kr`;
}

/**
 * Format date as Danish format (DD.MM.YYYY)
 */
export function formatDanishDate(dateStr: string): string {
  const date = new Date(dateStr);
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
}

/**
 * Format date as short Danish format (DD.MM)
 */
export function formatDanishDateShort(dateStr: string): string {
  const date = new Date(dateStr);
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  return `${day}.${month}`;
}

/**
 * Month names in Danish
 */
export const MONTH_NAMES = [
  'Januar',
  'Februar',
  'Marts',
  'April',
  'Maj',
  'Juni',
  'Juli',
  'August',
  'September',
  'Oktober',
  'November',
  'December',
];



