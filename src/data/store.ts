import { applyOps, type Data, type Op } from '../lib/model'

export type StoreStatus = 'loading' | 'ready' | 'error'

export interface StoreState extends Data {
  status: StoreStatus
}

/** The only thing the UI knows about storage. Step 3 adds a Firestore version. */
export interface Store {
  getState(): StoreState
  subscribe(listener: () => void): () => void
  /** Applies all operations together. The UI updates immediately, online or not. */
  commit(ops: Op[]): void
  retry(): void
}

export interface MemoryStore extends Store {
  set(state: Partial<StoreState>): void
}

export function createMemoryStore(initial: StoreState): MemoryStore {
  let state = initial
  const listeners = new Set<() => void>()
  const set = (next: Partial<StoreState>) => {
    state = { ...state, ...next }
    listeners.forEach((listener) => listener())
  }
  return {
    getState: () => state,
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
    commit: (ops) => set(applyOps(state, ops)),
    retry: () => set({ status: 'ready' }),
    set,
  }
}
