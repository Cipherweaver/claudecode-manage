import type { Task, TaskStatus } from '../types.js'

export class DAG {
  private tasks = new Map<string, Task>()

  addTask(task: Task): void {
    this.tasks.set(task.id, { ...task })
  }

  getReadyTasks(): Task[] {
    return Array.from(this.tasks.values()).filter((task) => {
      if (task.status !== 'PENDING') return false
      return task.dependencies.every((depId) => {
        const dep = this.tasks.get(depId)
        return dep?.status === 'DONE'
      })
    })
  }

  markDone(id: string): void {
    this.setStatus(id, 'DONE')
  }

  markFailed(id: string): void {
    this.setStatus(id, 'FAILED')
  }

  private setStatus(id: string, status: TaskStatus): void {
    const task = this.tasks.get(id)
    if (task) {
      task.status = status
      task.updatedAt = Date.now()
    }
  }

  getTask(id: string): Task | undefined {
    return this.tasks.get(id)
  }
}
