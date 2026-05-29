# amp-auto-private-threads

An [Amp](https://ampcode.com) plugin that automatically sets every new thread's
visibility to **private** on session start, with an opt-out for threads you
explicitly want to share with your workspace.

## Why this exists

If you're on an Amp **Team** workspace (i.e. not Enterprise), new threads
default to `workspace` visibility — every member of your workspace can read
them. Amp documents an `amp.defaultVisibility` setting, but it's keyed by
**repo origin**, so it only works when:

1. Your `cwd` is inside a git repo, AND
2. That repo has an `origin` remote, AND
3. You've listed that origin explicitly in `~/.config/amp/settings.json`.

This is painful if you:

- Work across many repos and don't want to enumerate each one.
- Work in directories that aren't git repos at all (e.g. a meta-workspace,
  notes folder, scratch dir).
- Want a true "default private, opt-in to share" model that Enterprise gets
  out of the box via "Private-by-default threads" but Team does not.

This plugin solves it by hooking into the `session.start` event and shelling
out to `amp threads share <id> --visibility private` for every thread it
sees. Idempotent — already-private threads stay private.

## What it does

```diagram
╭───────────────╮      ╭──────────────────────╮      ╭───────────────────────╮
│ session.start │─────▶│ amp threads export   │─────▶│ Title starts with 🔓? │
╰───────────────╯      │  <id>  (read title)  │      ╰──────────┬────────────╯
                       ╰──────────────────────╯                 │
                                                       ┌────────┴─────────┐
                                                       │                  │
                                                      Yes                 No
                                                       │                  │
                                                       ▼                  ▼
                                              ╭───────────────╮  ╭──────────────────────────────────╮
                                              │ Skip (log it) │  │ amp threads share <id>           │
                                              ╰───────────────╯  │  --visibility private            │
                                                                 ╰──────────────────────────────────╯
```

## Install

1. Make sure your Amp CLI is recent enough to support plugins
   (see [Amp Plugins docs](https://ampcode.com/manual#plugins)).
2. Copy `auto-private-threads.ts` into `~/.config/amp/plugins/`:

   ```bash
   mkdir -p ~/.config/amp/plugins
   curl -fsSL https://raw.githubusercontent.com/aseba/amp-auto-private-threads/main/auto-private-threads.ts \
     -o ~/.config/amp/plugins/auto-private-threads.ts
   ```

3. Verify it's loaded:

   ```bash
   amp plugins list
   # → ✓ /Users/you/.config/amp/plugins/auto-private-threads.ts active
   #   Events: session.start
   ```

4. Restart any open Amp CLI sessions. From now on, every new thread will be
   set to `private` automatically.

## Keep a thread shared

Sometimes you genuinely want to share a thread with your workspace (e.g. to
collaborate, hand off, or use in code review). To opt a thread out of the
auto-private behavior, **rename it so its title starts with 🔓**:

```bash
amp threads rename <thread-id> "🔓 your shared thread title"
amp threads share  <thread-id> --visibility workspace
```

The plugin checks the title on every `session.start` and skips threads whose
title begins with 🔓. You can also rename in the web UI.

## Caveats

- **`session.start` fires on every open**, not just creation. That means if
  you share a thread temporarily (without the 🔓 prefix) and later re-open
  it, the plugin will flip it back to private. Add 🔓 to keep it shared.
- **Brief window of exposure**: there's a short delay between thread
  creation and the plugin's `amp threads share` call. If a workspace member
  is actively watching the thread list, they could in principle see the
  thread title appear before it goes private.
- **Calls the `amp` CLI** in a subprocess for every session.start. This is
  cheap (sub-second) but does add a little overhead on thread open.
- **Tested on Amp Team plan only.** Behavior on Enterprise workspaces with
  workspace-level visibility controls is not verified; the plugin should be
  a no-op or redundant in that case.

## How it works (briefly)

[`auto-private-threads.ts`](auto-private-threads.ts) registers a
`session.start` handler. On each invocation it:

1. Reads the thread JSON via `amp threads export <id>` and extracts the
   `title` field.
2. If `title.startsWith('🔓')`, logs a skip and returns.
3. Otherwise runs `amp threads share <id> --visibility private`.

That's it — about 40 lines of TypeScript including comments.

## License

MIT. See [LICENSE](LICENSE).

## Background

Written by [Sebastian Alvarez](https://github.com/aseba) (CTO at
[Remotely Works](https://remotely.works)) with [Amp](https://ampcode.com),
after discovering that the documented `amp.defaultVisibility` setting
doesn't behave as expected on Team-plan workspaces and that no global
default-private option exists.

The development thread is preserved here:
<https://ampcode.com/threads/T-019e7364-0755-76b6-9e19-1a1db1531538>
