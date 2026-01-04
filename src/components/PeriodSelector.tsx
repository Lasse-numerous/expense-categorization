'use client';

import { useEffect, useState } from 'react';
import { fetchYears, MONTH_NAMES } from '@/lib/api';
import type { YearInfo } from '@/lib/types';

interface PeriodSelectorProps {
  selectedYear: number | null;
  selectedMonth: number | null;
  onYearChange: (year: number) => void;
  onMonthChange: (month: number | null) => void;
}

export function PeriodSelector({
  selectedYear,
  selectedMonth,
  onYearChange,
  onMonthChange,
}: PeriodSelectorProps) {
  const [years, setYears] = useState<YearInfo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadYears();
  }, []);

  async function loadYears() {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchYears();
      setYears(data.years);

      // Auto-select first year if none selected
      if (data.years.length > 0 && selectedYear === null) {
        onYearChange(data.years[0].year);
      }
    } catch (err) {
      setError('Failed to load years');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }

  if (loading) {
    return (
      <div className="card p-4">
        <div className="flex items-center justify-center">
          <div className="spinner" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="card p-4 text-center text-[var(--color-warning)]">
        {error}
      </div>
    );
  }

  if (years.length === 0) {
    return (
      <div className="card p-4 text-center text-[var(--color-text-muted)]">
        No transaction data available
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      {/* Year tabs */}
      <div className="flex gap-1 p-2 border-b border-[var(--color-border)] bg-[var(--color-surface-alt)]">
        {years.map((yearInfo) => (
          <button
            key={yearInfo.year}
            onClick={() => onYearChange(yearInfo.year)}
            className={`tab ${selectedYear === yearInfo.year ? 'active' : ''}`}
          >
            {yearInfo.year}
            <span className="ml-1.5 text-xs text-[var(--color-text-muted)]">
              ({yearInfo.count})
            </span>
          </button>
        ))}
      </div>

      {/* Month pills */}
      <div className="p-3 flex gap-2 overflow-x-auto">
        <button
          onClick={() => onMonthChange(null)}
          className={`pill ${selectedMonth === null ? 'active' : ''}`}
        >
          All
        </button>
        {MONTH_NAMES.map((name, index) => (
          <button
            key={index}
            onClick={() => onMonthChange(index + 1)}
            className={`pill ${selectedMonth === index + 1 ? 'active' : ''}`}
          >
            {name.slice(0, 3)}
          </button>
        ))}
      </div>
    </div>
  );
}

