import { Command } from 'commander'
import { registerRunCommand } from './commands/run.js'
import { registerStatusCommand } from './commands/status.js'
import { registerConfigCommand } from './commands/config.js'

const program = new Command()

program
  .name('ccm')
  .description('Multi-model AI collaboration CLI')
  .version('0.1.0')

registerRunCommand(program)
registerStatusCommand(program)
registerConfigCommand(program)

program.parse(process.argv)
