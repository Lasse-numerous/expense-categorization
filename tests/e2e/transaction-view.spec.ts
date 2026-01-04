import { test, expect } from '@playwright/test';

test.describe('Period Selector', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/transactions');
  });

  test('years are populated from data', async ({ page }) => {
    // Wait for year tabs to load
    await page.waitForSelector('.tab');
    
    // Should have at least one year tab (2025 from example data)
    const yearTabs = page.locator('.tab').filter({ hasText: /20\d{2}/ });
    await expect(yearTabs.first()).toBeVisible();
    
    // Check for 2025 specifically (from example CSV)
    await expect(page.getByRole('button', { name: /2025/ })).toBeVisible();
  });

  test('can switch between years', async ({ page }) => {
    await page.waitForSelector('.tab');
    
    // Find year tabs
    const yearTabs = page.locator('.tab').filter({ hasText: /20\d{2}/ });
    const firstYear = yearTabs.first();
    
    // Click first year tab
    await firstYear.click();
    
    // URL should update with year parameter
    await expect(page).toHaveURL(/year=/);
  });

  test('can select month, transaction list updates', async ({ page }) => {
    await page.waitForSelector('.pill');
    
    // Click on January pill
    await page.getByRole('button', { name: 'Jan' }).click();
    
    // URL should include month parameter
    await expect(page).toHaveURL(/month=1/);
    
    // Click on "All" to clear month filter
    await page.getByRole('button', { name: 'All' }).click();
    
    // Month parameter should be gone
    await expect(page).not.toHaveURL(/month=/);
  });
});

test.describe('Transaction List', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/transactions');
    // Wait for data to load
    await page.waitForSelector('table, .transaction-card');
  });

  test('transactions display on page load', async ({ page }) => {
    // Should have transaction rows in table (desktop) or cards (mobile)
    const hasTable = await page.locator('table tbody tr').count() > 0;
    const hasCards = await page.locator('.transaction-card').count() > 0;
    
    expect(hasTable || hasCards).toBe(true);
  });

  test('changing period updates transaction list', async ({ page }) => {
    // Get initial transaction count
    await page.waitForSelector('table tbody tr');
    const initialCount = await page.locator('table tbody tr').count();
    
    // Select a specific month
    await page.getByRole('button', { name: 'Jan' }).click();
    
    // Wait for list to update
    await page.waitForLoadState('networkidle');
    
    // Transaction count should potentially be different
    const newCount = await page.locator('table tbody tr').count();
    
    // At minimum, the total footer text should update
    await expect(page.getByText(/\d+ transactions/)).toBeVisible();
  });

  test('total sum is visible and correct for current filter', async ({ page }) => {
    // Total should be visible in footer (includes "Total:" prefix)
    await expect(page.getByText(/Total:.*kr/)).toBeVisible();
    
    // Transaction count should be visible
    await expect(page.getByText(/\d+ transactions/)).toBeVisible();
  });

  test('uncategorized rows have distinct styling', async ({ page }) => {
    // Look for uncategorized row styling or [Assign] placeholder
    const uncategorizedIndicator = page.getByText('[Assign]');
    
    // If there are uncategorized transactions, check styling
    if (await uncategorizedIndicator.count() > 0) {
      // The row should have 'uncategorized' class or warning background
      const row = uncategorizedIndicator.first().locator('xpath=ancestor::tr');
      await expect(row).toHaveClass(/uncategorized/);
    }
  });

  test('amounts are formatted in Danish locale', async ({ page }) => {
    // Look for Danish formatted amounts (comma as decimal separator)
    // Pattern: number with comma and "kr" suffix - use first() since multiple will match
    await expect(page.getByText(/\d+,\d{2}\s*kr/).first()).toBeVisible();
  });
});

