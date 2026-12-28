import { test, expect, type Page } from '@playwright/test';

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const img = (n: string) => `https://cdn.sanity.io/images/x/y/${n}-300x200.png`;
const post = (lang: string) => ({
  slug: 'toamna-2026', date: '2026-10-18T15:00:00Z', category: 'news', image: img('a'), photos: [img('b'), img('c')],
  title: { ru: 'Осенний турнир', ro: 'Turneul de toamnă', en: 'Autumn tournament' }[lang],
  excerpt: `excerpt-${lang}`,
  content: [{ _type: 'block', _key: 'k', style: 'normal', children: [{ _type: 'span', _key: 's', text: `body-${lang}`, marks: [] }], markDefs: [] }],
});

/** Answers the CMS queries about posts and tournaments; the rest goes to the real CMS. */
async function mockCms(page: Page, seen: string[] = []) {
  await page.route('https://cdn.sanity.io/images/x/**', (r) => { seen.push(r.request().url()); return r.fulfill({ body: png, contentType: 'image/png' }); });
  await page.route('**/data/query/**', async (r) => {
    const u = new URL(r.request().url()), q = u.searchParams.get('query') || '';
    const lang = JSON.parse(u.searchParams.get('$lang') || '"ru"');
    if (/^\s*\*\[_type == "post"/.test(q)) return r.fulfill({ json: { result: q.includes('$slug') ? post(lang) : [post(lang)] } });
    if (q.includes('"tournamentCategory"')) return r.fulfill({ json: { result: [{ id: 't', name: 'Toamna 2026', year: 2026, cover: img('d'), photos: [img('d'), img('e')], videos: null }] } });
    return r.fallback();
  });
}

for (const [lang, title] of [['ru', 'Осенний турнир'], ['ro', 'Turneul de toamnă'], ['en', 'Autumn tournament']] as const) {
  test(`${lang}: club articles are listed in the news and open on the site in the reader's language`, async ({ page }) => {
    await mockCms(page);
    await page.goto(`/${lang}/blog#club-news`);
    const card = page.locator(`a[href="/${lang}/blog/toamna-2026"]`);
    await expect(card).toContainText(title);
    await expect(card).not.toHaveAttribute('target', '_blank');
    await card.click();
    await expect(page.locator('h1')).toHaveText(title);
    await expect(page.getByText(`body-${lang}`)).toBeVisible();
    await expect(page.locator('[data-post-photos] img')).toHaveCount(2);
  });
}

test('an article photo is shown whole, not cut into a strip', async ({ page }) => {
  await mockCms(page);
  await page.goto('/ru/blog/toamna-2026');
  const box = (await page.locator('[data-post-cover]').boundingBox())!;
  expect(box.width / box.height).toBeLessThan(1.8);
  // Extra photos keep their own proportions (the mock ones are square).
  const extra = page.locator('[data-post-photos] img').first();
  await extra.scrollIntoViewIfNeeded();
  await expect.poll(async () => { const b = (await extra.boundingBox())!; return Math.round((b.width / b.height) * 10) / 10; }).toBe(1);
});

test('the breadcrumbs of an article are not hidden under the header', async ({ page }) => {
  await mockCms(page);
  await page.goto('/ru/blog/toamna-2026');
  const crumbs = (await page.locator('main nav').first().boundingBox())!;
  const header = (await page.locator('header').first().boundingBox())!;
  expect(crumbs.y).toBeGreaterThanOrEqual(header.y + header.height);
});

test('tournament cards and thumbnails load small photos', async ({ page }) => {
  const seen: string[] = [];
  await mockCms(page, seen);
  await page.goto('/ru/gallery');
  await page.getByRole('button', { name: /Toamna 2026/ }).click();
  await expect(page.locator('img[alt="Toamna 2026"]')).toHaveCount(3);
  await expect.poll(() => seen.length).toBeGreaterThan(0);
  expect(seen.filter((u) => u.includes('w=1600'))).toEqual([]);
});
