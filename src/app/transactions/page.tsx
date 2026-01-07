'use client';

import { useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { PeriodSelector } from '@/components/PeriodSelector';
import { TransactionList } from '@/components/TransactionList';

export default function TransactionsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Parse URL params
  const yearParam = searchParams.get('year');
  const monthParam = searchParams.get('month');

  const [selectedYear, setSelectedYear] = useState<number | null>(
    yearParam ? parseInt(yearParam, 10) : null
  );
  const [selectedMonth, setSelectedMonth] = useState<number | null>(
    monthParam ? parseInt(monthParam, 10) : null
  );

  function updateUrl(year: number | null, month: number | null) {
    const params = new URLSearchParams();
    if (year) params.set('year', year.toString());
    if (month) params.set('month', month.toString());
    const queryString = params.toString();
    router.push(`/transactions${queryString ? '?' + queryString : ''}`);
  }

  function handleYearChange(year: number) {
    setSelectedYear(year);
    setSelectedMonth(null); // Reset month when year changes
    updateUrl(year, null);
  }

  function handleMonthChange(month: number | null) {
    setSelectedMonth(month);
    updateUrl(selectedYear, month);
  }

  return (
    <div className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6">
      <PeriodSelector
        selectedYear={selectedYear}
        selectedMonth={selectedMonth}
        onYearChange={handleYearChange}
        onMonthChange={handleMonthChange}
      />

      <TransactionList year={selectedYear} month={selectedMonth} />
    </div>
  );
}



