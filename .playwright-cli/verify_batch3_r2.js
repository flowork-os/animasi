async (page) => {
  const errors = [];
  const warnings = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
    if (msg.type() === 'warning' && !msg.text().includes('THREE.')) warnings.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded', timeout: 30000 });

  await page.evaluate(() => {
    window.__origRAF = window.requestAnimationFrame.bind(window);
    window.__rafPaused = false;
    window.__rafQueue = [];
    window.requestAnimationFrame = (cb) => {
      if (window.__rafPaused) {
        window.__rafQueue.push(cb);
        return window.__rafQueue.length;
      }
      return window.__origRAF(cb);
    };
    window.__pauseRAF = () => { window.__rafPaused = true; };
    window.__resumeRAF = () => {
      window.__rafPaused = false;
      const q = window.__rafQueue.splice(0);
      for (const cb of q) window.__origRAF(cb);
    };
    window.__stepFrames = (n = 3) => new Promise((res) => {
      window.__resumeRAF();
      let left = n;
      const tick = () => {
        if (--left <= 0) res();
        else window.__origRAF(tick);
      };
      window.__origRAF(tick);
    });
  });

  await page.waitForTimeout(1500);
  const pwInput = page.locator('input[type="password"]');
  if (await pwInput.count() > 0) {
    await page.locator('input[type="text"], input[type="email"]').first().fill('awenkaudico');
    await pwInput.fill('bebasmerdeka');
    await page.locator('button[type="submit"], button:has-text("Masuk"), button:has-text("Login")').first().click();
    await page.waitForTimeout(2200);
  }
  await page.waitForSelector('canvas', { timeout: 20000 });
  await page.evaluate(() => window.__stepFrames(4));

  // Spawn Jembatan, Ramp, Barrier, Street Lamp, House, Barn in a neat line at center-ish right in view
  const dekorTab = page.locator('button:has-text("DEKORASI")').first();
  if (await dekorTab.count() > 0) {
    await dekorTab.click();
    await page.waitForTimeout(350);
  }

  // Spawn Jembatan and focus it in daylight to verify exact approach ramps & Warren truss
  const bridgeBtn = page.locator('button').filter({ hasText: 'Jembatan' }).first();
  if (await bridgeBtn.count() > 0) {
    await bridgeBtn.click();
    await page.waitForTimeout(300);
    // Position bridge right in open foreground near (0, 0, 8) via X/Y/Z inputs in Inspector
    const inputs = page.locator('input[type="number"]');
    if (await inputs.count() >= 3) {
      await inputs.nth(0).fill('16');
      await inputs.nth(1).fill('0');
      await inputs.nth(2).fill('6');
    }
    const focusBtn = page.locator('button:has-text("Fokus")').first();
    if (await focusBtn.count() > 0) {
      await focusBtn.click();
      await page.waitForTimeout(300);
    }
  }
  // Collapse bottom dock so viewport is wide and clean
  const closeDock = page.locator('button:has-text("Tutup menu")').first();
  if (await closeDock.count() > 0) {
    await closeDock.click();
    await page.waitForTimeout(200);
  }

  await page.evaluate(() => window.__stepFrames(4));
  await page.evaluate(() => window.__pauseRAF());
  await page.screenshot({ path: '.playwright-cli/batch3_bridge_closeup.png', timeout: 20000 });
  await page.evaluate(() => window.__resumeRAF());

  // Now open LANSKAP tab -> switch to Malam so we inspect night street lamp halos + glowing house windows + barrier beacons!
  const openDock = page.locator('button:has-text("LANSKAP"), button:has-text("PETA"), button:has-text("Buka menu")').first();
  if (await openDock.count() > 0) {
    await openDock.click();
    await page.waitForTimeout(300);
  }
  const lanskapTab = page.locator('button:has-text("LANSKAP")').first();
  if (await lanskapTab.count() > 0) {
    await lanskapTab.click();
    await page.waitForTimeout(350);
  }
  const malamBtn = page.locator('button').filter({ hasText: /^Malam$/i }).first();
  let malamClicked = false;
  if (await malamBtn.count() > 0) {
    await malamBtn.click();
    malamClicked = true;
    await page.waitForTimeout(450);
  }
  // Reset camera to wide view so we see house + street lamps + road + trees + barn together at night!
  const visualBtn = page.locator('button:has-text("Visual")').first();
  if (await visualBtn.count() > 0) {
    await visualBtn.click();
    await page.waitForTimeout(250);
    const resetCam = page.locator('button:has-text("Reset Posisi Kamera")').first();
    if (await resetCam.count() > 0) await resetCam.click();
    await visualBtn.click(); // close panel
    await page.waitForTimeout(250);
  }

  await page.evaluate(() => window.__stepFrames(5));
  await page.evaluate(() => window.__pauseRAF());
  await page.screenshot({ path: '.playwright-cli/batch3_night_showcase.png', timeout: 20000 });
  await page.evaluate(() => window.__resumeRAF());

  return {
    malamClicked,
    errorCount: errors.length,
    errors: errors.slice(0, 10),
    warningCount: warnings.length,
    warnings: warnings.slice(0, 10),
  };
}
