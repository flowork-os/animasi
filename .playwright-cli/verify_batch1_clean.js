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
  await page.waitForTimeout(2400);

  const userIn = page.locator('input[type="text"], input[placeholder*="User"], input[placeholder*="user"]').first();
  if (await userIn.isVisible().catch(() => false)) {
    await userIn.fill('awenkaudico');
    await page.locator('input[type="password"]').first().fill('bebasmerdeka');
    await page.locator('button[type="submit"], button:has-text("Masuk"), button:has-text("Login")').first().click();
    await page.waitForTimeout(3000);
  }

  await page.evaluate(() => {
    const orig = window.requestAnimationFrame.bind(window);
    window.__pausedRAF = false;
    window.__queuedRAF = [];
    window.requestAnimationFrame = (cb) => {
      if (window.__pausedRAF) { window.__queuedRAF.push(cb); return 0; }
      return orig(cb);
    };
    window.__waitFramesAndPause = async (n = 4) => {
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

  const openTab = async (name) => {
    await page.evaluate((n) => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) => (b.textContent || '').trim() === n);
      if (btn) btn.click();
    }, name);
    await page.waitForTimeout(280);
  };

  const setVal = async (axis, val) => {
    await page.evaluate(([ax, v]) => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      const nums = Array.from(document.querySelectorAll('input[type="number"]'));
      const target = nums.find((n) => (n.previousElementSibling?.textContent || '').trim().toLowerCase() === ax);
      if (target) {
        setter.call(target, String(v));
        target.dispatchEvent(new Event('input', { bubbles: true }));
        target.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }, [axis, val]);
  };

  const setYaw = async (deg) => {
    await page.evaluate((d) => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      const r = Array.from(document.querySelectorAll('input[type="range"]')).find((el) => el.min === '-180' && el.max === '180');
      if (r) {
        setter.call(r, String(d));
        r.dispatchEvent(new Event('input', { bubbles: true }));
        r.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }, deg);
  };

  const place = async (x, y, z, yaw) => {
    await setVal('x', x);
    await setVal('y', y);
    await setVal('z', z);
    await setYaw(yaw);
    await page.waitForTimeout(200);
  };

  const clickCardAdd = async (cardTitle) => {
    const ok = await page.evaluate((title) => {
      // Find card containing exact heading text
      const allCards = Array.from(document.querySelectorAll('div')).filter((d) => {
        const txt = (d.textContent || '');
        return txt.includes(title) && txt.length < 300;
      });
      // Prefer innermost card with a button inside
      allCards.sort((a, b) => (a.textContent || '').length - (b.textContent || '').length);
      for (const c of allCards) {
        const btns = Array.from(c.querySelectorAll('button'));
        const add = btns.find((b) => /Tambah ke Peta|Ke-2|Utama/i.test(b.textContent || ''));
        if (add) { add.click(); return (add.textContent || '').trim(); }
      }
      return null;
    }, cardTitle);
    await page.waitForTimeout(320);
    return ok;
  };

  // Switch to clean night-free flat/bright map? Actually staying on default map is great if we use open front-right meadow OR let's switch to "Padang Rumput" / "Lembah Hijau" if empty — let's check PETA tab first? No, default map shows the grass + asphalt road nicely right around x: 2..14, z: 14..24!
  // Let's also spawn all 7 neatly in a clean diagonal arc in the foreground meadow (camera looks from (-+, +, +) toward (0,0,0), so foreground is positive Z!).
  // Wait: let's look at batch1_ui_check.png: Dump truck is on the road going from (-,+) to (+,-). Green SUV is left-of-road, red car is right-of-road.
  // Clear green foreground zone: x: -6 to +12, z: 6 to 16!

  // 1) Tractors + Trailer (in foreground right next to road, nicely spaced!)
  await openTab('TRACTOR');
  const rFT = await clickCardAdd('Traktor Pertanian');
  if (rFT) await place(4.5, 0, 12.5, -135);
  const rHT = await clickCardAdd('Traktor Berat');
  if (rHT) await place(9.0, 0, 10.0, -135);
  const rTR = await clickCardAdd('Trailer Bak');
  if (rTR) await place(0.2, 0, 15.0, -135);

  // 2) Kapal Laut (right behind the tractors so its majestic hull & turret are crystal clear)
  await openTab('KENDARAAN');
  const rKapal = await clickCardAdd('Kapal Laut');
  if (rKapal) await place(13.5, 0.0, 4.5, -130);

  // 3) Aircraft (floating cleanly above the lineup!)
  await openTab('PESAWAT');
  const rProp = await clickCardAdd('Pesawat Propeller');
  if (rProp) await place(-2.5, 4.2, 8.5, -130);
  const rJet = await clickCardAdd('Jet Ringan');
  if (rJet) await place(4.0, 4.8, 6.2, -130);
  const rHeli = await clickCardAdd('Helikopter');
  if (rHeli) await place(10.0, 4.4, 3.8, -130);

  // Hide HUD completely so we see 100% pure 3D viewport
  await page.evaluate(() => {
    const hide = Array.from(document.querySelectorAll('button[title]')).find((b) => (b.getAttribute('title') || '').includes('Sembunyikan'));
    if (hide) hide.click();
  });
  await page.waitForTimeout(380);

  // Shot 1: Wide Batch 1 lineup
  await page.evaluate(() => window.__waitFramesAndPause(4));
  await page.screenshot({ path: '.playwright-cli/batch1_lineup.png', timeout: 20000 });
  await page.evaluate(() => window.__resumeRAF());

  // Shot 2: Pan/Zoom into foreground Tractors + Trailer + Aircraft
  await page.mouse.move(700, 420);
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, -220);
    await page.waitForTimeout(80);
  }
  await page.evaluate(() => window.__waitFramesAndPause(4));
  await page.screenshot({ path: '.playwright-cli/batch1_tractors_zoom.png', timeout: 20000 });
  await page.evaluate(() => window.__resumeRAF());

  // Shot 3: Orbit right/low to check wheels, dozer blade, hay bales, rotor blades, ship superstructure
  await page.mouse.move(640, 360);
  await page.mouse.down();
  await page.mouse.move(900, 420, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(200);
  await page.evaluate(() => window.__waitFramesAndPause(4));
  await page.screenshot({ path: '.playwright-cli/batch1_angle.png', timeout: 20000 });
  await page.evaluate(() => window.__resumeRAF());

  // Shot 4: Close-up from opposite front-quarter angle
  await page.mouse.move(640, 360);
  await page.mouse.down();
  await page.mouse.move(280, 360, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(200);
  await page.evaluate(() => window.__waitFramesAndPause(4));
  await page.screenshot({ path: '.playwright-cli/batch1_front.png', timeout: 20000 });
  await page.evaluate(() => window.__resumeRAF());

  return {
    spawned: { rFT, rHT, rTR, rKapal, rProp, rJet, rHeli },
    errorCount: errors.length,
    warningCount: warnings.length,
    errors: errors.slice(0, 5),
    warnings: warnings.slice(0, 5),
  };
}
