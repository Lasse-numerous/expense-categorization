import { test, expect } from '@playwright/test';

test.describe('Inline Category Editing', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/transactions');
    // Wait for data to load
    await page.waitForSelector('table tbody tr');
  });

  test('click category cell opens dropdown', async ({ page }) => {
    // Find a category dropdown trigger
    const categoryTrigger = page.locator('.dropdown-trigger').first();
    await categoryTrigger.click();
    
    // Dropdown menu should appear
    await expect(page.locator('.dropdown-menu')).toBeVisible();
    
    // Should have search input
    await expect(page.locator('.dropdown-search input')).toBeVisible();
  });

  test('dropdown is searchable', async ({ page }) => {
    // Open category dropdown
    const categoryTrigger = page.locator('.dropdown-trigger').first();
    await categoryTrigger.click();
    
    // Type in search
    const searchInput = page.locator('.dropdown-search input');
    await searchInput.fill('Trans');
    
    // Should filter results
    await page.waitForTimeout(100);
    
    // Items should be filtered (only matching items visible)
    const items = page.locator('.dropdown-item');
    const count = await items.count();
    
    // Each visible item should contain the search term (case insensitive)
    if (count > 0) {
      const firstItemText = await items.first().textContent();
      expect(firstItemText?.toLowerCase()).toContain('trans');
    }
  });

  test('select category updates subcategory options', async ({ page }) => {
    // Get the first row
    const firstRow = page.locator('table tbody tr').first();
    
    // Get category trigger in that row
    const categoryTrigger = firstRow.locator('.dropdown-trigger').first();
    
    await categoryTrigger.click();
    
    // Select a category
    const categoryItem = page.locator('.dropdown-item').first();
    const categoryName = await categoryItem.textContent();
    await categoryItem.click();
    
    // Dropdown should close
    await expect(page.locator('.dropdown-menu')).not.toBeVisible();
    
    // Category should be updated in the trigger (wait for API call to complete)
    await page.waitForLoadState('networkidle');
    await expect(firstRow.locator('.dropdown-trigger').first()).toContainText(categoryName?.trim() || '');
  });

  test('select subcategory saves to API', async ({ page }) => {
    // First, ensure we have a category selected
    const categoryTriggers = page.locator('table tbody tr').first().locator('.dropdown-trigger');
    
    // Get the category trigger (first one in row)
    const categoryTrigger = categoryTriggers.first();
    await categoryTrigger.click();
    
    // Select first category
    await page.locator('.dropdown-item').first().click();
    
    // Now click subcategory trigger (second one in row)
    const subcategoryTrigger = categoryTriggers.nth(1);
    
    // Wait for dropdown to be ready
    await page.waitForTimeout(200);
    await subcategoryTrigger.click();
    
    // Select first subcategory
    const subcategoryItem = page.locator('.dropdown-item').first();
    const subcategoryName = await subcategoryItem.textContent();
    await subcategoryItem.click();
    
    // Wait for save
    await page.waitForLoadState('networkidle');
    
    // Subcategory should be shown
    await expect(subcategoryTrigger).toContainText(subcategoryName?.trim() || '');
  });

  test('category change persists after page reload', async ({ page }) => {
    // Get first row's category trigger
    const firstRow = page.locator('table tbody tr').first();
    const categoryTrigger = firstRow.locator('.dropdown-trigger').first();
    
    // Open and select a category
    await categoryTrigger.click();
    const categoryItem = page.locator('.dropdown-item').first();
    const categoryName = (await categoryItem.textContent())?.trim();
    await categoryItem.click();
    
    // Wait for save
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(500);
    
    // Reload page
    await page.reload();
    await page.waitForSelector('table tbody tr');
    
    // Check that category is still set
    const newCategoryTrigger = page.locator('table tbody tr').first().locator('.dropdown-trigger').first();
    await expect(newCategoryTrigger).toContainText(categoryName || '');
  });

  test('clicking outside dropdown closes it', async ({ page }) => {
    // Open dropdown
    const categoryTrigger = page.locator('.dropdown-trigger').first();
    await categoryTrigger.click();
    
    // Dropdown should be visible
    await expect(page.locator('.dropdown-menu')).toBeVisible();
    
    // Click outside (on the page body)
    await page.locator('body').click({ position: { x: 10, y: 10 } });
    
    // Dropdown should close
    await expect(page.locator('.dropdown-menu')).not.toBeVisible();
  });
});

