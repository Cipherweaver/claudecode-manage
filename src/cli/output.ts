import ora from 'ora'
import chalk from 'chalk'
import type { Task } from '../types.js'

export function spinner(text: string) {
  return ora(text).start()
}

export function success(msg: string): void {
  console.log(chalk.green('v ' + msg))
}

export function error(msg: string): void {
  console.error(chalk.red('x ' + msg))
}

export function info(msg: string): void {
  console.log(chalk.blue(msg))
}

export function formatStatus(task: Task): string {
  const statusColor: Record<string, (s: string) => string> = {
    PENDING: chalk.yellow,
    RUNNING: chalk.blue,
    DONE: chalk.green,
    FAILED: chalk.red,
  }
  const colorFn = statusColor[task.status] ?? chalk.white
  return [
    `ID:      ${task.id}`,
    `Status:  ${colorFn(task.status)}`,
    `Intent:  ${task.intent}`,
    `Desc:    ${task.description.slice(0, 60)}`,
  ].join('\n')
}
