import { test, expect } from '@playwright/test';

const offer = { ru: /Первое занятие.*бесплатно/i, ro: /Prima ședință.*gratuit/i, en: /first session.*free/i };

for (const lang of ['ru', 'ro', 'en'] as const) {
  test(`${lang}: the free first session comes right after the home cover and opens booking`, async ({ page }) => {
    await page.goto(`/${lang}`);
    const band = page.locator('.court-hero + [data-first-visit]');
    await expect(band.locator('h2').first()).toHaveText(offer[lang]);
    await band.locator('[data-book]').click();
    await expect(page.locator('dialog[open]')).toBeVisible();
  });
}

test('club photos and profile links replace the social widgets', async ({ page }) => {
  const widgets: string[] = [];
  page.on('request', (r) => { if (/facebook\.net|facebook\.com|tiktok\.com/.test(r.url())) widgets.push(r.url()); });
  await page.goto('/ru');
  const social = page.locator('[data-club-social]');
  await social.scrollIntoViewIfNeeded();
  await expect(social.locator('[data-club-photos] img')).toHaveCount(5);
  await expect.poll(() => social.locator('[data-club-photos] img').evaluateAll((all) => all.every((i) => (i as HTMLImageElement).naturalWidth > 0)), { timeout: 15000 }).toBe(true);
  for (const host of ['instagram.com', 'facebook.com', 'tiktok.com', 'youtube.com']) {
    await expect(social.locator(`a[href*="${host}"]`).first()).toBeVisible();
  }
  await page.waitForTimeout(1500);
  expect(widgets).toEqual([]);
  await expect(page.locator('.fb-page,.tiktok-embed')).toHaveCount(0);
});

test('club videos play on the page and vanish cleanly when YouTube has none', async ({ page }) => {
  await page.route('**/api/youtube-videos', (r) => r.fulfill({ json: { videos: [{ id: 'abc123', title: '🏸 Final!#Altius #badminton', thumbnail: '/jump-poster.jpg', publishedAt: '2026-12-20T00:00:00Z' }] } }));
  await page.route(/youtube\.com\/embed/, (r) => r.fulfill({ body: 'video', contentType: 'text/html' }));
  await page.goto('/ru');
  await page.locator('[data-club-social]').scrollIntoViewIfNeeded();
  await page.getByRole('button', { name: /^Final! / }).click();
  await expect(page.locator('dialog[open] iframe')).toHaveAttribute('src', /embed\/abc123/);
  await page.keyboard.press('Escape');
  await expect(page.locator('iframe[src*="abc123"]')).toHaveCount(0);

  await page.route('**/api/youtube-videos', (r) => r.fulfill({ json: { videos: [] } }));
  await page.reload();
  await page.locator('[data-club-social]').scrollIntoViewIfNeeded();
  await expect(page.locator('[data-club-videos]')).toHaveCount(0);
});

test('party videos from the channel stay off the site', async ({ page }) => {
  const v = (id: string, title: string) => ({ id, title, thumbnail: '/jump-poster.jpg', publishedAt: '2026-12-16T00:00:00Z' });
  await page.route('**/api/youtube-videos', (r) => r.fulfill({ json: { videos: [
    v('a', 'Fulgusor'), v('b', '🏸 BADMINTON CHRISTMAS PARTY II 2026–2027 🎄!#party'), v('c', 'Final U17'), v('d', 'Final senior'),
  ] } }));
  await page.goto('/ru');
  await page.locator('[data-club-social]').scrollIntoViewIfNeeded();
  const videos = page.locator('[data-club-videos] button.club-video');
  await expect(videos).toHaveCount(3);
  await expect(videos).toContainText(['Fulgusor', 'Final U17', 'Final senior']);
});

test('About shows the team before the plans, and the plans in one block', async ({ page }) => {
  await page.goto('/ru/about');
  const team = page.locator('[data-team]'), plans = page.locator('[data-plans]');
  await expect(team.locator('[data-person]').first()).toBeVisible({ timeout: 15000 });
  await expect(plans).toHaveCount(1);
  expect((await team.boundingBox())!.y).toBeLessThan((await plans.boundingBox())!.y);
  // Plans by year stay available, folded.
  const years = plans.locator('details');
  await expect(years).not.toHaveAttribute('open', '');
  await years.locator('summary').click();
  await expect(years.getByText('2027').first()).toBeVisible();
});

test('a link to the coaches lands on them', async ({ page }) => {
  await page.goto('/ru/about#coaches');
  await expect(page.locator('#coaches')).toBeInViewport({ timeout: 15000 });
});
