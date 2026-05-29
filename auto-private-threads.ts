import type { PluginAPI } from '@ampcode/plugin'

/**
 * Auto-flip every new thread to `private` visibility on session start.
 *
 * Workaround for Amp Team-plan limitation: there is no global default-private
 * setting; `amp.defaultVisibility` is keyed by repo origin and does not apply
 * when the cwd has no git origin (e.g. ~/Projects/CTO).
 *
 * Threads whose title starts with 🔓 are SKIPPED — use that prefix to mark
 * a thread you want to keep shared with the workspace (rename via
 * `amp threads rename <id> "🔓 ..."` or the web UI).
 */
const SHARED_PREFIX = '🔓'

export default function (amp: PluginAPI) {
  amp.on('session.start', async (event, ctx) => {
    const threadId = event.thread.id
    try {
      // Look up the thread title to honor the 🔓 opt-out.
      const exportResult = await amp.$`amp threads export ${threadId}`
      let title = ''
      if (exportResult.exitCode === 0) {
        try {
          title = (JSON.parse(exportResult.stdout) as { title?: string }).title ?? ''
        } catch {
          // Fall through to flipping; better safe than leaking.
        }
      }

      if (title.startsWith(SHARED_PREFIX)) {
        ctx.logger.log(`auto-private-threads: skipping ${threadId} (🔓 in title)`)
        return
      }

      const result = await amp.$`amp threads share ${threadId} --visibility private`
      if (result.exitCode === 0) {
        ctx.logger.log(`auto-private-threads: set ${threadId} -> private`)
      } else {
        ctx.logger.log(
          `auto-private-threads: failed (exit ${result.exitCode}): ${result.stderr}`,
        )
      }
    } catch (err) {
      ctx.logger.log(`auto-private-threads: error on ${threadId}: ${err}`)
    }
  })
}
