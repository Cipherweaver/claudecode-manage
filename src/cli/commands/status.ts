import { Command } from 'commander'
import { getSession, getTasksBySession } from '../../db/store.js'
import { SessionManager } from '../../context/session.js'
import { info, error, formatStatus } from '../output.js'

export function registerStatusCommand(program: Command): void {
  program
    .command('status [session-id]')
    .description('Show session info and recent tasks')
    .action((sessionId?: string) => {
      try {
        let id = sessionId
        if (!id) {
          const mgr = new SessionManager()
          const current = mgr.getCurrentSessionId()
          if (!current) {
            info('No active session. Run "ccm run" to start one.')
            return
          }
          id = current
        }

        const session = getSession(id)
        if (!session) {
          error(`Session not found: ${id}`)
          process.exit(1)
        }

        info(`Session: ${session.id}`)
        info(`Created: ${new Date(session.createdAt).toLocaleString()}`)
        info(`Last active: ${new Date(session.lastActiveAt).toLocaleString()}`)
        console.log()

        const tasks = getTasksBySession(id)
        if (tasks.length === 0) {
          info('No tasks in this session.')
          return
        }

        info(`Tasks (${tasks.length}):`)
        for (const task of tasks) {
          console.log('\n' + formatStatus(task))
        }
      } catch (err) {
        error(String(err))
        process.exit(1)
      }
    })
}
