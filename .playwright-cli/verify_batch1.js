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
  await page.waitForTimeout(2500);

  // Login if present
  const userIn = page.locator('input[type="text"], input[placeholder*="User"], input[placeholder*="user"]').first();
  if (await userIn.isVisible().catch(() => false)) {
    await userIn.fill('awenkaudico');
    await page.locator('input[type="password"]').first().fill('bebasmerdeka');
    await page.locator('button[type="submit"], button:has-text("Masuk"), button:has-text("Login")').first().click();
    await page.waitForTimeout(3000);
  }

  // Install rAF pause helper strictly inside test harness for crisp SwiftShader WebGL screenshots
  await page.evaluate(() => {
    const orig = window.requestAnimationFrame.bind(window);
    window.__origRAF = orig;
    window.__pausedRAF = false;
    window.__queuedRAF = [];
    window.requestAnimationFrame = (cb) => {
      if (window.__pausedRAF) {
        window.__queuedRAF.push(cb);
        return 0;
      }
      return orig(cb);
    };
    window.__waitFramesAndPause = async (n = 3) => {
      window.__pausedRAF = false;
      const q = window.__queuedRAF.splice(0);
      for (const cb of q) orig(cb);
      for (let i = 0; i < n; i++) {
        await new Promise((res) => orig(res));
      }
      window.__pausedRAF = true;
    };
    window.__resumeRAF = () => {
      window.__pausedRAF = false;
      const q = window.__queuedRAF.splice(0);
      for (const cb of q) orig(cb);
    };
  });

  const placeSelected = async (x, y, z, yawDeg) => {
    await page.evaluate(([px, py, pz, yaw]) => {
      const nums = Array.from(document.querySelectorAll('input[type="number"]'));
      const setVal = (el, val) => {
        if (!el) return;
        const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
        setter.call(el, String(val));
        el.dispatchEvent(new Event('input', { bubbles: true }));
        el.dispatchEvent(new Event('change', { bubbles: true }));
      };
      if (nums.length >= 3) {
        setVal(nums[0], px);
        setVal(nums[1], py);
        setVal(nums[2], pz);
      }
      const ranges = Array.from(document.querySelectorAll('input[type="range"]'));
      const yawSlider = ranges.find((r) => r.min === '-180' && r.max === '180');
      if (yawSlider) setVal(yawSlider, yaw);
    }, [x, y, z, yawDeg]);
    await page.waitForTimeout(200);
  };

  const openTab = async (regexText) => {
    const clicked = await page.evaluate((reStr) => {
      const re = new RegExp(reStr, 'i');
      const btns = Array.from(document.querySelectorAll('button'));
      const target = btns.find((b) => re.test((b.textContent || '').trim()));
      if (target) { target.click(); return (target.textContent || '').trim(); }
      return null;
    }, regexText);
    await page.waitForTimeout(300);
    return clicked;
  };

  const spawnItem = async (nameSubstr) => {
    const found = await page.evaluate((sub) => {
      const btns = Array.from(document.querySelectorAll('button[title]'));
      const target = btns.find((b) => {
        const t = b.getAttribute('title') || '';
        return t.includes(sub) && t.includes('Objek Utama');
      }) || btns.find((b) => (b.getAttribute('title') || '').includes(sub));
      if (target) { target.click(); return target.getAttribute('title'); }
      return null;
    }, nameSubstr);
    await page.waitForTimeout(320);
    return found;
  };

  const listAllTitles = await page.evaluate(() => {
    return Array.from(document.querySelectorAll('button'))
      .map((b) => ({ text: (b.textContent || '').trim().slice(0, 24), title: (b.getAttribute('title') || '').slice(0, 48) }))
      .filter((x) => /kendaraan|tractor|traktor|pesawat|kapal|heli|jet|trailer|sembunyikan/i.test(x.text + ' ' + x.title))
      .slice(0, 40);
  });

  // 1) Spawn Kapal Laut from already-open KENDARAAN tab
  const sKapal = await spawnItem('Kapal Laut');
  if (sKapal) await placeSelected(10.5, 0.2, 1.5, -145);

  // 2) Switch to TRACTOR tab
  const tabTractor = await openTab('^(TRACTOR|TRAKTOR)');
  const sFT = await spawnItem('Traktor Pertanian');
  if (sFT) await placeSelected(-5.0, 0.0, 0.5, 145);
  const sHT = await spawnItem('Traktor Berat');
  if (sHT) await placeSelected(0.2, 0.0, 0.5, 145);
  const sTR = await spawnItem('Trailer Bak');
  if (sTR) await placeSelected(4.8, 0.0, 0.5, 145);

  // 3) Switch to PESAWAT tab
  const tabPesawat = await openTab('^(PESAWAT|UDARA)');
  const sProp = await spawnItem('Pesawat Propeller');
  if (sProp) await placeSelected(-5.2, 3.8, -5.0, 140);
  const sJet = await spawnItem('Jet Ringan');
  if (sJet) await placeSelected(1.2, 4.4, -5.8, 140);
  const sHeli = await spawnItem('Helikopter');
  if (sHeli) await placeSelected(7.5, 4.1, -4.5, 140);

  // Hide HUD
  await page.evaluate(() => {
    const btns = Array.from(document.querySelectorAll('button[title]'));
    const hide = btns.find((b) => (b.getAttribute('title') || '').includes('Sembunyikan'));
    if (hide) hide.click();
  });
  await page.waitForTimeout(400);

  // Shot 1: Overview
  await page.evaluate(() => window.__waitFramesAndPause(4));
  await page.screenshot({ path: '.playwright-cli/batch1_overview.png', timeout: 20000 });
  await page.evaluate(() => window.__resumeRAF());

  // Shot 2: Zoom in for close-up inspection
  await page.mouse.move(640, 360);
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, -180);
    await page.waitForTimeout(80);
  }
  await page.evaluate(() => window.__waitFramesAndPause(4));
  await page.screenshot({ path: '.playwright-cli/batch1_closeup.png', timeout: 20000 });
  await page.evaluate(() => window.__resumeRAF());

  // Shot 3: Orbit right/around to inspect side & rear details
  await page.mouse.move(640, 360);
  await page.mouse.down();
  await page.mouse.move(380, 330, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(200);
  await page.evaluate(() => window.__waitFramesAndPause(4));
  await page.screenshot({ path: '.playwright-cli/batch1_orbit.png', timeout: 20000 });
  await page.evaluate(() => window.__resumeRAF());

  return {
    tabs: { tabTractor, tabPesawat },
    spawned: { sKapal, sFT, sHT, sTR, sProp, sJet, sHeli },
    errorCount: errors.length,
    warningCount: warnings.length,
    errors: errors.slice(0, 8),
    warnings: warnings.slice(0, 8),
    listAllTitles: listAllTitles.slice(0, 20),
  };
}
