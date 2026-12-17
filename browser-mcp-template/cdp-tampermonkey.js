#!/usr/bin/env node

const http = require("http");
const child = require("child_process");

function browserTest(...args) {
  return JSON.parse(
    child.execFileSync("browser-test", ["--raw", ...args], {
      encoding: "utf8",
    }),
  );
}

const TM = "dhdgffkkebhmkfjojejmpbldmpobfkfo";
const WEBSTORE_URLS = [
  "https://chromewebstore.google.com/detail/tampermonkey/dhdgffkkebhmkfjojejmpbldmpobfkfo",
  "https://chromewebstore.google.com/detail/stylus/clngdbkpkpeebahjckkjfobafhncgmne",
  "https://chromewebstore.google.com/detail/ublock-origin-lite/ddkjiahejlhfcafbddmgiahcphecmpfh",
  "https://chromewebstore.google.com/detail/stylebot/oiaejidbmkiecgbjeifoejpgmdaleoha",
];
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const getJson = (url) =>
  new Promise((resolve, reject) => {
    http
      .get(url, { signal: AbortSignal.timeout(5000) }, (res) => {
        let data = "";
        res.setEncoding("utf8");
        res.on("error", reject);
        res.on("data", (chunk) => (data += chunk));
        res.on("end", () => {
          try {
            resolve(JSON.parse(data));
          } catch (error) {
            reject(error);
          }
        });
      })
      .on("error", reject);
  });

async function cdp(webSocketDebuggerUrl) {
  const ws = new WebSocket(webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  let id = 0;
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const msg = ++id;
      const timer = setTimeout(
        () => reject(new Error(`${method} timeout`)),
        5000,
      );
      const onMsg = (event) => {
        const data = JSON.parse(event.data);
        if (data.id !== msg) return;
        clearTimeout(timer);
        ws.removeEventListener("message", onMsg);
        if (data.error) reject(new Error(data.error.message));
        else resolve(data);
      };
      ws.addEventListener("message", onMsg);
      ws.send(JSON.stringify({ id: msg, method, params }));
    });
  return { ws, send };
}

function evalTarget(prefix, expression) {
  const page = browserTest("--pages").find(
    (t) => t.type === "page" && t.url.startsWith(prefix),
  );
  if (!page) throw new Error(`target not found: ${prefix}`);
  return browserTest("--target", page.id, "--eval", expression).value;
}

const commands = {
  "open-webstore-tabs": async () => {
    const status = browserTest("--status");
    if (!status.devtoolsAvailable)
      throw new Error("No running headless test session");
    const version = await getJson(`${status.browserUrl}/json/version`);
    const browser = await cdp(version.webSocketDebuggerUrl);
    const keep = new Set();
    try {
      for (const url of WEBSTORE_URLS) {
        const created = await browser.send("Target.createTarget", {
          url,
          background: true,
        });
        keep.add(created.result.targetId);
      }
    } finally {
      browser.ws.close();
    }
    let after = [];
    for (let i = 0; i < 50; i++) {
      after = (await getJson(`${status.browserUrl}/json/list`)).filter((page) =>
        keep.has(page.id),
      );
      if (
        after.length === WEBSTORE_URLS.length &&
        after.every((page) =>
          page.url.startsWith("https://chromewebstore.google.com/detail/"),
        )
      ) {
        break;
      }
      await delay(100);
    }
    return after.map((page) => page.url);
  },
  "webstore-urls": () => WEBSTORE_URLS,
  install: () =>
    evalTarget(
      `chrome-extension://${TM}/ask.html`,
      `(() => {
    const button = Array.from(document.querySelectorAll("input[type=button],button"))
      .find((el) => (el.value || el.innerText).trim() === "Install");
    if (!button) return { clicked: false, text: document.body.innerText.slice(0, 500) };
    button.click();
    return { clicked: true };
  })()`,
    ),
  "delete-smoke": () =>
    browserTest("--tampermonkey-delete", "Browser MCP Smoke Test"),
};

const command = process.argv[2];
if (!Object.hasOwn(commands, command)) {
  console.error(
    `Usage: ${process.argv[1]} open-webstore-tabs|webstore-urls|install|delete-smoke`,
  );
  process.exit(2);
}

Promise.resolve()
  .then(commands[command])
  .then((value) => console.log(JSON.stringify(value)))
  .catch((error) => {
    console.error(error.stack || error);
    process.exit(1);
  });
