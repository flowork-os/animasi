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
    await page.waitForTimeout(320);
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

  await openTab('ANIMAL');
  const animalCards = await page.evaluate(() => {
    const out = [];
    for (const name of ['Anjing', 'Sapi', 'Kuda', 'Domba']) {
      const btns = Array.from(document.querySelectorAll('button')).filter((b) => (b.textContent || '').includes(name));
      out.push({ name, count: btns.length, sample: btns[0]?.textContent?.trim()?.slice(0, 40) || null });
    }
    return out;
  });

  // Click each animal card directly (its outer card is clickable or has '+' button)
  const spawnAnimal = async (name) => {
    const ok = await page.evaluate((n) => {
      const btns = Array.from(document.querySelectorAll('button'));
      const exact = btns.find((b) => {
        const t = (b.textContent || '');
        return t.includes(n) && /Tambah/i.test(t);
      });
      if (exact) { exact.click(); return exact.textContent.trim().slice(0, 32); }
      return null;
    }, name);
    await page.waitForTimeout(300);
    return ok;
  };

  const aDog = await spawnAnimal('Anjing');
  if (aDog) await place(0.5, 0, 12.2, -135);
  const aCow = await spawnAnimal('Sapi');
  if (aCow) await place(2.8, 0, 11.0, -130);
  const aHorse = await spawnAnimal('Kuda');
  if (aHorse) await place(5.6, 0, 9.6, -130);
  const aSheep = await spawnAnimal('Domba');
  if (aSheep) await place(8.0, 0, 8.4, -130);

  // Also grab Ninja & Monster slightly behind them for crisp close-up check
  await openTab('KARAKTER');
  const spawnHero = async (name) => {
    const ok = await page.evaluate((n) => {
      const divs = Array.from(document.querySelectorAll('div')).filter((d) => {
        const t = d.textContent || '';
        return t.includes(n) && t.length < 340 && d.querySelectorAll('button').length >= 1;
      });
      divs.sort((a, b) => (a.textContent || '').length - (b.textContent || '').length);
      for (const c of divs) {
        const b = Array.from(c.querySelectorAll('button')).find((x) => /Utama/i.test(x.textContent || ''));
        if (b) { b.click(); return b.textContent.trim(); }
      }
      return null;
    }, name);
    await page.waitForTimeout(300);
    return ok;
  };
  const hNinja = await spawnHero('Ninja Katana');
  if (hNinja) await place(2.0, 0, 7.2, -135);
  const hMonster = await spawnHero('Monster Raksasa');
  if (hMonster) await place(5.2, 0, 5.8, -135);

  await page.evaluate(() => {
    const hide = Array.from(document.querySelectorAll('button[title]')).find((b) => (b.getAttribute('title') || '').includes('Sembunyikan'));
    if (hide) hide.click();
  });
  await page.waitForTimeout(380);

  await page.evaluate(() => window.__waitFramesAndPause(4));
  await page.screenshot({ path: '.playwright-cli/batch2_animals_overview.png', timeout: 20000 });
  await page.evaluate(() => window.__resumeRAF());

  // Zoom straight onto animals + heroes
  await page.mouse.move(680, 420);
  for (let i = 0; i < 6; i++) {
    await page.mouse.wheel(0, -240);
    await page.waitForTimeout(80);
  }
  await page.evaluate(() => window.__waitFramesAndPause(4));
  await page.screenshot({ path: '.playwright-cli/batch2_animals_zoom.png', timeout: 20000 });
  await page.evaluate(() => window.__resumeRAF());

  return {
    animalCards,
    spawned: { aDog, aCow, aHorse, aSheep, hNinja, hMonster },
    errorCount: errors.length,
    warningCount: warnings.length,
    errors: errors.slice(0, 5),
  };
}
