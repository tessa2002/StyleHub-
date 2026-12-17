const { Builder, By, until } = require("selenium-webdriver");
const assert = require("assert");
const fs = require("fs");
const path = require("path");

const results = [];
const startTime = new Date();

async function runTest(name, fn) {
  const t0 = Date.now();
  try {
    await fn();
    const duration = Date.now() - t0;
    results.push({ name, status: "PASS", duration, error: null });
    console.log(`✅ PASS: ${name} (${duration}ms)`);
  } catch (err) {
    const duration = Date.now() - t0;
    results.push({ name, status: "FAIL", duration, error: err.message });
    console.error(`❌ FAIL: ${name} — ${err.message}`);
  }
}

(async function styleHubUITests() {
  let driver = await new Builder().forBrowser("chrome").build();

  try {
    // TEST 1: Signup page shows Create Account button
    await runTest("Signup page shows Create Account button", async () => {
      await driver.get("http://localhost:3000/signup");
      let btn = await driver.findElement(By.xpath("//button[contains(text(),'Create Account')]"));
      assert(btn);
    });

    // TEST 2: Login page renders
    await runTest("Login page renders Login button", async () => {
      await driver.get("http://localhost:3000/login");
      let btn = await driver.findElement(By.xpath("//button[contains(text(),'Login')]"));
      assert(btn);
    });

    // TEST 3: Dashboard page loads
    await runTest("Dashboard page loads", async () => {
      await driver.get("http://localhost:3000/dashboard");
      let body = await driver.findElement(By.tagName("body"));
      assert(body);
    });

    // TEST 4: Orders page loads
    await runTest("Orders page loads", async () => {
      await driver.get("http://localhost:3000/orders");
      let body = await driver.findElement(By.tagName("body"));
      assert(body);
    });

    // TEST 5: Login and open profile page
    await runTest("Login and view profile page", async () => {
      await driver.get("http://localhost:3000/login");
      await driver.findElement(By.css("input[type='email']")).sendKeys("test@stylehub.com");
      await driver.findElement(By.css("input[type='password']")).sendKeys("123456");
      await driver.findElement(By.css("button[type='submit']")).click();
      await driver.get("http://localhost:3000/profile");
      let el = await driver.wait(
        until.elementLocated(By.css(".user-name, [data-testid='user-name']")),
        5000
      );
      assert(el);
    });

    // TEST 6: Notifications page loads
    await runTest("Notifications page loads", async () => {
      await driver.get("http://localhost:3000/notifications");
      let body = await driver.findElement(By.tagName("body"));
      assert(body);
    });

  } finally {
    await driver.quit();
    generateReport();
  }
})();

function generateReport() {
  const endTime = new Date();
  const totalDuration = endTime - startTime;
  const passed = results.filter(r => r.status === "PASS").length;
  const failed = results.filter(r => r.status === "FAIL").length;

  const rows = results.map(r => `
    <tr class="${r.status === "PASS" ? "pass" : "fail"}">
      <td>${r.name}</td>
      <td><span class="badge ${r.status === "PASS" ? "badge-pass" : "badge-fail"}">${r.status}</span></td>
      <td>${r.duration}ms</td>
      <td class="error-msg">${r.error ? escapeHtml(r.error) : "—"}</td>
    </tr>`).join("");

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0"/>
  <title>StyleHub UI Test Report</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', sans-serif; background: #f0f2f5; color: #333; }
    header {
      background: linear-gradient(135deg, #1a1a2e, #16213e);
      color: white; padding: 30px 40px;
    }
    header h1 { font-size: 28px; letter-spacing: 1px; }
    header p { margin-top: 6px; opacity: 0.7; font-size: 14px; }
    .summary {
      display: flex; gap: 20px; padding: 30px 40px; flex-wrap: wrap;
    }
    .card {
      background: white; border-radius: 12px; padding: 20px 30px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.08); flex: 1; min-width: 160px;
      text-align: center;
    }
    .card .label { font-size: 13px; color: #888; margin-bottom: 8px; text-transform: uppercase; letter-spacing: 0.5px; }
    .card .value { font-size: 36px; font-weight: 700; }
    .card.total .value { color: #1a1a2e; }
    .card.pass .value { color: #22c55e; }
    .card.fail .value { color: #ef4444; }
    .card.time .value { font-size: 24px; color: #6366f1; }
    .table-wrap { padding: 0 40px 40px; }
    table { width: 100%; border-collapse: collapse; background: white;
      border-radius: 12px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.08); }
    thead { background: #1a1a2e; color: white; }
    thead th { padding: 14px 18px; text-align: left; font-size: 13px; letter-spacing: 0.5px; }
    tbody tr { border-bottom: 1px solid #f0f0f0; transition: background 0.2s; }
    tbody tr:hover { background: #fafafa; }
    tbody tr.fail { background: #fff5f5; }
    tbody tr.fail:hover { background: #fee2e2; }
    td { padding: 14px 18px; font-size: 14px; vertical-align: top; }
    .badge { padding: 4px 12px; border-radius: 20px; font-size: 12px; font-weight: 600; }
    .badge-pass { background: #dcfce7; color: #16a34a; }
    .badge-fail { background: #fee2e2; color: #dc2626; }
    .error-msg { color: #dc2626; font-size: 12px; font-family: monospace; word-break: break-word; }
    .progress-bar-wrap { padding: 0 40px 10px; }
    .progress-bar { height: 8px; background: #e5e7eb; border-radius: 99px; overflow: hidden; }
    .progress-fill { height: 100%; border-radius: 99px;
      background: linear-gradient(90deg, #22c55e, #16a34a); transition: width 0.5s; }
    footer { text-align: center; padding: 20px; color: #aaa; font-size: 12px; }
  </style>
</head>
<body>
  <header>
    <h1>🧵 StyleHub UI Test Report</h1>
    <p>Generated: ${endTime.toLocaleString()} &nbsp;|&nbsp; Duration: ${(totalDuration / 1000).toFixed(2)}s</p>
  </header>

  <div class="summary">
    <div class="card total"><div class="label">Total Tests</div><div class="value">${results.length}</div></div>
    <div class="card pass"><div class="label">Passed</div><div class="value">${passed}</div></div>
    <div class="card fail"><div class="label">Failed</div><div class="value">${failed}</div></div>
    <div class="card time"><div class="label">Total Time</div><div class="value">${(totalDuration / 1000).toFixed(2)}s</div></div>
  </div>

  <div class="progress-bar-wrap">
    <div class="progress-bar">
      <div class="progress-fill" style="width: ${Math.round((passed / results.length) * 100)}%"></div>
    </div>
    <p style="font-size:12px;color:#888;margin-top:6px;">${Math.round((passed / results.length) * 100)}% pass rate</p>
  </div>

  <div class="table-wrap">
    <table>
      <thead>
        <tr>
          <th>Test Name</th>
          <th>Status</th>
          <th>Duration</th>
          <th>Error</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  </div>

  <footer>StyleHub Selenium UI Tests &mdash; Automated Report</footer>
</body>
</html>`;

  const reportPath = path.join(__dirname, "stylehub_test_report.html");
  fs.writeFileSync(reportPath, html, "utf8");
  console.log(`\n📊 HTML report saved: ${reportPath}`);
}

function escapeHtml(str) {
  return str.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
}
