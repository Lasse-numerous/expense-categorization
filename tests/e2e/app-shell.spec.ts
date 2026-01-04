import { test, expect } from '@playwright/test';

test.describe('App Shell', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('app loads without errors', async ({ page }) => {
    // Should redirect to /transactions
    await expect(page).toHaveURL(/\/transactions/);
    
    // No console errors (check for major issues)
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    
    await page.waitForLoadState('networkidle');
    expect(errors).toHaveLength(0);
  });

  test('header and tabs are visible', async ({ page }) => {
    // Header with app title
    await expect(page.getByText('Expense Tracker')).toBeVisible();
    
    // All tabs should be visible
    await expect(page.getByRole('link', { name: 'Transactions' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Summary' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Upload' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Accounts' })).toBeVisible();
  });

  test('clicking disabled tabs shows placeholder message', async ({ page }) => {
    // Disabled tabs should not be links, just buttons
    const summaryTab = page.getByRole('button', { name: 'Summary' });
    await expect(summaryTab).toBeDisabled();
    
    // Navigate directly to placeholder pages to verify they show placeholder content
    await page.goto('/summary');
    await expect(page.getByRole('heading', { name: 'Summary' })).toBeVisible();
    // Check for placeholder paragraph
    await expect(page.locator('main p')).toBeVisible();
    
    await page.goto('/upload');
    await expect(page.getByRole('heading', { name: 'Upload CSV' })).toBeVisible();
    await expect(page.locator('main p')).toBeVisible();
    
    await page.goto('/accounts');
    await expect(page.getByRole('heading', { name: 'Accounts' })).toBeVisible();
    await expect(page.locator('main p')).toBeVisible();
  });

  test('transactions tab is active and clickable', async ({ page }) => {
    const transactionsTab = page.getByRole('link', { name: 'Transactions' });
    
    // Tab should be active (has 'active' class)
    await expect(transactionsTab).toHaveClass(/active/);
    
    // Clicking it should keep us on transactions
    await transactionsTab.click();
    await expect(page).toHaveURL(/\/transactions/);
  });
});

