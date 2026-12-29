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
    await page.waitForTimeout(170);
  };

  const spawnCard = async (cardName, preferBtnRe) => {
    const res = await page.evaluate(([name, reStr]) => {
      const re = new RegExp(reStr, 'i');
      const allCards = Array.from(document.querySelectorAll('div')).filter((d) => {
        const txt = d.textContent || '';
        return txt.includes(name) && txt.length < 360 && d.querySelectorAll('button').length >= 1;
      });
      allCards.sort((a, b) => (a.textContent || '').length - (b.textContent || '').length);
      for (const c of allCards) {
        const b = Array.from(c.querySelectorAll('button')).find((x) => re.test((x.textContent || '').trim()));
        if (b) { b.click(); return (b.textContent || '').trim().slice(0, 28); }
      }
      return null;
    }, [cardName, preferBtnRe]);
    await page.waitForTimeout(280);
    return res;
  };

  // Spawn all 6 characters cleanly across the open foreground arc!
  await openTab('KARAKTER');
  const sSatria = await spawnCard('Satria Bintang', 'Utama');
  if (sSatria) await place(-1.8, 0, 12.2, -135);
  const sRobo = await spawnCard('RoboCop Cyber', 'Utama');
  if (sRobo) await place(0.6, 0, 10.6, -135);
  const sHero = await spawnCard('Superhero Petir', 'Utama');
  if (sHero) await place(3.0, 0, 9.2, -135);
  const sRoblox = await spawnCard('Karakter Roblox', 'Utama');
  if (sRoblox) await place(5.4, 0, 8.0, -135);
  const sNinja = await spawnCard('Ninja Katana', 'Utama');
  if (sNinja) await place(7.8, 0, 6.8, -135);
  const sMonster = await spawnCard('Monster Raksasa', 'Utama');
  if (sMonster) await place(10.8, 0, 5.4, -135);

  // Spawn all 4 farm animals right in front of the heroes!
  await openTab('ANIMAL');
  const sDog = await spawnCard('Anjing', 'Tambah ke Peta|Ke-2|Utama');
  if (sDog) await place(-0.8, 0, 14.5, -135);
  const sCow = await spawnCard('Sapi', 'Tambah ke Peta|Ke-2|Utama');
  if (sCow) await place(2.2, 0, 13.0, -135);
  const sHorse = await spawnCard('Kuda', 'Tambah ke Peta|Ke-2|Utama');
  if (sHorse) await place(5.2, 0, 11.4, -135);
  const sSheep = await spawnCard('Domba', 'Tambah ke Peta|Ke-2|Utama');
  if (sSheep) await place(8.0, 0, 10.2, -135);

  // Hide HUD
  await page.evaluate(() => {
    const hide = Array.from(document.querySelectorAll('button[title]')).find((b) => (b.getAttribute('title') || '').includes('Sembunyikan'));
    if (hide) hide.click();
  });
  await page.waitForTimeout(380);

  // Shot 1: Full Batch 2 lineup (6 heroes + 4 animals)
  await page.evaluate(() => window.__waitFramesAndPause(4));
  await page.screenshot({ path: '.playwright-cli/batch2_overview.png', timeout: 20000 });
  await page.evaluate(() => window.__resumeRAF());

  // Shot 2: Zoom into foreground animals + heroes
  await page.mouse.move(660, 420);
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, -230);
    await page.waitForTimeout(80);
  }
  await page.evaluate(() => window.__waitFramesAndPause(4));
  await page.screenshot({ path: '.playwright-cli/batch2_closeup.png', timeout: 20000 });
  await page.evaluate(() => window.__resumeRAF());

  // Shot 3: Slight orbit left/right for 3/4 side silhouette of animals + Monster + Ninja
  await page.mouse.move(640, 360);
  await page.mouse.down();
  await page.mouse.move(860, 380, { steps: 10 });
  await page.mouse.up();
  await page.waitForTimeout(200);
  await page.evaluate(() => window.__waitFramesAndPause(4));
  await page.screenshot({ path: '.playwright-cli/batch2_side.png', timeout: 20000 });
  await page.evaluate(() => window.__resumeRAF());

  return {
    spawned: { sSatria, sRobo, sHero, sRoblox, sNinja, sMonster, sDog, sCow, sHorse, sSheep },
    errorCount: errors.length,
    warningCount: warnings.length,
    errors: errors.slice(0, 6),
  };
}
