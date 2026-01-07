'use client';

import { useState, useRef, useEffect } from 'react';
import type { CategoryWithSubcategories, Subcategory } from '@/lib/types';

interface CategoryDropdownProps {
  categories: CategoryWithSubcategories[];
  selectedCategoryId: number | null;
  selectedSubcategoryId: number | null;
  onSelect: (categoryId: number | null, subcategoryId: number | null) => void;
  type: 'category' | 'subcategory';
  disabled?: boolean;
}

export function CategoryDropdown({
  categories,
  selectedCategoryId,
  selectedSubcategoryId,
  onSelect,
  type,
  disabled = false,
}: CategoryDropdownProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Close dropdown on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setSearch('');
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus search input when dropdown opens
  useEffect(() => {
    if (isOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [isOpen]);

  // Get current display value
  function getDisplayValue(): string {
    if (type === 'category') {
      if (selectedCategoryId === null) return '[Assign]';
      const category = categories.find((c) => c.id === selectedCategoryId);
      return category?.name || '[Assign]';
    } else {
      if (selectedCategoryId === null) return '—';
      if (selectedSubcategoryId === null) return '—';
      const category = categories.find((c) => c.id === selectedCategoryId);
      const subcategory = category?.subcategories.find((s) => s.id === selectedSubcategoryId);
      return subcategory?.name || '—';
    }
  }

  // Get items to display
  function getItems(): { id: number; name: string; parentId?: number }[] {
    const searchLower = search.toLowerCase();

    if (type === 'category') {
      return categories
        .filter((c) => c.name.toLowerCase().includes(searchLower))
        .map((c) => ({ id: c.id, name: c.name }));
    } else {
      // Show subcategories for selected category
      const category = categories.find((c) => c.id === selectedCategoryId);
      if (!category) return [];

      return category.subcategories
        .filter((s) => s.name.toLowerCase().includes(searchLower))
        .map((s) => ({ id: s.id, name: s.name, parentId: category.id }));
    }
  }

  function handleSelect(item: { id: number; name: string; parentId?: number }) {
    if (type === 'category') {
      // When selecting category, clear subcategory
      onSelect(item.id, null);
    } else {
      // When selecting subcategory, keep current category
      onSelect(selectedCategoryId, item.id);
    }
    setIsOpen(false);
    setSearch('');
  }

  const displayValue = getDisplayValue();
  const isPlaceholder = displayValue === '[Assign]' || displayValue === '—';
  const items = getItems();
  const selectedId = type === 'category' ? selectedCategoryId : selectedSubcategoryId;

  // Disable subcategory dropdown if no category selected
  const isDisabled = disabled || (type === 'subcategory' && selectedCategoryId === null);

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => !isDisabled && setIsOpen(!isOpen)}
        disabled={isDisabled}
        className={`dropdown-trigger ${isOpen ? 'open' : ''} ${isPlaceholder ? 'placeholder' : ''}`}
      >
        <span className="truncate max-w-[120px]">{displayValue}</span>
        {!isDisabled && (
          <svg
            className={`w-4 h-4 text-[var(--color-text-muted)] transition-transform ${
              isOpen ? 'rotate-180' : ''
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        )}
      </button>

      {isOpen && (
        <div className="dropdown-menu">
          <div className="dropdown-search">
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${type}...`}
              className="focus-ring"
            />
          </div>

          <div className="py-1">
            {items.length === 0 ? (
              <div className="px-3 py-2 text-sm text-[var(--color-text-muted)]">
                No {type === 'category' ? 'categories' : 'subcategories'} found
              </div>
            ) : (
              items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelect(item)}
                  className={`dropdown-item ${selectedId === item.id ? 'selected' : ''}`}
                >
                  {selectedId === item.id && (
                    <svg
                      className="w-4 h-4 text-[var(--color-primary)]"
                      fill="none"
                      stroke="currentColor"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M5 13l4 4L19 7"
                      />
                    </svg>
                  )}
                  <span className={selectedId !== item.id ? 'ml-6' : ''}>{item.name}</span>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}



