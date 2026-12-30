const { test, expect } = require('@playwright/test');

const VIEWPORTS = [
  { name: 'phone-portrait', width: 412, height: 915, isMobile: true, hasTouch: true },
  { name: 'phone-landscape', width: 915, height: 412, isMobile: true, hasTouch: true },
  { name: 'desktop', width: 1280, height: 800, isMobile: false, hasTouch: false },
];

async function collectErrors(page) {
  const errors = [];
  page.on('pageerror', (err) => errors.push(String(err)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });
  return errors;
}

async function dismissHowTo(page) {
  const skip = page.getByTestId('skip-howto');
  await skip.waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
  if (await skip.isVisible().catch(() => false)) await skip.click();
}

async function assertTapTargets(page) {
  const buttons = page.locator('button:visible');
  const count = await buttons.count();
  expect(count).toBeGreaterThan(0);
  for (let i = 0; i < count; i++) {
    const box = await buttons.nth(i).boundingBox();
    expect(box, 'visible button must have a box').toBeTruthy();
    expect(box.height).toBeGreaterThanOrEqual(44);
    expect(box.width).toBeGreaterThanOrEqual(44);
  }
}

async function playScenario(page, viewport) {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'FDA AUDIT DAY' }).first()).toBeVisible();
  await dismissHowTo(page);
  await expect(page.getByTestId('goal')).toContainText(/contraband|elevator|escape/i);
  await assertTapTargets(page);

  await page.getByTestId('player-name').fill('Jon');
  await page.getByTestId('start').click();
  await page.waitForFunction(() => window.FDAAuditDay && window.FDAAuditDay.snapshot().state === 'play');

  if (viewport.hasTouch) {
    await expect(page.getByTestId('stick')).toBeVisible();
    await expect(page.getByTestId('fire')).toBeVisible();
    const fire = await page.getByTestId('fire').boundingBox();
    expect(fire.height).toBeGreaterThanOrEqual(44);
    await page.getByTestId('fire').dispatchEvent('pointerdown');
    await page.waitForTimeout(200);
    await page.getByTestId('fire').dispatchEvent('pointerup');
    await page.getByTestId('map').click();
  } else {
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(250);
    await page.keyboard.up('KeyW');
    await page.keyboard.press('Space');
    await page.keyboard.press('KeyM');
  }

  await page.waitForTimeout(200);
  const snap = await page.evaluate(() => window.FDAAuditDay.snapshot());
  expect(snap.state).toBe('play');
  expect(snap.playerName).toBe('Jon');

  await page.getByTestId('pause').click();
  await expect(page.getByTestId('unpause')).toBeVisible();
  await page.getByTestId('unpause').click();
  await page.waitForFunction(() => window.FDAAuditDay.snapshot().paused === false);
}

for (const vp of VIEWPORTS) {
  test(`smoke playthrough on ${vp.name}`, async ({ browser }) => {
    const context = await browser.newContext({
      viewport: { width: vp.width, height: vp.height },
      isMobile: vp.isMobile,
      hasTouch: vp.hasTouch,
      userAgent: vp.isMobile
        ? 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'
        : undefined,
    });
    const page = await context.newPage();
    const errors = await collectErrors(page);
    await playScenario(page, vp);
    expect(errors, errors.join('\n')).toEqual([]);
    await context.close();
  });
}

test('saved progress can resume after reload', async ({ page }) => {
  const errors = await collectErrors(page);
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await dismissHowTo(page);
  await page.getByTestId('start').click();
  await page.waitForFunction(() => window.FDAAuditDay && window.FDAAuditDay.snapshot().state === 'play');
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(300);
  await page.keyboard.up('KeyW');
  await page.evaluate(() => window.FDAAuditDay.saveNow());
  const before = await page.evaluate(() => window.FDAAuditDay.snapshot());
  await page.reload();
  await dismissHowTo(page);
  await expect(page.getByTestId('resume')).toBeVisible();
  await page.getByTestId('resume').click();
  await page.waitForFunction(() => window.FDAAuditDay && window.FDAAuditDay.snapshot().state === 'play');
  const after = await page.evaluate(() => window.FDAAuditDay.snapshot());
  expect(after.curLevel).toBe(before.curLevel);
  expect(Math.abs(after.x - before.x)).toBeLessThan(0.05);
  expect(Math.abs(after.y - before.y)).toBeLessThan(0.05);
  expect(errors, errors.join('\n')).toEqual([]);
});
