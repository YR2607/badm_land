import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

test.beforeEach(async ({}, info) => {
  test.skip(info.project.name !== 'desktop');
});

const html = readFileSync('index.html', 'utf8');
const style = (html.match(/<style data-prerender-guard>([\s\S]*?)<\/style>/) || [])[1] || '';

const page = (inner: string) =>
  `<!doctype html><style>${style}</style><div id="root" data-prerendered="true">${inner}</div>`;

test('static prerendered markup is visually hidden until the app mounts', async ({ page: p }) => {
  expect(style, 'index.html must carry <style data-prerender-guard>').not.toBe('');
  await p.setContent(page('<header><ul><li>Menu</li></ul></header><main><h1>Hi</h1></main><footer>f</footer>'));
  for (const sel of ['#root > header', '#root > main', '#root > footer']) {
    const box = await p.locator(sel).boundingBox();
    expect(box!.width, sel).toBeLessThanOrEqual(1);
    expect(box!.height, sel).toBeLessThanOrEqual(1);
  }
  // still in the DOM for crawlers / screen readers
  await expect(p.locator('#root > main h1')).toHaveText('Hi');
});

test('mounted app markup is not hidden', async ({ page: p }) => {
  await p.setContent(page('<div class="flex"><header><p>Menu</p></header><main><h1>Hi</h1></main><footer>f</footer></div>'));
  for (const sel of ['header', 'main', 'footer']) {
    const box = await p.locator(`#root ${sel}`).boundingBox();
    expect(box!.width, sel).toBeGreaterThan(5);
    expect(box!.height, sel).toBeGreaterThan(5);
  }
});
