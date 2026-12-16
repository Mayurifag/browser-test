# Browser Testing Profile

`browser-test` runs system Chrome headlessly. Use Node.js 26 and, on macOS,
Python 3 for Chrome ownership checks. The helper runs `browser-test` on `PATH`.
In a developer checkout, run `export PATH="$PWD/bin:$PATH"` from the repo root.

The clean template defaults to `~/.local/share/browser-test/profile`.
To change it, set `OPENCODE_BROWSER_TEST_TEMPLATE_PROFILE` to an absolute path.
Keep the template outside the repo. Never sign in, store personal data or run
project tests in it.

## Normal use

From the project directory:

```sh
browser-test --open '<url>'
browser-test --status
browser-test --close
```

`--open` reuses a running session. A fresh start checks extension updates and
permissions, closes the template, then copies it to
`.opencode/browser-mcp-profile/`. `--launch <url>` always resets that copy.
Use `browser-test --refresh-template` to check the template separately.

Add `--status` to page checks for extension versions, scripts, styles and
loopback access. `--inspect` groups repeated events. Use `--raw` for full
inspection events, status, target URLs or help.
`--target <id> --inspect <seconds>` always returns raw events.

## Recover missing permissions and resume the check

1. Keep the project directory, original URL and checks. If only the project
   session failed, run `browser-test --close` and retry
   `browser-test --open '<url>'` from the project. This checks the clean
   template and replaces the disposable copy. Reinstall project scripts and
   styles after a reset.
2. If the clean template needs permission, tell the user which extension and
   setting failed. Ask them to change only that setting in the clean template.
   Give them this command with the system Chrome executable and absolute
   template path filled in. Wait for them to close that window and confirm.

   ```sh
   "<Chrome executable>" --user-data-dir="<template>" chrome://extensions/
   ```

   In **Details**, enable the extension, set **Site access → On all sites**
   or turn on **Allow User Scripts** for Tampermonkey, as indicated.
   A failed template check closes headless Chrome automatically.
3. Resume the original task. From the project, repeat
   `browser-test --open '<url>'` with the original checks. It rechecks
   permissions before copying the template. For a template-only task, rerun
   `browser-test --refresh-template`. If the check still fails, report the
   remaining setting and ask for help. Never copy a failed template or repeat
   actions that already changed a live account.

## Show results

Use `browser-test --page --screenshot <path.png>`. For a live view, get
approval, run `browser-test --close` and let the user open the test URL with
the project profile before the next reset. Use the command above with the
project's `.opencode/browser-mcp-profile/` and the test URL instead. Never open
a visible window automatically, bring Chrome forward, switch desktops or
enable a debugging port for a handoff.

## Create a missing template

In a dedicated shell, go to the directory that contains this guide:
`~/.local/share/browser-test/` for an installation or `browser-mcp-template/`
in a checkout. Preserve any existing template. For a missing template only:

```sh
default="$HOME/.local/share/browser-test/profile"
export OPENCODE_BROWSER_TEST_ALLOW_TEMPLATE_PROFILE=1
export OPENCODE_BROWSER_PROFILE_DIR="${OPENCODE_BROWSER_TEST_TEMPLATE_PROFILE:-$default}"
browser-test --launch chrome://extensions/
browser-test --close
unset OPENCODE_BROWSER_TEST_ALLOW_TEMPLATE_PROFILE OPENCODE_BROWSER_PROFILE_DIR
node cdp-tampermonkey.js webstore-urls
```

Use the approved permission handoff above. The user installs and pins
Tampermonkey, Stylus, uBlock Origin Lite and Stylebot from those store links.
Check site access for all four and **Allow User Scripts** for Tampermonkey.
After Chrome closes, run `browser-test --refresh-template`.

## Smoke test

Run the test in a disposable project. Serve only `smoke-test.user.js` from
beside this guide on a free loopback port. Never serve the template directory.
Replace `<port>` below with the server port.

```sh
browser-test --open https://www.wikipedia.org/ \
  --tampermonkey-install 'http://127.0.0.1:<port>/smoke-test.user.js' \
  --wait 'html[data-browser-mcp-wikipedia-smoke-test="ok"]' \
  --eval document.title --status
browser-test --tampermonkey-delete 'Browser MCP Smoke Test'
browser-test --close
browser-test --status
```

Check the injection marker, script name and version, and loopback permission
(`allow`). Stop the server and verify the test browser closed. A new project
session must start without the smoke script.
