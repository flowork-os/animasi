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

  // Pause rAF loop helper for crisp SwiftShader screenshots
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

  // Login if needed
  const pwInput = page.locator('input[type="password"]');
  if (await pwInput.count() > 0) {
    const userInput = page.locator('input[type="text"], input[type="email"]').first();
    await userInput.fill('awenkaudico');
    await pwInput.fill('bebasmerdeka');
    await page.locator('button[type="submit"], button:has-text("Masuk"), button:has-text("Login")').first().click();
    await page.waitForTimeout(2200);
  }

  // Wait for canvas
  await page.waitForSelector('canvas', { timeout: 20000 });
  await page.evaluate(() => window.__stepFrames(5));
  await page.waitForTimeout(600);

  // Open DEKORASI tab & spawn a showcase of Batch 3 items
  const dekorTab = page.locator('button:has-text("DEKORASI")').first();
  let dekorFound = false;
  if (await dekorTab.count() > 0) {
    await dekorTab.click();
    await page.waitForTimeout(500);
    dekorFound = true;
  }

  const wanted = [
    'Pohon Rindang',
    'Pohon Pinus',
    'Batu Alam',
    'Rumah Minimalis',
    'Gudang / Barn',
    'Tanjakan / Ramp',
    'Jalan Aspal',
    'Jembatan',
    'Cone Lalu Lintas',
    'Barrier Beton',
    'Lampu Jalan',
    'Peti Kayu',
  ];

  const foundCards = [];
  const spawned = [];
  if (dekorFound) {
    for (const label of wanted) {
      const card = page.locator('button, div').filter({ hasText: label }).last();
      if (await card.count() > 0) {
        foundCards.push(label);
      }
    }
    // Spawn several showcase items directly via button click so we inspect fresh Batch 3 geometry
    for (const label of ['Rumah Minimalis', 'Gudang / Barn', 'Jembatan', 'Tanjakan / Ramp', 'Lampu Jalan', 'Barrier Beton', 'Cone Lalu Lintas', 'Peti Kayu']) {
      const btn = page.locator('button').filter({ hasText: label }).first();
      if (await btn.count() > 0) {
        await btn.click();
        spawned.push(label);
        await page.waitForTimeout(180);
      }
    }
  }

  // Wait a couple rendered frames and capture daylight overview
  await page.evaluate(() => window.__stepFrames(4));
  await page.waitForTimeout(400);
  await page.evaluate(() => window.__pauseRAF());
  await page.screenshot({ path: '.playwright-cli/batch3_day_overview.png', timeout: 20000 });
  await page.evaluate(() => window.__resumeRAF());

  // Switch to Visual / Malam time-of-day to verify glowing windows, barn lantern, street lamp halos & beacons
  const visualTab = page.locator('button:has-text("VISUAL"), button:has-text("CUACA"), button:has-text("LINGKUNGAN"), button:has-text("PETA")').first();
  if (await visualTab.count() > 0) {
    await visualTab.click();
    await page.waitForTimeout(400);
  }
  const malamBtn = page.locator('button').filter({ hasText: /^malam$/i }).first();
  let malamClicked = false;
  if (await malamBtn.count() > 0) {
    await malamBtn.click();
    malamClicked = true;
    await page.waitForTimeout(500);
  }

  await page.evaluate(() => window.__stepFrames(5));
  await page.waitForTimeout(400);
  await page.evaluate(() => window.__pauseRAF());
  await page.screenshot({ path: '.playwright-cli/batch3_night_glow.png', timeout: 20000 });
  await page.evaluate(() => window.__resumeRAF());

  return {
    dekorFound,
    foundCards,
    spawned,
    malamClicked,
    errorCount: errors.length,
    errors: errors.slice(0, 10),
    warningCount: warnings.length,
    warnings: warnings.slice(0, 10),
  };
}
