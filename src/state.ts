/** Minimal observable store. Sections subscribe to the slices they care about. */

export interface Store<T extends object> {
  get(): T;
  set(patch: Partial<T> | ((state: T) => Partial<T>)): void;
  subscribe(listener: (state: T, previous: T) => void): () => void;
}

export function createStore<T extends object>(initial: T): Store<T> {
  let state = initial;
  const listeners = new Set<(state: T, previous: T) => void>();
  return {
    get: () => state,
    set(patch) {
      const previous = state;
      const next = typeof patch === 'function' ? patch(state) : patch;
      state = { ...state, ...next };
      for (const listener of listeners) listener(state, previous);
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export interface AppState {
  /** Shows the 12-column layout grid over the page. */
  readonly grid: boolean;
  /** Randomises every option per tile and colours the loader. */
  readonly crazy: boolean;
}

export const app = createStore<AppState>({ grid: false, crazy: false });
