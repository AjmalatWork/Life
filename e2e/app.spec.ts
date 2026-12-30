import { expect, test, type Page } from '@playwright/test'

const row = (page: Page, title: string) => page.getByRole('listitem').filter({ hasText: title })
const nav = (page: Page, name: string) =>
  page.getByRole('navigation').getByRole('link', { name })

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Today', exact: true })).toBeVisible()
})

test('Enter saves to Inbox, clears the box and keeps focus', async ({ page }) => {
  const box = page.getByLabel('Add to Inbox')
  await box.fill('First thing')
  await box.press('Enter')
  await expect(box).toHaveValue('')
  await expect(box).toBeFocused()
  await page.keyboard.type('Second thing')
  await page.getByRole('button', { name: 'Save' }).click()
  await expect(box).toBeFocused()
  await nav(page, 'Inbox').click()
  await expect(page.getByRole('listitem').first()).toContainText('Second thing')
  await expect(row(page, 'First thing')).toBeVisible()
})

test('a full day asks what to swap out, and undo reverses it', async ({ page }) => {
  await nav(page, 'Inbox').click()
  await page.getByRole('button', { name: 'Move to today: Fix the bike brake' }).click()
  const dialog = page.getByRole('dialog', { name: 'Today is full' })
  await dialog.getByRole('button', { name: 'Pay the electricity bill' }).click()
  await expect(row(page, 'Pay the electricity bill')).toBeVisible()
  await expect(row(page, 'Fix the bike brake')).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(row(page, 'Fix the bike brake')).toBeVisible()
  await expect(row(page, 'Pay the electricity bill')).toHaveCount(0)
})

test('Keep today uses the same swap flow', async ({ page }) => {
  await row(page, 'Return library books').getByRole('button', { name: 'Keep today' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Reply to Sam' }).click()
  await expect(page.getByText('From', { exact: false })).toHaveCount(1)
  await expect(row(page, 'Reply to Sam')).toHaveCount(0)
})

test('ticking off several tasks keeps an Undo for each', async ({ page }) => {
  await page.getByRole('checkbox', { name: 'Done: Book the train' }).click()
  await page.getByRole('checkbox', { name: 'Done: Reply to Sam' }).click()
  await expect(page.getByRole('button', { name: 'Undo' })).toHaveCount(2)
  await page.getByRole('button', { name: 'Undo' }).first().click()
  await expect(page.getByRole('checkbox', { name: 'Done: Book the train' })).not.toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Done: Reply to Sam' })).toBeChecked()
})

test('deleting offers undo, which expires after 5 seconds', async ({ page }) => {
  await page.getByRole('button', { name: 'Book the train home' }).click()
  await page.getByRole('button', { name: 'Delete' }).click()
  await expect(row(page, 'Book the train')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Undo' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Undo' })).toHaveCount(0, { timeout: 7000 })
})

test('a tile logs with one tap, undoes, and can be corrected', async ({ page }) => {
  await nav(page, 'Last time').click()
  const tile = row(page, 'Date night')
  await expect(tile).toContainText('12 days ago')
  await tile.getByRole('button', { name: /^Date night/ }).click()
  await expect(tile).toContainText('Today')
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(tile).toContainText('12 days ago')

  await tile.getByRole('button', { name: 'Edit Date night' }).click()
  const date = page.getByLabel('Last done')
  const day = new Date((await date.inputValue()) + 'T00:00:00Z')
  day.setUTCDate(day.getUTCDate() + 2)
  await date.fill(day.toISOString().slice(0, 10))
  await page.getByRole('button', { name: 'Save', exact: true }).last().click()
  await expect(tile).toContainText('10 days ago')
})

test('tiles can be added, reordered and deleted', async ({ page }) => {
  await nav(page, 'Last time').click()
  await page.getByRole('button', { name: 'Add tile' }).click()
  await page.getByLabel('Name').fill('Watered plants')
  await page.getByLabel('Name').press('Enter')
  await expect(row(page, 'Watered plants')).toContainText('Never')
  await page.getByRole('button', { name: 'Reorder' }).click()
  await page.getByRole('button', { name: 'Move Watered plants up' }).click()
  await expect(page.getByRole('listitem').last()).toContainText('Side project')
  await page.getByRole('button', { name: 'Finish' }).click()
  await page.getByRole('button', { name: 'Edit Watered plants' }).click()
  await page.getByRole('button', { name: 'Delete tile' }).click()
  await expect(row(page, 'Watered plants')).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(row(page, 'Watered plants')).toBeVisible()
})

test('shortcuts work, and are ignored while typing', async ({ page, isMobile }) => {
  test.skip(isMobile)
  await page.keyboard.press('4')
  await expect(page.getByRole('heading', { name: 'Last time' })).toBeVisible()
  await page.keyboard.press('n')
  const box = page.getByLabel('Add to Inbox')
  await expect(box).toBeFocused()
  await expect(box).toHaveValue('')
  await page.keyboard.type('n1')
  await expect(box).toHaveValue('n1')
  await expect(page.getByRole('heading', { name: 'Last time' })).toBeVisible()
})

test('capture stays visible in a keyboard-sized viewport', async ({ page, isMobile }) => {
  test.skip(!isMobile)
  await page.setViewportSize({ width: 412, height: 420 })
  await expect(page.getByLabel('Add to Inbox')).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('navigation')).toBeHidden()
})

test.describe('midnight', () => {
  test('rolls over with the app left open, and after days asleep', async ({ page }) => {
    await page.clock.install({ time: new Date(2026, 11, 31, 23, 58) })
    await page.goto('/')
    await expect(row(page, 'Finish the slides')).toHaveCount(0)
    await page.clock.runFor('03:00')
    await expect(row(page, 'Finish the slides')).toBeVisible()
    await expect(row(page, 'Finish the slides').getByRole('button', { name: 'Drop' })).toHaveCount(0)
    await expect(row(page, 'Book the train').getByRole('button', { name: 'Keep today' })).toBeVisible()

    await page.clock.setFixedTime(new Date(2027, 0, 9, 8))
    await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
    await expect(page.getByText('Nothing planned for today.')).toBeVisible()
    await expect(row(page, 'Finish the slides').getByRole('button', { name: 'Keep today' })).toBeVisible()
  })
})
