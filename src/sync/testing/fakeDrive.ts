import type { DriveClient, DriveFile } from '../driveClient'
import { DriveError } from '../driveClient'

/** In-memory appDataFolder shared by several simulated devices. */
export class FakeDrive {
  files = new Map<string, { name: string; modifiedTime: string; content: string }>()
  calls = { list: 0, download: 0, create: 0, update: 0, delete: 0 }
  private seq = 0
  private clock = Date.parse('2026-01-01T00:00:00Z')

  private tick(): string {
    this.clock += 1000
    return new Date(this.clock).toISOString()
  }

  /** Puts a file directly (as if another app version wrote it). */
  put(name: string, data: unknown): DriveFile {
    const id = `file-${++this.seq}`
    const modifiedTime = this.tick()
    this.files.set(id, { name, modifiedTime, content: JSON.stringify(data) })
    return { id, name, modifiedTime }
  }

  read(name: string): unknown {
    const found = [...this.files.values()].find((f) => f.name === name)
    return found ? JSON.parse(found.content) : undefined
  }

  get uploads(): number {
    return this.calls.create + this.calls.update
  }

  client(): DriveClient {
    return {
      listAppDataFiles: async () => {
        this.calls.list++
        return [...this.files].map(([id, f]) => ({ id, name: f.name, modifiedTime: f.modifiedTime }))
      },
      downloadJson: async <T>(fileId: string) => {
        this.calls.download++
        const f = this.files.get(fileId)
        if (!f) throw new DriveError('notFound', 404, 'not found')
        return JSON.parse(f.content) as T
      },
      createJson: async (name, data) => {
        this.calls.create++
        return this.put(name, data)
      },
      updateJson: async (fileId, data) => {
        this.calls.update++
        const f = this.files.get(fileId)
        if (!f) throw new DriveError('notFound', 404, 'not found')
        f.content = JSON.stringify(data)
        f.modifiedTime = this.tick()
        return { id: fileId, name: f.name, modifiedTime: f.modifiedTime }
      },
      deleteFile: async (fileId) => {
        this.calls.delete++
        this.files.delete(fileId)
      },
    }
  }
}
