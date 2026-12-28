import { test, expect, type Page } from '@playwright/test';

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const img = (n: string) => `https://cdn.sanity.io/images/x/y/${n}-300x200.png`;
const post = (lang: string) => ({
  slug: 'toamna-2026', date: '2026-10-18T15:00:00Z', category: 'news', image: img('a'), photos: [img('b'), img('c')],
  title: { ru: 'Осенний турнир', ro: 'Turneul de toamnă', en: 'Autumn tournament' }[lang],
  excerpt: `excerpt-${lang}`,
  content: [{ _type: 'block', _key: 'k', style: 'normal', children: [{ _type: 'span', _key: 's', text: `body-${lang}`, marks: [] }], markDefs: [] }],
});

const list = (lang: string) => [
  { ...post(lang), slug: 'guide', category: 'article', title: `guide-${lang}`, date: '2026-10-01T10:00:00Z' },
  post(lang),
  ...['a', 'b', 'c', 'd', 'e'].map((s, i) => ({ ...post(lang), slug: `old-${s}`, title: `old-${s}`, date: `2025-0${i + 1}-10T10:00:00Z` })),
];

/** Answers the CMS queries about posts and tournaments; the rest goes to the real CMS. */
async function mockCms(page: Page, seen: string[] = []) {
  await page.route('https://cdn.sanity.io/images/x/**', (r) => { seen.push(r.request().url()); return r.fulfill({ body: png, contentType: 'image/png' }); });
  await page.route('**/data/query/**', async (r) => {
    const u = new URL(r.request().url()), q = u.searchParams.get('query') || '';
    const lang = JSON.parse(u.searchParams.get('$lang') || '"ru"');
    if (/^\s*\*\[_type == "post"/.test(q)) return r.fulfill({ json: { result: q.includes('$slug') ? post(lang) : list(lang) } });
    if (q.includes('"tournamentCategory"')) return r.fulfill({ json: { result: [
      { id: 't', name: 'Toamna 2026', year: 2026, kind: 'home', post: 'toamna-2026', cover: img('d'), photos: [img('d'), img('e')], videos: null },
      { id: 'z', name: 'Zagreb 2026', year: 2026, kind: 'abroad', cover: img('f'), photos: [img('f')], videos: null },
      { id: 'c', name: 'Camp 2025', year: 2025, kind: 'camp', cover: img('g'), photos: [img('h'), img('i')], videos: null },
    ] } });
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
  // Extra photos keep their own proportions (the mock files are 300×200).
  const extra = page.locator('[data-post-photos] img').first();
  await extra.scrollIntoViewIfNeeded();
  await expect.poll(async () => { const b = (await extra.boundingBox())!; return Math.round((b.width / b.height) * 10) / 10; }).toBe(1.5);
});

test('the breadcrumbs of an article are not hidden under the header', async ({ page }) => {
  await mockCms(page);
  await page.goto('/ru/blog/toamna-2026');
  const crumbs = (await page.locator('main nav').first().boundingBox())!;
  const header = (await page.locator('header').first().boundingBox())!;
  expect(crumbs.y).toBeGreaterThanOrEqual(header.y + header.height);
});

test('club news come before world news, even when world news are newer', async ({ page }) => {
  await mockCms(page);
  await page.route('**/data/bwf_news.json*', (r) => r.fulfill({ json: { items: [{ title: 'World item', href: 'https://example.com/w', date: '2026-12-27T00:00:00Z' }] } }));
  await page.goto('/ru/blog');
  await expect(page.locator('article').filter({ hasText: 'Осенний турнир' })).toBeVisible();
  await expect(page.locator('article').first()).toContainText('Осенний турнир');
  await expect(page.locator('article').filter({ hasText: 'guide-ru' })).toBeVisible();
  // World news keep their own tab.
  await page.getByRole('button', { name: 'Мировые новости' }).click();
  await expect(page.locator('article')).toHaveCount(1);
  await expect(page.locator('article')).toContainText('World item');
});

test('articles have their own tab', async ({ page }) => {
  await mockCms(page);
  await page.goto('/ru/blog');
  await page.getByRole('button', { name: 'Статьи' }).click();
  await expect(page.locator('article')).toHaveCount(1);
  await expect(page.locator('article')).toContainText('guide-ru');
});

test('home shows club news and articles above the world news', async ({ page }) => {
  await mockCms(page);
  await page.goto('/ru');
  const club = page.locator('[data-home-news]');
  await club.scrollIntoViewIfNeeded();
  await expect(club.locator('a[href="/ru/blog/toamna-2026"]')).toContainText('Осенний турнир');
  await expect(club.locator('a[href="/ru/blog/guide"]')).toContainText('guide-ru');
  const world = page.locator('#business-news');
  expect((await club.boundingBox())!.y).toBeLessThan((await world.boundingBox())!.y);
});

test('an article suggests what to read next, without repeating itself', async ({ page }) => {
  await mockCms(page);
  await page.goto('/ru/blog/toamna-2026');
  const more = page.locator('[data-read-more] a');
  await expect(more).toHaveCount(3);
  await expect(page.locator('[data-read-more] a[href="/ru/blog/toamna-2026"]')).toHaveCount(0);
});

test('album covers and thumbnails load small photos', async ({ page }) => {
  const seen: string[] = [];
  await mockCms(page, seen);
  await page.goto('/ru/gallery');
  await page.getByRole('link', { name: /Toamna 2026/ }).click();
  await expect(page.locator('[data-post-photos] img')).toHaveCount(2);
  await expect.poll(() => seen.length).toBeGreaterThan(0);
  expect(seen.filter((u) => u.includes('w=1600'))).toEqual([]);
});

test('the gallery shows albums only, without the loose hall photos', async ({ page }) => {
  await mockCms(page);
  await page.goto('/ru/gallery');
  await expect(page.locator('[data-album-cover]')).toHaveCount(3);
  await expect(page.locator('#hall')).toHaveCount(0);
  await expect(page.locator('main button img')).toHaveCount(0);
});

test('albums can be narrowed to trips abroad and to a search', async ({ page }) => {
  await mockCms(page);
  await page.goto('/ru/gallery');
  await page.getByRole('button', { name: 'Поездки за границу' }).click();
  await expect(page.locator('[data-album-cover]')).toHaveCount(1);
  await expect(page.getByRole('link', { name: /Zagreb 2026/ })).toBeVisible();
  await page.getByRole('button', { name: 'Все альбомы' }).click();
  await page.getByRole('searchbox').fill('camp');
  await expect(page.locator('[data-album-cover]')).toHaveCount(1);
  await page.getByRole('searchbox').fill('nothing here');
  await expect(page.getByText('Ничего не нашлось')).toBeVisible();
});

test('an album has its own address, its news story, a next album and a working Back', async ({ page }) => {
  await mockCms(page);
  await page.goto('/ru/gallery');
  const card = page.getByRole('link', { name: /Toamna 2026/ });
  await card.scrollIntoViewIfNeeded();
  const before = await page.evaluate(() => scrollY);
  await card.click();
  await expect(page).toHaveURL(/\/ru\/gallery\?album=t$/);
  await expect(page.locator('h1')).toHaveText('Toamna 2026');
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await expect(page.getByRole('link', { name: 'Читать новость' })).toHaveAttribute('href', '/ru/blog/toamna-2026');
  await page.locator('[data-next-album]').click();
  await expect(page.locator('h1')).toHaveText('Zagreb 2026');
  await page.goBack();
  await page.goBack();
  await expect(card).toBeVisible();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThanOrEqual(before - 60);
});

test('the photo count of an album does not cover its poster', async ({ page }) => {
  await mockCms(page);
  await page.goto('/ru/gallery');
  const card = page.getByRole('link', { name: /Toamna 2026/ });
  await card.scrollIntoViewIfNeeded();
  const cover = (await card.locator('[data-album-cover]').boundingBox())!;
  const count = (await card.locator('[data-album-count]').boundingBox())!;
  expect(count.y).toBeGreaterThanOrEqual(cover.y + cover.height);
  await expect(card.locator('[data-album-count]')).toHaveText('2 фото');
});

test('an article fills the site width while its lines stay readable', async ({ page }) => {
  await mockCms(page);
  await page.goto('/ru/blog/toamna-2026');
  const head = (await page.locator('[data-post-head]').boundingBox())!;
  const view = page.viewportSize()!.width;
  expect(head.width).toBeGreaterThan(Math.min(view * 0.85, 1300));
  expect((await page.locator('[data-post-text]').boundingBox())!.width).toBeLessThanOrEqual(800);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
});

test('«Read also» never slides over the photos while the page is scrolled', async ({ page }) => {
  await mockCms(page);
  await page.goto('/ru/blog/toamna-2026');
  await expect(page.locator('[data-read-more] a')).toHaveCount(3);
  await expect(page.locator('[data-post-photos] img')).toHaveCount(2);
  const overlap = await page.evaluate(async () => {
    const photos = document.querySelector('[data-post-photos]')!, rail = [...document.querySelectorAll('[data-read-more] :is(h2, a)')];
    let worst = -Infinity;
    for (let y = 0; y < document.documentElement.scrollHeight; y += 120) {
      scrollTo({ top: y, behavior: 'instant' });
      await new Promise(requestAnimationFrame);
      const p = photos.getBoundingClientRect();
      for (const el of rail) { const r = el.getBoundingClientRect(); worst = Math.max(worst, Math.min(r.bottom, p.bottom) - Math.max(r.top, p.top)); }
    }
    return worst;
  });
  expect(overlap).toBeLessThanOrEqual(0);
});

test('the end of a news item leads to the next one, and the last back to the newest', async ({ page }) => {
  await mockCms(page);
  await page.goto('/ru/blog/toamna-2026');
  const next = page.locator('[data-next-post]');
  await expect(next).toContainText('Следующая новость');
  await expect(next).toHaveAttribute('href', '/ru/blog/old-a');
  await expect(page.locator('[data-read-more] a[href="/ru/blog/old-a"]')).toHaveCount(0);
  await next.click();
  await expect(page).toHaveURL(/\/ru\/blog\/old-a$/);
  await expect(next).toHaveAttribute('href', '/ru/blog/old-b');
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  await page.goto('/ru/blog/old-e');
  await expect(next).toHaveAttribute('href', '/ru/blog/toamna-2026');
});

test('article photos open on the page and can be leafed through', async ({ page }) => {
  await mockCms(page);
  await page.goto('/ru/blog/toamna-2026');
  await page.locator('[data-post-photos] button').first().click();
  const box = page.getByRole('dialog');
  await expect(box.locator('img')).toHaveAttribute('src', /\/b-300x200/);
  await box.getByRole('button', { name: 'Следующее фото' }).click();
  await expect(box.locator('img')).toHaveAttribute('src', /\/c-300x200/);
  await page.keyboard.press('ArrowRight');
  await expect(box.locator('img')).toHaveAttribute('src', /\/b-300x200/);
  await page.keyboard.press('Escape');
  await expect(box).toBeHidden();
});

test('the news page opens with one large story', async ({ page }) => {
  await mockCms(page);
  await page.goto('/ru/blog');
  const cards = page.locator('article');
  await expect(cards.nth(1)).toBeVisible();
  const [lead, second] = [(await cards.nth(0).boundingBox())!, (await cards.nth(1).boundingBox())!];
  expect(second.y).toBeGreaterThanOrEqual(lead.y + lead.height);
  if (page.viewportSize()!.width > 1000) expect(lead.width).toBeGreaterThan(second.width * 2);
});

test('covers in the news list are centred in their frame, not cut at the bottom', async ({ page }) => {
  await mockCms(page);
  await page.goto('/ru/blog');
  const cover = page.locator('article .cover').nth(1);
  await cover.scrollIntoViewIfNeeded();
  const [frame, picture] = [(await cover.boundingBox())!, (await cover.locator('img').boundingBox())!];
  expect(Math.abs(picture.height - frame.height)).toBeLessThan(1);
  expect(Math.abs(picture.y - frame.y)).toBeLessThan(1);
});

test('a pinned story leads the home page and the news page, even when it is old', async ({ page }) => {
  await mockCms(page);
  await page.route('**/data/query/**', (r) => {
    const q = new URL(r.request().url()).searchParams.get('query') || '';
    if (/^\s*\*\[_type == "post"/.test(q) && !q.includes('$slug')) return r.fulfill({ json: { result: list('ru').map((p) => ({ ...p, pinned: p.slug === 'old-c' })) } });
    return r.fallback();
  });
  await page.goto('/ru');
  const lead = page.locator('[data-home-news] .news-lead');
  await expect(lead).toHaveAttribute('href', '/ru/blog/old-c');
  await expect(lead).toContainText('Главное');
  await expect(page.locator('[data-home-news] a[href="/ru/blog/old-c"]')).toHaveCount(1);
  await page.goto('/ru/blog');
  await expect(page.locator('article').first()).toContainText('old-c');
  await expect(page.locator('article').first()).toContainText('Главное');
  // Reading on still follows the dates.
  await page.goto('/ru/blog/toamna-2026');
  await expect(page.locator('[data-next-post]')).toHaveAttribute('href', '/ru/blog/old-a');
});

test('a group photo on the cover is not cut at the sides', async ({ page }) => {
  await mockCms(page);
  await page.goto('/ru/blog/toamna-2026');
  // The mock cover file is 300×200, a usual camera format.
  const box = (await page.locator('[data-post-cover]').boundingBox())!;
  expect(box.width / box.height).toBeCloseTo(1.5, 1);
});
