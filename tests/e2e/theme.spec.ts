import { test, expect } from '@playwright/test'

test.describe('theme switcher', () => {
  test('clicking theme dots changes data-theme on html element', async ({ page }) => {
    await page.goto('/')
    // Default is ivory
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'ivory')
    // Click the second dot (mist)
    const dots = page.locator('[title="Cool Mist"]')
    await dots.click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'mist')
    // Click third dot (dusk)
    await page.locator('[title="Midnight Dusk"]').click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dusk')
  })

  test('theme persists across page reload', async ({ page }) => {
    await page.goto('/')
    await page.locator('[title="Cool Mist"]').click()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'mist')
    await page.reload()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'mist')
  })
})
