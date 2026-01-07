'use client';

import { useState, useEffect, useCallback } from 'react';
import {
  fetchTransactions,
  fetchCategories,
  updateTransactionCategory,
  formatDanishAmount,
  formatDanishDateShort,
} from '@/lib/api';
import type { TransactionWithCategories, CategoryWithSubcategories } from '@/lib/types';
import { CategoryDropdown } from './CategoryDropdown';

interface TransactionListProps {
  year: number | null;
  month: number | null;
}

export function TransactionList({ year, month }: TransactionListProps) {
  const [transactions, setTransactions] = useState<TransactionWithCategories[]>([]);
  const [categories, setCategories] = useState<CategoryWithSubcategories[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<number | null>(null);
  const [savedId, setSavedId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    if (year === null) return;

    try {
      setLoading(true);
      setError(null);

      const [txData, catData] = await Promise.all([
        fetchTransactions(year, month ?? undefined),
        fetchCategories(),
      ]);

      setTransactions(txData.transactions);
      setTotal(txData.total);
      setCategories(catData.categories);
    } catch (err) {
      setError('Failed to load transactions');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  async function handleCategoryChange(
    transactionId: number,
    categoryId: number | null,
    subcategoryId: number | null
  ) {
    try {
      setSavingId(transactionId);
      const result = await updateTransactionCategory(transactionId, categoryId, subcategoryId);

      // Update local state
      setTransactions((prev) =>
        prev.map((t) => (t.id === transactionId ? result.transaction : t))
      );

      // Show save animation
      setSavedId(transactionId);
      setTimeout(() => setSavedId(null), 600);
    } catch (err) {
      console.error('Failed to update category:', err);
      // Could show error toast here
    } finally {
      setSavingId(null);
    }
  }

  if (loading) {
    return (
      <div className="card p-8 flex items-center justify-center">
        <div className="spinner" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="card p-8 text-center">
        <div className="text-[var(--color-warning)] mb-4">{error}</div>
        <button onClick={loadData} className="btn btn-secondary">
          Try Again
        </button>
      </div>
    );
  }

  if (transactions.length === 0) {
    return (
      <div className="card">
        <div className="empty-state">
          <div className="empty-state-icon">📊</div>
          <div className="empty-state-title">No transactions found</div>
          <div className="empty-state-text">
            {year && month
              ? 'No transactions for this period. Try selecting a different month.'
              : 'No transactions available.'}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      {/* Desktop table view */}
      <div className="table-wrapper hidden md:block">
        <table>
          <thead>
            <tr>
              <th className="w-20">Date</th>
              <th>Description</th>
              <th className="w-40">Category</th>
              <th className="w-40">Subcategory</th>
              <th className="w-28 text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((tx) => {
              const isUncategorized = tx.category_id === null;
              const isSaving = savingId === tx.id;
              const justSaved = savedId === tx.id;

              return (
                <tr
                  key={tx.id}
                  className={`${isUncategorized ? 'uncategorized' : ''} ${
                    justSaved ? 'just-saved' : ''
                  }`}
                >
                  <td className="text-[var(--color-text-secondary)] whitespace-nowrap">
                    {formatDanishDateShort(tx.date)}
                  </td>
                  <td className="max-w-[300px] truncate" title={tx.description}>
                    {tx.description}
                  </td>
                  <td>
                    {isSaving ? (
                      <div className="spinner" />
                    ) : (
                      <CategoryDropdown
                        categories={categories}
                        selectedCategoryId={tx.category_id}
                        selectedSubcategoryId={tx.subcategory_id}
                        onSelect={(catId, subId) =>
                          handleCategoryChange(tx.id, catId, subId)
                        }
                        type="category"
                      />
                    )}
                  </td>
                  <td>
                    {isSaving ? (
                      <div className="spinner" />
                    ) : (
                      <CategoryDropdown
                        categories={categories}
                        selectedCategoryId={tx.category_id}
                        selectedSubcategoryId={tx.subcategory_id}
                        onSelect={(catId, subId) =>
                          handleCategoryChange(tx.id, catId, subId)
                        }
                        type="subcategory"
                      />
                    )}
                  </td>
                  <td
                    className={`amount ${tx.amount >= 0 ? 'positive' : 'negative'}`}
                  >
                    {formatDanishAmount(tx.amount)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile card view */}
      <div className="md:hidden">
        {transactions.map((tx) => {
          const isUncategorized = tx.category_id === null;
          const isSaving = savingId === tx.id;
          const justSaved = savedId === tx.id;

          return (
            <div
              key={tx.id}
              className={`transaction-card ${isUncategorized ? 'uncategorized' : ''} ${
                justSaved ? 'just-saved' : ''
              }`}
            >
              <div className="flex justify-between items-start mb-2">
                <span className="text-sm text-[var(--color-text-secondary)]">
                  {formatDanishDateShort(tx.date)}
                </span>
                <span
                  className={`amount text-base ${
                    tx.amount >= 0 ? 'positive' : 'negative'
                  }`}
                >
                  {formatDanishAmount(tx.amount)}
                </span>
              </div>
              <div className="text-[var(--color-text)] mb-2 line-clamp-2">
                {tx.description}
              </div>
              <div className="flex gap-2 items-center">
                {isSaving ? (
                  <div className="spinner" />
                ) : (
                  <>
                    <CategoryDropdown
                      categories={categories}
                      selectedCategoryId={tx.category_id}
                      selectedSubcategoryId={tx.subcategory_id}
                      onSelect={(catId, subId) =>
                        handleCategoryChange(tx.id, catId, subId)
                      }
                      type="category"
                    />
                    <span className="text-[var(--color-text-muted)]">›</span>
                    <CategoryDropdown
                      categories={categories}
                      selectedCategoryId={tx.category_id}
                      selectedSubcategoryId={tx.subcategory_id}
                      onSelect={(catId, subId) =>
                        handleCategoryChange(tx.id, catId, subId)
                      }
                      type="subcategory"
                    />
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Total footer */}
      <div className="p-4 border-t border-[var(--color-border)] bg-[var(--color-surface-alt)]">
        <div className="flex justify-between items-center">
          <span className="text-sm font-medium text-[var(--color-text-secondary)]">
            {transactions.length} transactions
          </span>
          <span
            className={`text-lg font-semibold tabular-nums ${
              total >= 0 ? 'text-[var(--color-positive)]' : 'text-[var(--color-text)]'
            }`}
          >
            Total: {formatDanishAmount(total)}
          </span>
        </div>
      </div>
    </div>
  );
}



