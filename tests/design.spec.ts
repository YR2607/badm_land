import { test, expect } from '@playwright/test';

// The home cover is the only place set in capitals; everywhere else headings stay calm.
const paths = ['about', 'services', 'gyms', 'gallery', 'contact', 'schedule', 'badminton-copii', 'inchiriere-teren'];

for (const path of paths) {
  test(`/${path}: headings follow the type scale`, async ({ page }) => {
    await page.goto(`/ru/${path}`);
    await expect(page.locator('h1')).toBeVisible();
    await page.waitForTimeout(1500);
    const loud = await page.evaluate(() => [...document.querySelectorAll('h1,h2,h3,h4,main p')]
      .filter((el) => (el as HTMLElement).offsetParent)
      .filter((el) => {
        const s = getComputedStyle(el);
        const max = el.tagName === 'H1' ? 56 : el.tagName === 'P' ? 22 : 44;
        return s.textTransform === 'uppercase' || parseFloat(s.fontSize) > max;
      }).map((el) => `${el.tagName} ${getComputedStyle(el).fontSize} ${el.textContent?.slice(0, 40)}`));
    expect(loud).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
}

for (const [path, media] of [['', '.court-hero video'], ['about', '.inner-cover img'], ['badminton-copii', '.inner-cover img'], ['gyms/club-sportiv-altius', '.inner-cover img']]) {
  test(`/${path}: the cover picture is not hidden under the header`, async ({ page }) => {
    await page.goto(`/ru/${path}`);
    const header = (await page.locator('header').first().boundingBox())!;
    await expect(page.locator(media)).toBeVisible();
    const box = (await page.locator(media).boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(header.y + header.height - 1);
  });
}

test('News opens at the top, with its cover in view', async ({ page }) => {
  await page.goto('/ru/blog');
  await expect(page.locator('h1')).toBeVisible();
  await page.waitForTimeout(1500);
  expect(await page.evaluate(() => scrollY)).toBe(0);
});

test('the header over inner pages is clean white, not a grey see-through', async ({ page }) => {
  await page.goto('/ru/services');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('header').first()).toHaveCSS('background-color', 'rgb(255, 255, 255)');
});

test('home sections share the same left edge', async ({ page }) => {
  await page.goto('/ru');
  const left = (await page.locator('.strip h2').first().boundingBox())!.x;
  await page.locator('#business-news').scrollIntoViewIfNeeded();
  for (const block of [page.locator('#business-news > div'), page.locator('footer > div').first()]) {
    await expect(block).toBeAttached();
    expect(Math.abs((await block.boundingBox())!.x - left)).toBeLessThanOrEqual(1);
  }
});
