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
  await page.evaluate(() => window.__stepFrames(5));

  // Verify DEKORASI tab has all Batch 4 cards & spawn Kue Ulang Tahun + Balon Udara + Trampolin + Ring Udara
  const dekorTab = page.locator('button:has-text("DEKORASI")').first();
  if (await dekorTab.count() > 0) {
    await dekorTab.click();
    await page.waitForTimeout(400);
  }
  const spawned = [];
  for (const label of ['Balon Udara', 'Ring Udara', 'Kue Ulang Tahun', 'Trampolin Lompat', 'Pintu Ayun', 'Jembatan Goyang', 'Menara Hitung', 'Domino Balok']) {
    const btn = page.locator('button').filter({ hasText: label }).first();
    if (await btn.count() > 0) {
      await btn.click();
      spawned.push(label);
      await page.waitForTimeout(150);
    }
  }

  // Collapse bottom dock for clean full viewport shot
  const closeDock = page.locator('button:has-text("Tutup menu")').first();
  if (await closeDock.count() > 0) {
    await closeDock.click();
    await page.waitForTimeout(200);
  }

  await page.evaluate(() => window.__stepFrames(4));
  await page.evaluate(() => window.__pauseRAF());
  await page.screenshot({ path: '.playwright-cli/batch4_overview.png', timeout: 20000 });
  await page.evaluate(() => window.__resumeRAF());

  // Check console & focus on Balon Udara / Kue Ulang Tahun via selecting the freshly spawned cake if possible
  const focusBtn = page.locator('button:has-text("Fokus")').first();
  if (await focusBtn.count() > 0) {
    await focusBtn.click();
    await page.waitForTimeout(300);
  }
  await page.evaluate(() => window.__stepFrames(4));
  await page.evaluate(() => window.__pauseRAF());
  await page.screenshot({ path: '.playwright-cli/batch4_closeup.png', timeout: 20000 });
  await page.evaluate(() => window.__resumeRAF());

  return {
    spawned,
    errorCount: errors.length,
    errors: errors.slice(0, 10),
    warningCount: warnings.length,
    warnings: warnings.slice(0, 10),
  };
}
