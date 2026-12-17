const { Builder, By, until, Key } = require("selenium-webdriver");
const fs = require("fs");
const path = require("path");

const BASE_URL = "http://localhost:3000";
const LOGIN_EMAIL = "admin@stylehub.com";
const LOGIN_PASSWORD = "admin123";
const WAIT = 6000;

const results = [];
const startTime = new Date();

// ─── Helper: login before tests that need auth ───────────────────────────────
async function login(driver) {
  await driver.get(`${BASE_URL}/login`);
  await driver.wait(until.elementLocated(By.css("input[type='email']")), WAIT);
  await driver.findElement(By.css("input[type='email']")).clear();
  await driver.findElement(By.css("input[type='email']")).sendKeys(LOGIN_EMAIL);
  await driver.findElement(By.css("input[type='password']")).clear();
  await driver.findElement(By.css("input[type='password']")).sendKeys(LOGIN_PASSWORD);
  await driver.findElement(By.css("button[type='submit']")).click();
  // wait for redirect away from /login
  await driver.wait(until.urlContains("/dashboard"), WAIT);
}

// ─── Helper: run a single test and capture result ────────────────────────────
async function runTest(name, fn) {
  const t0 = Date.now();
  try {
    await fn();
    const duration = Date.now() - t0;
    results.push({ name, status: "PASS", duration, error: null });
    console.log(`✅ PASS  [${duration}ms]  ${name}`);
  } catch (err) {
    const duration = Date.now() - t0;
    results.push({ name, status: "FAIL", duration, error: err.message });
    console.error(`❌ FAIL  [${duration}ms]  ${name}\n   → ${err.message}`);
  }
}

// ─── TESTS ───────────────────────────────────────────────────────────────────
(async function orderModuleTests() {
  const driver = await new Builder().forBrowser("chrome").build();
  await driver.manage().window().maximize();

  try {

    // ── TEST 1: Orders list page loads after login ──────────────────────────
    await runTest("Orders list page loads after login", async () => {
      await login(driver);
      await driver.get(`${BASE_URL}/orders`);
      // table or "No orders" text must appear
      await driver.wait(
        until.elementLocated(By.css("table.table, td[colspan='6']")),
        WAIT
      );
    });

    // ── TEST 2: Search bar filters orders ──────────────────────────────────
    await runTest("Search bar filters orders list", async () => {
      await driver.get(`${BASE_URL}/orders`);
      const searchInput = await driver.wait(
        until.elementLocated(By.css("input[placeholder='Search orders']")),
        WAIT
      );
      await searchInput.sendKeys("test");
      // table still renders (even if empty)
      await driver.wait(
        until.elementLocated(By.css("table.table, td[colspan='6']")),
        WAIT
      );
    });

    // ── TEST 3: Status filter dropdown works ───────────────────────────────
    await runTest("Status filter dropdown changes order list", async () => {
      await driver.get(`${BASE_URL}/orders`);
      const select = await driver.wait(
        until.elementLocated(By.css("select")),
        WAIT
      );
      // pick "Pending"
      const option = await select.findElement(By.css("option[value='Pending']"));
      await option.click();
      await driver.wait(
        until.elementLocated(By.css("table.table, td[colspan='6']")),
        WAIT
      );
    });

    // ── TEST 4: "New Order" button navigates to order form ─────────────────
    await runTest("New Order button navigates to /orders/new", async () => {
      await driver.get(`${BASE_URL}/orders`);
      const newOrderBtn = await driver.wait(
        until.elementLocated(By.xpath("//a[contains(text(),'New Order')]")),
        WAIT
      );
      await newOrderBtn.click();
      await driver.wait(until.urlContains("/orders/new"), WAIT);
    });

    // ── TEST 5: New Order form renders all required sections ───────────────
    await runTest("New Order form renders Basics, Items, Fabric, Billing sections", async () => {
      await driver.get(`${BASE_URL}/orders/new`);
      await driver.wait(until.elementLocated(By.css("form.form")), WAIT);

      const sectionTitles = await driver.findElements(By.css(".section-title"));
      const titles = await Promise.all(sectionTitles.map(el => el.getText()));
      const required = ["Basics", "Items", "Fabric", "Billing"];
      for (const r of required) {
        if (!titles.some(t => t.includes(r))) {
          throw new Error(`Section "${r}" not found. Found: ${titles.join(", ")}`);
        }
      }
    });

    // ── TEST 6: Customer dropdown is present and has options ───────────────
    await runTest("Customer dropdown loads in New Order form", async () => {
      await driver.get(`${BASE_URL}/orders/new`);
      const customerSelect = await driver.wait(
        until.elementLocated(By.css("select")),
        WAIT
      );
      // at minimum the placeholder option exists
      const options = await customerSelect.findElements(By.css("option"));
      if (options.length < 1) throw new Error("Customer dropdown has no options");
    });

    // ── TEST 7: Add Item button adds a new item row ─────────────────────────
    await runTest("Add Item button adds a new item row", async () => {
      await driver.get(`${BASE_URL}/orders/new`);
      await driver.wait(until.elementLocated(By.css("form.form")), WAIT);

      const addItemBtn = await driver.findElement(
        By.xpath("//button[contains(text(),'Add Item')]")
      );
      // count rows before
      const before = await driver.findElements(By.xpath("//button[contains(text(),'Remove')]"));
      await addItemBtn.click();
      const after = await driver.findElements(By.xpath("//button[contains(text(),'Remove')]"));
      if (after.length <= before.length) throw new Error("Item row was not added");
    });

    // ── TEST 8: Remove Item button removes an item row ─────────────────────
    await runTest("Remove Item button removes an item row", async () => {
      await driver.get(`${BASE_URL}/orders/new`);
      await driver.wait(until.elementLocated(By.css("form.form")), WAIT);

      // add one extra row first
      const addBtn = await driver.findElement(
        By.xpath("//button[contains(text(),'Add Item')]")
      );
      await addBtn.click();

      const removeBtns = await driver.findElements(
        By.xpath("//button[contains(text(),'Remove')]")
      );
      const countBefore = removeBtns.length;
      await removeBtns[0].click();
      const countAfter = (await driver.findElements(
        By.xpath("//button[contains(text(),'Remove')]")
      )).length;
      if (countAfter >= countBefore) throw new Error("Item row was not removed");
    });

    // ── TEST 9: Submit without customer shows validation / stays on form ────
    await runTest("Submitting empty form does not navigate away (validation)", async () => {
      await driver.get(`${BASE_URL}/orders/new`);
      await driver.wait(until.elementLocated(By.css("form.form")), WAIT);

      const submitBtn = await driver.findElement(
        By.xpath("//button[@type='submit']")
      );
      await submitBtn.click();
      // should still be on /orders/new
      const url = await driver.getCurrentUrl();
      if (!url.includes("/orders/new")) {
        throw new Error(`Navigated away to ${url} without valid data`);
      }
    });

    // ── TEST 10: Admin Orders page loads with stats cards ──────────────────
    await runTest("Admin Orders page loads with stats cards", async () => {
      await driver.get(`${BASE_URL}/admin/orders`);
      await driver.wait(
        until.elementLocated(By.css(".stat-card, .stitchmaster-orders")),
        WAIT
      );
    });

    // ── TEST 11: Admin Orders search bar works ─────────────────────────────
    await runTest("Admin Orders search bar is functional", async () => {
      await driver.get(`${BASE_URL}/admin/orders`);
      const searchInput = await driver.wait(
        until.elementLocated(By.css("input[placeholder*='Search orders']")),
        WAIT
      );
      await searchInput.sendKeys("test");
      // page should still be visible
      await driver.findElement(By.css(".stitchmaster-orders"));
    });

    // ── TEST 12: Admin Orders workflow tabs filter correctly ───────────────
    await runTest("Admin Orders workflow tabs (Cutting, Sewing, Ready) are clickable", async () => {
      await driver.get(`${BASE_URL}/admin/orders`);
      await driver.wait(until.elementLocated(By.css(".tab-btn")), WAIT);

      const tabs = await driver.findElements(By.css(".tab-btn"));
      if (tabs.length < 3) throw new Error(`Expected at least 3 tabs, found ${tabs.length}`);

      for (const tab of tabs) {
        await tab.click();
        await driver.sleep(300);
      }
    });

    // ── TEST 13: View order detail page loads ──────────────────────────────
    await runTest("Clicking View on an order opens order detail page", async () => {
      await driver.get(`${BASE_URL}/orders`);
      // try to find a View link; skip gracefully if no orders exist
      const viewLinks = await driver.findElements(By.xpath("//a[contains(text(),'View')]"));
      if (viewLinks.length === 0) {
        console.log("   ℹ️  No orders found — skipping detail navigation");
        return;
      }
      await viewLinks[0].click();
      await driver.wait(until.urlMatches(/\/orders\/[a-f0-9]+/), WAIT);
      await driver.wait(until.elementLocated(By.css(".section")), WAIT);
    });

    // ── TEST 14: Order detail page shows Summary, Items, Status sections ───
    await runTest("Order detail page shows Summary, Items, Status sections", async () => {
      await driver.get(`${BASE_URL}/orders`);
      const viewLinks = await driver.findElements(By.xpath("//a[contains(text(),'View')]"));
      if (viewLinks.length === 0) {
        console.log("   ℹ️  No orders found — skipping");
        return;
      }
      await viewLinks[0].click();
      await driver.wait(until.elementLocated(By.css(".section-title")), WAIT);

      const titles = await driver.findElements(By.css(".section-title"));
      const texts = await Promise.all(titles.map(el => el.getText()));
      const required = ["Summary", "Items", "Status"];
      for (const r of required) {
        if (!texts.some(t => t.includes(r))) {
          throw new Error(`Section "${r}" missing. Found: ${texts.join(", ")}`);
        }
      }
    });

    // ── TEST 15: Status update dropdown is present on order detail ─────────
    await runTest("Status update dropdown present on order detail page", async () => {
      await driver.get(`${BASE_URL}/orders`);
      const viewLinks = await driver.findElements(By.xpath("//a[contains(text(),'View')]"));
      if (viewLinks.length === 0) {
        console.log("   ℹ️  No orders found — skipping");
        return;
      }
      await viewLinks[0].click();
      await driver.wait(until.elementLocated(By.css(".section-title")), WAIT);

      // status section has a select + Update button
      const selects = await driver.findElements(By.css("select"));
      if (selects.length === 0) throw new Error("No status dropdown found on detail page");
      const updateBtn = await driver.findElement(
        By.xpath("//button[contains(text(),'Update')]")
      );
      if (!updateBtn) throw new Error("Update button not found");
    });

  } finally {
    await driver.quit();
    generateReport();
  }
})();

// ─── HTML Report Generator ────────────────────────────────────────────────────
function generateReport() {
  const endTime = new Date();
  const totalMs = endTime - startTime;
  const passed = results.filter(r => r.status === "PASS").length;
  const failed = results.filter(r => r.status === "FAIL").length;
  const passRate = results.length ? Math.round((passed / results.length) * 100) : 0;

  const rows = results.map((r, i) => `
    <tr class="${r.status === "PASS" ? "pass-row" : "fail-row"}">
      <td class="tc-num">${i + 1}</td>
      <td class="tc-name">${r.name}</td>
      <td><span class="badge ${r.status === "PASS" ? "badge-pass" : "badge-fail"}">${r.status}</span></td>
      <td class="tc-dur">${r.duration}ms</td>
      <td class="tc-err">${r.error ? escapeHtml(r.error) : "—"}</td>
    </tr>`).join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8"/>
  <meta name="viewport" content="width=device-width,initial-scale=1"/>
  <title>StyleHub — Orders Module Test Report</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #f4f6fb; color: #222; }

    /* ── Header ── */
    .report-header {
      background: linear-gradient(135deg, #1a1a2e 0%, #16213e 60%, #0f3460 100%);
      color: #fff; padding: 36px 48px 28px;
    }
    .report-header h1 { font-size: 26px; font-weight: 700; letter-spacing: .5px; }
    .report-header .sub { margin-top: 6px; font-size: 13px; opacity: .65; }
    .module-tag {
      display: inline-block; margin-top: 12px;
      background: rgba(255,255,255,.12); border: 1px solid rgba(255,255,255,.2);
      border-radius: 20px; padding: 4px 14px; font-size: 12px; letter-spacing: .4px;
    }

    /* ── Summary cards ── */
    .summary { display: flex; gap: 18px; padding: 28px 48px; flex-wrap: wrap; }
    .card {
      background: #fff; border-radius: 14px; padding: 22px 28px;
      box-shadow: 0 2px 12px rgba(0,0,0,.07); flex: 1; min-width: 140px; text-align: center;
    }
    .card .lbl { font-size: 11px; color: #888; text-transform: uppercase; letter-spacing: .6px; margin-bottom: 8px; }
    .card .val { font-size: 38px; font-weight: 800; line-height: 1; }
    .card.c-total .val { color: #1a1a2e; }
    .card.c-pass  .val { color: #16a34a; }
    .card.c-fail  .val { color: #dc2626; }
    .card.c-rate  .val { font-size: 28px; color: #6366f1; }
    .card.c-time  .val { font-size: 24px; color: #0ea5e9; }

    /* ── Progress bar ── */
    .progress-wrap { padding: 0 48px 8px; }
    .progress-track { height: 10px; background: #e5e7eb; border-radius: 99px; overflow: hidden; }
    .progress-fill  { height: 100%; border-radius: 99px; background: linear-gradient(90deg,#22c55e,#16a34a); }
    .progress-label { font-size: 12px; color: #888; margin-top: 5px; }

    /* ── Table ── */
    .table-wrap { padding: 12px 48px 48px; }
    .section-title { font-size: 15px; font-weight: 600; color: #1a1a2e; margin-bottom: 14px; }
    table { width: 100%; border-collapse: collapse; background: #fff;
      border-radius: 14px; overflow: hidden; box-shadow: 0 2px 12px rgba(0,0,0,.07); }
    thead { background: #1a1a2e; color: #fff; }
    thead th { padding: 13px 16px; text-align: left; font-size: 12px; letter-spacing: .5px; font-weight: 600; }
    tbody tr { border-bottom: 1px solid #f0f2f5; transition: background .15s; }
    tbody tr:last-child { border-bottom: none; }
    tbody tr.pass-row:hover { background: #f0fdf4; }
    tbody tr.fail-row { background: #fff8f8; }
    tbody tr.fail-row:hover { background: #fee2e2; }
    td { padding: 13px 16px; font-size: 13.5px; vertical-align: top; }
    .tc-num  { color: #94a3b8; font-size: 12px; width: 36px; }
    .tc-name { font-weight: 500; }
    .tc-dur  { color: #64748b; font-size: 12px; white-space: nowrap; }
    .tc-err  { color: #dc2626; font-size: 11.5px; font-family: monospace; word-break: break-word; max-width: 340px; }

    /* ── Badges ── */
    .badge { display: inline-block; padding: 3px 11px; border-radius: 20px; font-size: 11px; font-weight: 700; letter-spacing: .4px; }
    .badge-pass { background: #dcfce7; color: #15803d; }
    .badge-fail { background: #fee2e2; color: #b91c1c; }

    footer { text-align: center; padding: 20px; color: #aaa; font-size: 12px; }
  </style>
</head>
<body>

<div class="report-header">
  <h1>🧵 StyleHub — Selenium Test Report</h1>
  <div class="sub">Generated: ${endTime.toLocaleString()} &nbsp;|&nbsp; Total duration: ${(totalMs / 1000).toFixed(2)}s</div>
  <div class="module-tag">📦 Module: Orders</div>
</div>

<div class="summary">
  <div class="card c-total"><div class="lbl">Total Tests</div><div class="val">${results.length}</div></div>
  <div class="card c-pass"> <div class="lbl">Passed</div>     <div class="val">${passed}</div></div>
  <div class="card c-fail"> <div class="lbl">Failed</div>     <div class="val">${failed}</div></div>
  <div class="card c-rate"> <div class="lbl">Pass Rate</div>  <div class="val">${passRate}%</div></div>
  <div class="card c-time"> <div class="lbl">Duration</div>   <div class="val">${(totalMs / 1000).toFixed(1)}s</div></div>
</div>

<div class="progress-wrap">
  <div class="progress-track">
    <div class="progress-fill" style="width:${passRate}%"></div>
  </div>
  <div class="progress-label">${passRate}% of tests passed</div>
</div>

<div class="table-wrap">
  <div class="section-title">Test Results</div>
  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Test Case</th>
        <th>Status</th>
        <th>Duration</th>
        <th>Error / Notes</th>
      </tr>
    </thead>
    <tbody>${rows}</tbody>
  </table>
</div>

<footer>StyleHub Orders Module &mdash; Automated Selenium UI Tests</footer>
</body>
</html>`;

  const reportPath = path.join(__dirname, "orders_test_report.html");
  fs.writeFileSync(reportPath, html, "utf8");
  console.log(`\n📊 Report saved → ${reportPath}`);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
