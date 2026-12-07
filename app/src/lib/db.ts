// Offline-first data store.
// Every table is cached in IndexedDB. Writes apply locally first and are queued in an
// outbox, which is flushed to Supabase whenever the device is online. When no Supabase
// project is configured the app runs in local-only mode (data stays on this device).
import { createClient, type SupabaseClient, type RealtimeChannel } from '@supabase/supabase-js'
import { get as idbGet, set as idbSet, del as idbDel } from 'idb-keyval'
import { TABLES, type TableName, type Tables } from './types'

type Row = { id: string }
type Op = { table: TableName; id: string; op: 'upsert' | 'delete'; row?: Row }

export interface SyncStatus {
  mode: 'local' | 'cloud'
  online: boolean
  syncing: boolean
  pending: number
  lastSync: string | null
  error: string | null
  ready: boolean
  needsFirstSync: boolean
}

const DATA_KEY = 'wt-data-v1'
const OUTBOX_KEY = 'wt-outbox-v1'
const CLOUD_KEY = 'wt-cloud'

export interface CloudConfig { url: string; key: string }

export function getCloudConfig(): CloudConfig | null {
  try {
    const raw = localStorage.getItem(CLOUD_KEY)
    if (raw) {
      const c = JSON.parse(raw) as CloudConfig
      if (c.url && c.key) return c
    }
  } catch { /* ignore */ }
  const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
  if (url && key) return { url, key }
  return null
}

export function setCloudConfig(c: CloudConfig | null) {
  if (c) localStorage.setItem(CLOUD_KEY, JSON.stringify(c))
  else localStorage.removeItem(CLOUD_KEY)
}

class Store {
  private data = new Map<TableName, Map<string, Row>>()
  private arrays = new Map<TableName, Row[]>()
  private outbox: Op[] = []
  private listeners = new Set<() => void>()
  private version = 0
  private saveTimer: ReturnType<typeof setTimeout> | null = null
  private flushTimer: ReturnType<typeof setTimeout> | null = null
  private pullTimer: ReturnType<typeof setTimeout> | null = null
  private client: SupabaseClient | null = null
  private channel: RealtimeChannel | null = null
  status: SyncStatus = {
    mode: 'local', online: typeof navigator !== 'undefined' ? navigator.onLine : true,
    syncing: false, pending: 0, lastSync: null, error: null, ready: false, needsFirstSync: false,
  }

  constructor() {
    for (const t of TABLES) this.data.set(t, new Map())
  }

  // ---------- subscription ----------
  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => { this.listeners.delete(fn) }
  }
  getVersion = () => this.version
  private emit() {
    this.version++
    this.listeners.forEach((l) => l())
  }

  // ---------- reads ----------
  all<T extends TableName>(t: T): Tables[T][] {
    let a = this.arrays.get(t)
    if (!a) {
      a = Array.from(this.data.get(t)!.values())
      this.arrays.set(t, a)
    }
    return a as unknown as Tables[T][]
  }
  get<T extends TableName>(t: T, id: string | null | undefined): Tables[T] | undefined {
    if (!id) return undefined
    return this.data.get(t)!.get(id) as unknown as Tables[T] | undefined
  }
  isPending(t: TableName, id: string) {
    return this.outbox.some((o) => o.table === t && o.id === id)
  }

  // ---------- writes ----------
  upsert<T extends TableName>(t: T, row: Tables[T]) {
    const r = row as unknown as Row
    this.data.get(t)!.set(r.id, r)
    this.arrays.delete(t)
    this.queue({ table: t, id: r.id, op: 'upsert', row: r })
  }
  upsertMany<T extends TableName>(t: T, rows: Tables[T][]) {
    for (const row of rows) {
      const r = row as unknown as Row
      this.data.get(t)!.set(r.id, r)
      this.outbox = this.outbox.filter((o) => !(o.table === t && o.id === r.id))
      this.outbox.push({ table: t, id: r.id, op: 'upsert', row: r })
    }
    this.arrays.delete(t)
    this.afterWrite()
  }
  remove(t: TableName, id: string) {
    this.data.get(t)!.delete(id)
    this.arrays.delete(t)
    this.queue({ table: t, id, op: 'delete' })
  }
  private queue(op: Op) {
    this.outbox = this.outbox.filter((o) => !(o.table === op.table && o.id === op.id))
    this.outbox.push(op)
    this.afterWrite()
  }
  private afterWrite() {
    this.status = { ...this.status, pending: this.client ? this.outbox.length : 0 }
    this.scheduleSave()
    this.emit()
    if (this.client) this.scheduleFlush(50)
  }

  // ---------- persistence ----------
  private scheduleSave() {
    if (this.saveTimer) clearTimeout(this.saveTimer)
    this.saveTimer = setTimeout(() => void this.persist(), 150)
  }
  private async persist() {
    const obj: Record<string, Row[]> = {}
    for (const t of TABLES) obj[t] = Array.from(this.data.get(t)!.values())
    try {
      await idbSet(DATA_KEY, obj)
      await idbSet(OUTBOX_KEY, this.client ? this.outbox : [])
    } catch (e) {
      console.error('persist failed', e)
    }
  }

  // ---------- init & sync ----------
  async init(seed: () => void) {
    const cached = (await idbGet(DATA_KEY)) as Record<string, Row[]> | undefined
    const box = (await idbGet(OUTBOX_KEY)) as Op[] | undefined
    if (cached) for (const t of TABLES) this.data.set(t, new Map((cached[t] || []).map((r) => [r.id, r])))
    this.arrays.clear()
    const cfg = getCloudConfig()
    if (cfg) {
      this.client = createClient(cfg.url, cfg.key, { auth: { persistSession: false } })
      this.outbox = box || []
      this.status = { ...this.status, mode: 'cloud', pending: this.outbox.length }
    } else {
      this.outbox = []
    }

    window.addEventListener('online', () => {
      this.status = { ...this.status, online: true }
      this.emit()
      void this.sync()
    })
    window.addEventListener('offline', () => {
      this.status = { ...this.status, online: false }
      this.emit()
    })

    const hasLocal = this.data.get('employees')!.size > 0
    if (!this.client) {
      if (!hasLocal) seed()
      this.status = { ...this.status, ready: true }
      this.emit()
      return
    }
    if (hasLocal) {
      this.status = { ...this.status, ready: true }
      this.emit()
      void this.sync().then(() => this.ensureSeeded(seed))
    } else {
      const ok = await this.sync()
      if (ok) this.ensureSeeded(seed)
      this.status = { ...this.status, ready: true, needsFirstSync: !ok }
      this.emit()
    }
    this.subscribeRealtime()
    setInterval(() => void this.sync(), 60_000)
  }

  private ensureSeeded(seed: () => void) {
    if (this.data.get('employees')!.size === 0) seed()
  }

  async retryFirstSync(seed: () => void) {
    const ok = await this.sync()
    if (ok) this.ensureSeeded(seed)
    this.status = { ...this.status, needsFirstSync: !ok }
    this.emit()
  }

  private scheduleFlush(ms: number) {
    if (this.flushTimer) clearTimeout(this.flushTimer)
    this.flushTimer = setTimeout(() => void this.flush(), ms)
  }

  private async flush(): Promise<boolean> {
    if (!this.client || !navigator.onLine) return false
    while (this.outbox.length) {
      // Batch consecutive upserts for the same table
      const first = this.outbox[0]
      const batch: Op[] = []
      for (const o of this.outbox) {
        if (o.table !== first.table || o.op !== first.op) break
        batch.push(o)
        if (batch.length >= 200) break
      }
      let error: { message: string } | null = null
      try {
        if (first.op === 'upsert') {
          const res = await this.client.from(first.table).upsert(batch.map((b) => b.row!))
          error = res.error
        } else {
          const res = await this.client.from(first.table).delete().in('id', batch.map((b) => b.id))
          error = res.error
        }
      } catch (e) {
        error = { message: (e as Error).message }
      }
      if (error) {
        this.status = { ...this.status, error: error.message, pending: this.outbox.length }
        this.emit()
        this.scheduleFlush(15_000)
        return false
      }
      const done = new Set(batch)
      this.outbox = this.outbox.filter((o) => !done.has(o))
      this.status = { ...this.status, pending: this.outbox.length, error: null }
      this.scheduleSave()
      this.emit()
    }
    return true
  }

  private async pull(): Promise<boolean> {
    if (!this.client) return false
    const fresh = new Map<TableName, Row[]>()
    for (const t of TABLES) {
      const rows: Row[] = []
      for (let from = 0; ; from += 1000) {
        const { data, error } = await this.client.from(t).select('*').range(from, from + 999)
        if (error) {
          this.status = { ...this.status, error: `${t}: ${error.message}` }
          return false
        }
        rows.push(...(data as Row[]))
        if (!data || data.length < 1000) break
      }
      fresh.set(t, rows)
    }
    const pendingKeys = new Set(this.outbox.map((o) => `${o.table}:${o.id}`))
    for (const t of TABLES) {
      const m = new Map<string, Row>()
      for (const r of fresh.get(t)!) if (!pendingKeys.has(`${t}:${r.id}`)) m.set(r.id, r)
      // keep local rows that are still waiting to be pushed
      for (const o of this.outbox) if (o.table === t && o.op === 'upsert') m.set(o.id, o.row!)
      this.data.set(t, m)
    }
    this.arrays.clear()
    return true
  }

  async sync(): Promise<boolean> {
    if (!this.client || this.status.syncing) return false
    if (!navigator.onLine) return false
    this.status = { ...this.status, syncing: true }
    this.emit()
    let ok = false
    try {
      const flushed = await this.flush()
      const pulled = await this.pull()
      ok = flushed && pulled
      if (ok) this.status = { ...this.status, lastSync: new Date().toISOString(), error: null }
    } catch (e) {
      this.status = { ...this.status, error: (e as Error).message }
    }
    this.status = { ...this.status, syncing: false, pending: this.outbox.length }
    this.scheduleSave()
    this.emit()
    return ok
  }

  private subscribeRealtime() {
    if (!this.client || this.channel) return
    this.channel = this.client
      .channel('wt-all')
      .on('postgres_changes', { event: '*', schema: 'public' }, (payload) => {
        const t = payload.table as TableName
        if (!this.data.has(t)) return
        if (payload.eventType === 'DELETE') {
          const id = (payload.old as Row).id
          if (id && !this.isPending(t, id)) this.data.get(t)!.delete(id)
        } else {
          const row = payload.new as Row
          if (!this.isPending(t, row.id)) this.data.get(t)!.set(row.id, row)
        }
        this.arrays.delete(t)
        this.scheduleSave()
        if (this.pullTimer) clearTimeout(this.pullTimer)
        this.pullTimer = setTimeout(() => this.emit(), 30)
      })
      .subscribe()
  }

  async resetLocal() {
    await idbDel(DATA_KEY)
    await idbDel(OUTBOX_KEY)
  }
}

export const store = new Store()
