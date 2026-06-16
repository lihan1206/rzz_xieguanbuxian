import { create } from 'zustand'

interface EditorState {
  zoom: number
  panX: number
  panY: number
  selectedDeviceIds: string[]
  selectedConnectionId: string | null
  connectingFrom: { deviceId: string; portId: string } | null
  isDragging: boolean
  showDevicePanel: boolean
  showPropertyPanel: boolean
  showLegend: boolean
  undoStack: string[]
  redoStack: string[]
  gridSnap: boolean
  gridSize: number
  connectionMode: 'bezier' | 'orthogonal'
  clipboard: string
  mousePosition: { x: number; y: number }
}

interface EditorActions {
  setZoom: (z: number) => void
  zoomIn: () => void
  zoomOut: () => void
  resetZoom: () => void
  setPan: (x: number, y: number) => void
  selectDevice: (ids: string[]) => void
  clearSelection: () => void
  selectConnection: (id: string | null) => void
  setConnectingFrom: (data: { deviceId: string; portId: string } | null) => void
  setIsDragging: (v: boolean) => void
  toggleDevicePanel: () => void
  togglePropertyPanel: () => void
  toggleConnectionMode: () => void
  toggleLegend: () => void
  pushUndo: (snapshot: string) => void
  undo: (currentSnapshot: string) => string | null
  redo: (currentSnapshot: string) => string | null
  toggleGridSnap: () => void
  setGridSize: (size: number) => void
  setConnectionMode: (mode: 'bezier' | 'orthogonal') => void
  setClipboard: (data: string) => void
  setMousePosition: (pos: { x: number; y: number }) => void
}

const ZOOM_STEP = 0.15
const ZOOM_MIN = 0.1
const ZOOM_MAX = 5
const MAX_UNDO = 50

export const useEditorStore = create<EditorState & EditorActions>((set, get) => ({
  zoom: 1,
  panX: 0,
  panY: 0,
  selectedDeviceIds: [],
  selectedConnectionId: null,
  connectingFrom: null,
  isDragging: false,
  showDevicePanel: true,
  showPropertyPanel: true,
  showLegend: false,
  undoStack: [],
  redoStack: [],
  gridSnap: true,
  gridSize: 20,
  connectionMode: 'bezier',
  clipboard: '',
  mousePosition: { x: 0, y: 0 },

  setZoom: (z: number) => set({ zoom: Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)) }),

  zoomIn: () =>
    set((state) => ({
      zoom: Math.min(ZOOM_MAX, state.zoom + ZOOM_STEP),
    })),

  zoomOut: () =>
    set((state) => ({
      zoom: Math.max(ZOOM_MIN, state.zoom - ZOOM_STEP),
    })),

  resetZoom: () => set({ zoom: 1, panX: 0, panY: 0 }),

  setPan: (x: number, y: number) => set({ panX: x, panY: y }),

  selectDevice: (ids: string[]) =>
    set({ selectedDeviceIds: ids, selectedConnectionId: null }),

  clearSelection: () =>
    set({ selectedDeviceIds: [], selectedConnectionId: null }),

  selectConnection: (id: string | null) =>
    set({ selectedConnectionId: id, selectedDeviceIds: [] }),

  setConnectingFrom: (data) => set({ connectingFrom: data }),

  setIsDragging: (v: boolean) => set({ isDragging: v }),

  toggleDevicePanel: () =>
    set((state) => ({ showDevicePanel: !state.showDevicePanel })),

  togglePropertyPanel: () =>
    set((state) => ({ showPropertyPanel: !state.showPropertyPanel })),

  toggleConnectionMode: () =>
    set((state) => ({
      connectionMode: state.connectionMode === 'bezier' ? 'orthogonal' : 'bezier',
    })),

  toggleLegend: () =>
    set((state) => ({ showLegend: !state.showLegend })),

  pushUndo: (snapshot: string) =>
    set((state) => {
      const stack = [...state.undoStack, snapshot]
      return {
        undoStack: stack.length > MAX_UNDO ? stack.slice(stack.length - MAX_UNDO) : stack,
        redoStack: [],
      }
    }),

  undo: (currentSnapshot: string) => {
    const { undoStack } = get()
    if (undoStack.length === 0) return null
    const snapshot = undoStack[undoStack.length - 1]
    set((state) => ({
      undoStack: state.undoStack.slice(0, -1),
      redoStack: [...state.redoStack, currentSnapshot],
    }))
    return snapshot
  },

  redo: (currentSnapshot: string) => {
    const { redoStack } = get()
    if (redoStack.length === 0) return null
    const snapshot = redoStack[redoStack.length - 1]
    set((state) => ({
      redoStack: state.redoStack.slice(0, -1),
      undoStack: [...state.undoStack, currentSnapshot],
    }))
    return snapshot
  },

  toggleGridSnap: () => set((state) => ({ gridSnap: !state.gridSnap })),

  setGridSize: (size: number) => set({ gridSize: size }),

  setConnectionMode: (mode: 'bezier' | 'orthogonal') => set({ connectionMode: mode }),

  setClipboard: (data: string) => set({ clipboard: data }),

  setMousePosition: (pos: { x: number; y: number }) => set({ mousePosition: pos }),
}))
