const { test, expect } = require('@playwright/test');

const VIEWPORTS = [
  { name: 'phone-360', width: 360, height: 740, isMobile: true, hasTouch: true },
  { name: 'phone-portrait', width: 412, height: 915, isMobile: true, hasTouch: true },
  { name: 'phone-landscape', width: 915, height: 412, isMobile: true, hasTouch: true },
  { name: 'desktop', width: 1280, height: 800, isMobile: false, hasTouch: false },
];

function overlaps(a, b, pad = 1) {
  if (!a || !b) return false;
  return !(a.x + a.w <= b.x + pad || b.x + b.w <= a.x + pad || a.y + a.h <= b.y + pad || b.y + b.h <= a.y + pad);
}

function inside(box, w, h, pad = 1) {
  return box.x >= -pad && box.y >= -pad && box.x + box.w <= w + pad && box.y + box.h <= h + pad;
}

async function assertHudLayout(page, viewport) {
  await page.waitForTimeout(250);
  const layout = await page.evaluate(() => window.FDAAuditDay.hudLayout());
  expect(layout.boxes.morale).toBeTruthy();
  expect(layout.boxes.ammo).toBeTruthy();
  expect(layout.boxes.severity).toBeTruthy();
  expect(layout.boxes.toolbelt).toBeTruthy();
  expect(layout.boxes.weapons).toBeTruthy();
  expect(layout.boxes.banner, 'floor banner should be visible at the start of play').toBeTruthy();

  const canvasBoxes = ['morale', 'ammo', 'weapons', 'severity', 'toolbelt', 'banner', 'message', 'minimap'];
  for (const id of canvasBoxes) {
    const b = layout.boxes[id];
    if (!b) continue;
    expect(inside(b, layout.w, layout.h), `${id} must stay on screen`).toBeTruthy();
  }

  const pairs = [
    ['morale', 'ammo'], ['morale', 'weapons'], ['morale', 'severity'], ['morale', 'toolbelt'],
    ['ammo', 'weapons'], ['ammo', 'severity'], ['ammo', 'toolbelt'],
    ['weapons', 'severity'], ['weapons', 'toolbelt'], ['severity', 'toolbelt'],
    ['banner', 'minimap'], ['banner', 'message'], ['message', 'morale'], ['message', 'ammo'],
    ['message', 'severity'], ['minimap', 'morale'], ['message', 'chat'], ['banner', 'chat'],
    ['message', 'minimap'], ['banner', 'morale'], ['banner', 'ammo'], ['banner', 'hud'],
    ['toolbelt', 'morale'], ['toolbelt', 'ammo'], ['weapons', 'morale'], ['weapons', 'ammo'],
  ];
  for (const [a, b] of pairs) {
    expect(overlaps(layout.boxes[a], layout.boxes[b]), `${a} overlaps ${b}`).toBeFalsy();
  }

  for (const t of layout.texts || []) {
    expect(t.clipped, `${t.id} text is clipped: ${t.text}`).toBeFalsy();
  }

  const domIds = ['pause', 'map', 'reply', 'donut', 'elev', 'weapon', 'voices'];
  if (viewport.hasTouch) domIds.push('stick', 'fire');
  const dom = {};
  for (const id of domIds) {
    const loc = page.getByTestId(id);
    if (!(await loc.isVisible().catch(() => false))) continue;
    const box = await loc.boundingBox();
    expect(box, `${id} needs a box`).toBeTruthy();
    dom[id] = { x: box.x, y: box.y, w: box.width, h: box.height };
    expect(inside(dom[id], viewport.width, viewport.height), `${id} clipped by viewport`).toBeTruthy();
  }

  const hud = layout.boxes.hud;
  for (const id of ['map', 'reply', 'donut', 'elev', 'weapon', 'voices']) {
    expect(overlaps(dom[id], hud), `${id} overlaps HUD`).toBeFalsy();
    expect(overlaps(dom[id], layout.boxes.severity), `${id} overlaps severity`).toBeFalsy();
  }
  if (dom.stick) {
    expect(overlaps(dom.stick, hud), 'joystick overlaps HUD').toBeFalsy();
    expect(overlaps(dom.stick, layout.boxes.message), 'joystick overlaps message').toBeFalsy();
    expect(overlaps(dom.stick, layout.boxes.chat), 'joystick overlaps chat').toBeFalsy();
    expect(overlaps(dom.stick, layout.boxes.banner), 'joystick overlaps banner').toBeFalsy();
  }
  if (dom.fire) {
    expect(overlaps(dom.fire, hud), 'FIRE overlaps HUD').toBeFalsy();
    expect(overlaps(dom.fire, layout.boxes.message), 'FIRE overlaps message').toBeFalsy();
    expect(overlaps(dom.fire, layout.boxes.chat), 'FIRE overlaps chat').toBeFalsy();
  }
  if (dom.pause && layout.boxes.banner) {
    expect(overlaps(dom.pause, layout.boxes.banner), 'pause overlaps banner').toBeFalsy();
  }
}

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
  await assertHudLayout(page, viewport);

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
