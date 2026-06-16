const PREFIX = '[XieGuan]'
const ENABLED = true

function timestamp(): string {
  return new Date().toISOString().slice(11, 23)
}

function formatMsg(module: string, action: string): string {
  return `${PREFIX} ${timestamp()} [${module}] ${action}`
}

export const log = {
  info(module: string, action: string, data?: unknown) {
    if (!ENABLED) return
    if (data !== undefined) {
      console.log(formatMsg(module, action), data)
    } else {
      console.log(formatMsg(module, action))
    }
  },

  warn(module: string, action: string, data?: unknown) {
    if (!ENABLED) return
    if (data !== undefined) {
      console.warn(formatMsg(module, action), data)
    } else {
      console.warn(formatMsg(module, action))
    }
  },

  error(module: string, action: string, data?: unknown) {
    if (!ENABLED) return
    if (data !== undefined) {
      console.error(formatMsg(module, action), data)
    } else {
      console.error(formatMsg(module, action))
    }
  },
}

export const MODULES = {
  CANVAS: 'Canvas',
  DEVICE: 'Device',
  CONNECTION: 'Connection',
  EXPORT: 'Export',
  STORE: 'Store',
  EDITOR: 'Editor',
  LAYOUT: 'Layout',
}
