import { Command } from 'commander'
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'fs'
import { join } from 'path'
import { homedir } from 'os'
import { success, error, info } from '../output.js'

const CONFIG_DIR = join(homedir(), '.claudecode-manage')
const CONFIG_FILE = join(CONFIG_DIR, 'config.json')

function loadConfig(): Record<string, string> {
  if (!existsSync(CONFIG_FILE)) return {}
  try {
    return JSON.parse(readFileSync(CONFIG_FILE, 'utf-8')) as Record<string, string>
  } catch {
    return {}
  }
}

function saveConfig(config: Record<string, string>): void {
  mkdirSync(CONFIG_DIR, { recursive: true })
  writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2))
}

export function registerConfigCommand(program: Command): void {
  const config = program.command('config').description('Manage configuration')

  config
    .command('set <key> <value>')
    .description('Set a config value')
    .action((key: string, value: string) => {
      try {
        const cfg = loadConfig()
        cfg[key] = value
        saveConfig(cfg)
        success(`Set ${key} = ${value}`)
      } catch (err) {
        error(String(err))
        process.exit(1)
      }
    })

  config
    .command('get <key>')
    .description('Get a config value')
    .action((key: string) => {
      try {
        const cfg = loadConfig()
        const val = cfg[key]
        if (val === undefined) {
          info(`${key} is not set`)
        } else {
          console.log(val)
        }
      } catch (err) {
        error(String(err))
        process.exit(1)
      }
    })
}
