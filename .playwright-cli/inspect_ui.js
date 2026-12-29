async (page) => {
  const errors = [];
  const warnings = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
    else if (msg.type() === 'warning') warnings.push(msg.text());
  });
  page.on('pageerror', (err) => errors.push(err.message));

  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('http://localhost:3000', { waitUntil: 'domcontentloaded' });
  await page.waitForTimeout(2200);

  const userIn = page.locator('input[type="text"], input[placeholder*="User"], input[placeholder*="user"]').first();
  if (await userIn.isVisible().catch(() => false)) {
    await userIn.fill('awenkaudico');
    await page.locator('input[type="password"]').first().fill('bebasmerdeka');
    await page.locator('button[type="submit"], button:has-text("Masuk"), button:has-text("Login")').first().click();
    await page.waitForTimeout(2800);
  }

  await page.evaluate(() => {
    const orig = window.requestAnimationFrame.bind(window);
    window.__pausedRAF = false;
    window.__queuedRAF = [];
    window.requestAnimationFrame = (cb) => {
      if (window.__pausedRAF) { window.__queuedRAF.push(cb); return 0; }
      return orig(cb);
    };
    window.__waitFramesAndPause = async (n = 3) => {
      window.__pausedRAF = false;
      for (const cb of window.__queuedRAF.splice(0)) orig(cb);
      for (let i = 0; i < n; i++) await new Promise((res) => orig(res));
      window.__pausedRAF = true;
    };
    window.__resumeRAF = () => {
      window.__pausedRAF = false;
      for (const cb of window.__queuedRAF.splice(0)) orig(cb);
    };
  });

  // Switch to TRACTOR tab and inspect all items
  const openTab = async (name) => {
    await page.evaluate((n) => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) => (b.textContent || '').trim() === n);
      if (btn) btn.click();
    }, name);
    await page.waitForTimeout(300);
  };

  // Switch map to a clean flat map if possible, or just clear/spawn at a wide open spot (X= -16..16, Z= -12..12)
  await openTab('TRACTOR');
  const tractorTitles = await page.evaluate(() =>
    Array.from(document.querySelectorAll('button[title]')).map((b) => b.getAttribute('title')).filter(Boolean)
  );

  // Check what number inputs exist right after clicking Traktor Pertanian
  await page.evaluate(() => {
    const b = Array.from(document.querySelectorAll('button[title]')).find((x) => (x.getAttribute('title') || '').includes('Traktor Pertanian'));
    if (b) b.click();
  });
  await page.waitForTimeout(300);

  const inputMeta = await page.evaluate(() =>
    Array.from(document.querySelectorAll('input[type="number"], input[type="range"]')).map((el, i) => ({
      i,
      type: el.type,
      value: el.value,
      min: el.min,
      max: el.max,
      step: el.step,
      parentText: (el.parentElement?.textContent || '').trim().slice(0, 32),
      prevText: (el.previousElementSibling?.textContent || '').trim().slice(0, 20),
    }))
  );

  // Helper: find X, Y, Z inputs by checking label text inside parent or sibling
  const moveSelected = async (x, y, z, yawDeg) => {
    await page.evaluate(([px, py, pz, yaw]) => {
      const setVal = (el, val) => {
        if (!el) return;
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(el, String(val));
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      };
      const nums = Array.from(document.querySelectorAll('input[type="number"]'));
      const findAxis = (axis) => nums.find((n) => {
        const pt = ((n.previousElementSibling?.textContent || '') + ' ' + (n.parentElement?.firstElementChild?.textContent || '')).trim();
        return pt === axis || pt.startsWith(axis + ' ') || new RegExp('^' + axis + '\\b', 'i').test(pt);
      });
      const xIn = findAxis('X');
      const yIn = findAxis('Y');
      const zIn = findAxis('Z');
      if (xIn) setVal(xIn, px);
      if (yIn) setVal(yIn, py);
      if (zIn) setVal(zIn, pz);
      const yawSlider = Array.from(document.querySelectorAll('input[type="range"]')).find((r) => r.min === '-180' && r.max === '180');
      if (yawSlider) setVal(yawSlider, yaw);
    }, [x, y, z, yawDeg]);
    await page.waitForTimeout(200);
  };

  // Switch to clean open grassy area by checking map selector? No, just place far front-right (Z=+18..+24) or use PLAY camera focus!
  // Actually let's take a screenshot of the UI with Traktor Pertanian spawned so we see exact panel structure AND close-up of the selected model using Focus button if present!
  const focusSelected = async () => {
    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button[title], button'));
      const f = btns.find((b) => /fokus|focus/i.test((b.getAttribute('title') || '') + ' ' + (b.textContent || '')));
      if (f) f.click();
    });
    await page.waitForTimeout(350);
  };

  await page.evaluate(() => {
    // Check if there's a "Kosongkan" / clear or just put Traktor Pertanian at (22, 0, 14)
  });

  // Put Traktor Pertanian in open meadow near (-24, 0, 22)
  await moveSelected(-22, 0, 18, 135);
  await page.evaluate(() => window.__waitFramesAndPause(3));
  await page.screenshot({ path: '.playwright-cli/batch1_ui_check.png', timeout: 20000 });
  await page.evaluate(() => window.__resumeRAF());

  // Zoom on a spawned object helper: spawn -> move to clear spot -> click H (hide) -> zoom/orbit
  return {
    tractorTitles: tractorTitles.filter((t) => /traktor|trailer|bak|utama/i.test(t)),
    inputMeta: inputMeta.slice(0, 20),
    errorCount: errors.length,
    errors,
  };
}
