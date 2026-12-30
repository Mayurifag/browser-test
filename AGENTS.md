# browser-test

Use this CLI to check userscripts and userstyles in headless Chrome with real extensions.
Each project gets a disposable copy of a clean template. This keeps installs
in one project from changing another project's tests.

- CLI → `bin/browser-test`. Preserve the flags, JSON output and environment overrides.
- Template setup, permission recovery and smoke test → `browser-mcp-template/GENERATE.md`.
- Keep profiles out of Git. Never test in the template or a personal profile.
- Verify Chrome ownership before attaching or stopping it. Keep profile path
  and lock checks before resets.
- Use `--close` after a test. Never open a visible browser automatically.
- Before committing, run `npm ci --ignore-scripts`, `npm run lint` and
  `bin/browser-test --help --raw`.

## Dotfiles

For CLI or template changes, follow `~/airules/chezmoi.md`. Update the release
and checksum in the dotfiles at `.chezmoiexternals/browser-test.toml.tmpl`.
Check whether local patches still apply. Apply the affected files and run the
smoke test with the installed `browser-test` in a disposable project.
