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

  const setAxis = async (ax, v) => {
    await page.evaluate(([axis, val]) => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      const target = Array.from(document.querySelectorAll('input[type="number"]'))
        .find((n) => (n.previousElementSibling?.textContent || '').trim().toLowerCase() === axis);
      if (target) {
        setter.call(target, String(val));
        target.dispatchEvent(new Event('input', { bubbles: true }));
        target.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }, [ax, v]);
  };
  const setYaw = async (d) => {
    await page.evaluate((deg) => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
      const r = Array.from(document.querySelectorAll('input[type="range"]')).find((el) => el.min === '-180' && el.max === '180');
      if (r) {
        setter.call(r, String(deg));
        r.dispatchEvent(new Event('input', { bubbles: true }));
        r.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }, d);
  };
  const place = async (x, y, z, yaw) => {
    await setAxis('x', x);
    await setAxis('y', y);
    await setAxis('z', z);
    await setYaw(yaw);
    await page.waitForTimeout(180);
  };

  const clickButtonWithText = async (exactOrRe) => {
    const res = await page.evaluate((reStr) => {
      const re = new RegExp(reStr, 'i');
      const btns = Array.from(document.querySelectorAll('button'));
      const b = btns.find((x) => re.test((x.textContent || '').trim()));
      if (b) { b.click(); return (b.textContent || '').trim(); }
      return null;
    }, exactOrRe);
    await page.waitForTimeout(300);
    return res;
  };

  const clickCardByTitle = async (cardName, btnRe) => {
    const res = await page.evaluate(([name, reStr]) => {
      const re = new RegExp(reStr, 'i');
      const allCards = Array.from(document.querySelectorAll('div')).filter((d) => {
        const txt = d.textContent || '';
        return txt.includes(name) && txt.length < 340 && d.querySelectorAll('button').length >= 1;
      });
      allCards.sort((a, b) => (a.textContent || '').length - (b.textContent || '').length);
      for (const c of allCards) {
        const b = Array.from(c.querySelectorAll('button')).find((x) => re.test((x.textContent || '').trim()));
        if (b) { b.click(); return (b.textContent || '').trim(); }
      }
      return null;
    }, [cardName, btnRe]);
    await page.waitForTimeout(300);
    return res;
  };

  // 1) Tractors + Trailer (using exact '+ Tambah ke Peta' for Trailer Bak!)
  await openTab('TRACTOR');
  const rFT = await clickCardByTitle('Traktor Pertanian', 'Utama');
  if (rFT) await place(2.5, 0, 12.0, -135);
  const rHT = await clickCardByTitle('Traktor Berat', 'Utama');
  if (rHT) await place(7.5, 0, 9.5, -135);
  const rTR = await clickButtonWithText('Tambah ke Peta');
  if (rTR) await place(-2.2, 0, 14.5, -135);

  // 2) Aircraft (cleanly spaced directly above the camera line)
  await openTab('PESAWAT');
  const rJet = await clickCardByTitle('Jet Ringan', 'Utama');
  if (rJet) await place(2.8, 4.4, 7.2, -130);
  const rHeli = await clickCardByTitle('Helikopter', 'Utama');
  if (rHeli) await place(9.2, 4.2, 5.2, -125);

  // Hide HUD
  await page.evaluate(() => {
    const hide = Array.from(document.querySelectorAll('button[title]')).find((b) => (b.getAttribute('title') || '').includes('Sembunyikan'));
    if (hide) hide.click();
  });
  await page.waitForTimeout(380);

  // Shot 1: Overview of fixed Round 2 lineup
  await page.evaluate(() => window.__waitFramesAndPause(4));
  await page.screenshot({ path: '.playwright-cli/batch1_r2_overview.png', timeout: 20000 });
  await page.evaluate(() => window.__resumeRAF());

  // Shot 2: Close-up on fixed Jet Ringan + Helikopter skids
  await page.mouse.move(720, 340);
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, -230);
    await page.waitForTimeout(80);
  }
  await page.evaluate(() => window.__waitFramesAndPause(4));
  await page.screenshot({ path: '.playwright-cli/batch1_r2_air_zoom.png', timeout: 20000 });
  await page.evaluate(() => window.__resumeRAF());

  // Shot 3: Low pan/orbit slightly down/left to inspect Trailer Bak hay bales + tightened tractor fenders
  await page.mouse.move(640, 360);
  await page.mouse.down();
  await page.mouse.move(480, 290, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(200);
  await page.evaluate(() => window.__waitFramesAndPause(4));
  await page.screenshot({ path: '.playwright-cli/batch1_r2_side.png', timeout: 20000 });
  await page.evaluate(() => window.__resumeRAF());

  return {
    spawned: { rFT, rHT, rTR, rJet, rHeli },
    errorCount: errors.length,
    warningCount: warnings.length,
    errors: errors.slice(0, 5),
  };
}
