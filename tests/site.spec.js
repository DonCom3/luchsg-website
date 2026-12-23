const { test, expect } = require('@playwright/test');

const pages = [
  '/', '/services.html', '/design.html', '/installation.html',
  '/maintenance.html', '/projects.html', '/about.html', '/contacts.html',
  '/privacy.html', '/consent.html', '/cookies.html'
];

test('all public pages load without runtime errors or missing local images', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  for (const path of pages) {
    const response = await page.goto(path, { waitUntil: 'domcontentloaded' });
    expect(response && response.status(), path).toBe(200);
    await expect(page.locator('h1').first(), path).toBeVisible();
    const brokenImages = await page.locator('img').evaluateAll(images =>
      images.filter(img => img.complete && img.naturalWidth === 0).map(img => img.src)
    );
    expect(brokenImages, path).toEqual([]);
  }

  expect(errors).toEqual([]);
});

test('navigation and layout fit common mobile and tablet widths', async ({ page }) => {
  for (const width of [320, 360, 375, 390, 430, 768, 980, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/', '/services.html', '/projects.html', '/contacts.html']) {
      await page.goto(path, { waitUntil: 'domcontentloaded' });
      const dimensions = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        page: document.documentElement.scrollWidth
      }));
      if (dimensions.page > dimensions.viewport + 1) {
        const offenders = await page.evaluate(() => {
          const elements = [...document.querySelectorAll('html,body,body *')].map(el => {
            const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
            return { tag: el.tagName, id: el.id, className: String(el.className || '').slice(0, 100), text: (el.textContent || '').trim().slice(0, 80),
              parent: el.parentElement ? el.parentElement.tagName + '.' + String(el.parentElement.className || '') : '',
              left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), width: Math.round(r.width),
              display: cs.display, position: cs.position, overflowX: cs.overflowX,
              scrollWidth: el.scrollWidth, clientWidth: el.clientWidth,
              before: getComputedStyle(el,'::before').content, after: getComputedStyle(el,'::after').content };
          });
          return { roots: elements.slice(0,2), wideScrollers: elements.filter(x => x.scrollWidth > x.clientWidth + 1).sort((a,b)=>b.scrollWidth-a.scrollWidth).slice(0,15),
            outside: elements.filter(x => x.right > innerWidth + 1 || x.left < -1).sort((a,b)=>b.right-a.right).slice(0,15) };
        });
        console.log('HORIZONTAL_OVERFLOW', width, path, JSON.stringify(offenders));
      }
      expect(dimensions.page, width + 'px ' + path).toBeLessThanOrEqual(dimensions.viewport + 1);
    }
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const toggle = page.locator('.nav-toggle');
  await expect(toggle).toBeVisible();
  await toggle.click();
  await expect(page.locator('.nav-ru')).toHaveClass(/open/);
  await expect(toggle).toHaveAttribute('aria-expanded', 'true');
});

test('warehouse has an instant preview and optional working 3D model', async ({ page }) => {
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/', { waitUntil: 'domcontentloaded' });

  const preview = page.locator('.model-preview');
  await expect(preview).toBeVisible();
  await expect(page.locator('#model-load')).toBeVisible();
  expect(await preview.evaluate(img => img.complete && img.naturalWidth > 0)).toBeTruthy();

  const canvas = page.locator('#warehouse3d');
  expect(await canvas.evaluate(el => getComputedStyle(el).opacity)).toBe('0');

  const rejectCookies = page.getByRole('button', { name: 'Отклонить необязательные' });
  if (await rejectCookies.isVisible()) await rejectCookies.click();
  await page.locator('#model-load').scrollIntoViewIfNeeded();
  await page.locator('#model-load').click();
  await expect(page.locator('.model-view')).toHaveClass(/is-ready/, { timeout: 15000 });
  await expect(canvas).toHaveCSS('opacity', '1');

  await page.locator('[data-layer="sprinkler"]').click();
  await expect(page.locator('[data-layer="sprinkler"]')).not.toHaveClass(/active/);
  await expect(page.locator('#model-load')).toBeDisabled();
  expect(errors).toEqual([]);
});
