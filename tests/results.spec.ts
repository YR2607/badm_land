import { test, expect, type Page } from '@playwright/test';

const post = (slug: string, extra = {}) => ({ slug, date: '2026-10-18T15:00:00Z', category: 'news', title: `${slug}: итоги`, excerpt: 'x', content: [], ...extra });
const places = (...p: [string, string][]) => p.map(([place, names]) => ({ place, names }));
const results = [
  { category: 'OPEN', event: 'MS', places: places(['1', 'Anna Win'], ['2', 'Second Two'], ['3', 'Third A'], ['3', 'Third B']) },
  { category: 'OPEN', event: 'XD', places: places(['1', 'One / Two']) },
  { category: 'U13', event: 'WS', places: places(['1–2', 'Mia'], ['1–2', 'Eva']) },
];

async function mock(page: Page) {
  await page.route('**/data/query/**', async (r) => {
    const q = new URL(r.request().url()).searchParams.get('query') || '';
    if (/^\s*\*\[_type == "post"/.test(q)) {
      const slug = JSON.parse(new URL(r.request().url()).searchParams.get('$slug') || '""');
      if (!q.includes('$slug')) return r.fulfill({ json: { result: [post('toamna', { hasResults: true }), post('vara', { hasResults: true }), post('plain')] } });
      return r.fulfill({ json: { result: slug === 'plain' ? post(slug) : post(slug, { results, resultsUrl: 'https://www.tournamentsoftware.com/sport/winners.aspx?id=T' }) } });
    }
    if (q.includes('"tournamentCategory"')) return r.fulfill({ json: { result: [
      { id: 't', name: 'Toamna', year: 2026, kind: 'home', post: 'toamna', hasResults: true, photos: [], videos: null },
      { id: 'p', name: 'Plain', year: 2026, kind: 'home', post: 'plain', photos: [], videos: null },
    ] } });
    return r.fallback();
  });
}

test('winners are shown by category, with a link to the official page', async ({ page }) => {
  await mock(page);
  await page.goto('/ru/blog/toamna');
  const box = page.locator('[data-post-results]');
  await expect(box.getByRole('heading', { name: 'Мужской одиночный' })).toBeVisible();
  await expect(box.locator('li').first()).toHaveText(/1 место\s*Anna Win/);
  await expect(box.getByText('Mia')).toHaveCount(0);
  await expect(box.getByRole('link', { name: /Официальные результаты/ })).toHaveAttribute('href', /tournamentsoftware\.com.*id=T$/);
  const weight = (name: string) => box.getByText(name).evaluate((e) => Number(getComputedStyle(e).fontWeight));
  expect(await weight('Anna Win')).toBeGreaterThan(600);
  await box.getByRole('button', { name: 'U13' }).click();
  await expect(box.getByRole('button', { name: 'U13' })).toHaveAttribute('aria-pressed', 'true');
  await expect(box.getByRole('heading', { name: 'Девочки, одиночный' })).toBeVisible();
  await expect(box.getByText('Anna Win')).toHaveCount(0);
  // Nobody looks like the winner while the final is unknown.
  expect(await weight('Mia')).toBeLessThan(600);
  // Places the official page leaves open are explained.
  await expect(box.locator('[data-results-note]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('results lead to the results of other tournaments', async ({ page }) => {
  await mock(page);
  await page.goto('/ru/blog/toamna');
  const other = page.locator('[data-other-results] a');
  await expect(other.filter({ hasText: 'vara' })).toHaveAttribute('href', '/ru/blog/vara#results');
  await expect(other.filter({ hasText: 'plain' })).toHaveCount(0);
  await other.filter({ hasText: 'vara' }).click();
  await expect(page.locator('h1')).toHaveText('vara: итоги');
  await expect.poll(async () => { const b = await page.locator('#results h2').first().boundingBox(); return !!b && b.y > 60 && b.y < 400; }).toBe(true);
});

test('a story without results has no results block', async ({ page }) => {
  await mock(page);
  await page.goto('/ru/blog/plain');
  await expect(page.locator('h1')).toHaveText('plain: итоги');
  await expect(page.locator('[data-post-results]')).toHaveCount(0);
});

test('the news page can show only tournaments with results', async ({ page }) => {
  await mock(page);
  await page.goto('/ru/blog#results');
  await expect(page.locator('article')).toHaveCount(2);
  await page.getByRole('button', { name: 'Все', exact: true }).click();
  await expect(page.locator('a[href="/ru/blog/plain"]')).toBeVisible();
});

test('a filter with nothing behind it is not offered', async ({ page }) => {
  await mock(page);
  await page.route('**/data/query/**', (r) => (new URL(r.request().url()).searchParams.get('query') || '').includes('"clubEmbed"') ? r.fulfill({ json: { result: [] } }) : r.fallback());
  await page.goto('/ru/blog');
  await expect(page.locator('a[href="/ru/blog/plain"]')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Результаты турниров' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'События' })).toHaveCount(0);
});

test('an album links to the results only when there are some', async ({ page }) => {
  await mock(page);
  await page.goto('/ru/gallery?album=t');
  await expect(page.getByRole('link', { name: 'Результаты', exact: true })).toHaveAttribute('href', '/ru/blog/toamna#results');
  await page.goto('/ru/gallery?album=p');
  await expect(page.getByRole('link', { name: 'Читать новость' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Результаты', exact: true })).toHaveCount(0);
});
