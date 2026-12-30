import { chromium, devices } from 'playwright'
import { mkdir } from 'node:fs/promises'

const base = process.env.SITE_URL || 'http://127.0.0.1:4173/'
await mkdir('docs/screenshots', { recursive: true })
const browser = await chromium.launch()
const errors = []
for (const mobile of [false, true]) {
  const context = await browser.newContext(mobile ? { ...devices['iPhone 13'], viewport: { width: 390, height: 844 } } : { viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 })
  const page = await context.newPage()
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(base, { waitUntil: 'networkidle' })
  await page.evaluate(() => document.fonts.ready)
  for (let y = 0; y < await page.evaluate(() => document.body.scrollHeight); y += 650) { await page.evaluate(y => window.scrollTo(0, y), y); await page.waitForTimeout(70) }
  await page.waitForFunction(() => [...document.images].every(i => i.complete))
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.waitForTimeout(400)
  await page.screenshot({ path: `docs/screenshots/${mobile ? 'mobile' : 'desktop'}-full.png`, fullPage: true })
  await page.screenshot({ path: `docs/screenshots/${mobile ? 'mobile' : 'desktop'}-home.png` })
  if (!mobile) {
    await page.getByRole('button', { name: 'Xem Kỳ Co', exact: true }).click()
    await page.screenshot({ path: 'docs/screenshots/place-detail.png' })
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Xem bản đồ', exact: true }).click()
    await page.locator('.map-explorer').scrollIntoViewIfNeeded()
    await page.waitForTimeout(3500)
    await page.screenshot({ path: 'docs/screenshots/map.png' })
  }
  console.log(`${mobile ? 'Mobile' : 'Desktop'}: captured, horizontal overflow=${await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)}`)
  await context.close()
}
await browser.close()
if (errors.length) { console.error(errors); process.exitCode = 1 }
