import { test, expect } from '@playwright/test'

test.describe('writing flow', () => {
  test('editor accepts input and shows word count', async ({ page }) => {
    await page.goto('/')
    const editor = page.locator('.ProseMirror')
    await editor.click()
    await editor.type('The lighthouse keeper stood at the edge of the world.')
    await expect(page.getByText(/\d+ words/)).toBeVisible()
  })

  test('highlighting text shows popover menu', async ({ page }) => {
    await page.goto('/')
    const editor = page.locator('.ProseMirror')
    await editor.click()
    await editor.type('The lighthouse keeper stood at the edge of the world.')
    // Select all text
    await page.keyboard.press('Control+A')
    await expect(page.getByText('Find echoes')).toBeVisible()
    await expect(page.getByText('Expand')).toBeVisible()
    await expect(page.getByText('Explore theme')).toBeVisible()
  })

  test('right panel has Throughlines header and Refresh button', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByText('Throughlines')).toBeVisible()
    await expect(page.getByText('↻ Refresh')).toBeVisible()
  })
})
