import { create } from 'zustand'
import type { Project, ProjectDetail, DeviceType, Device, Connection } from '../../shared/types'
import * as api from '@/utils/api'
import { log, MODULES } from '@/utils/logger'

interface ProjectState {
  currentProject: ProjectDetail | null
  deviceTypes: DeviceType[]
  projects: Project[]
  loading: boolean
  error: string | null
}

interface ProjectActions {
  fetchProjects: () => Promise<void>
  createProject: (name: string) => Promise<string>
  openProject: (id: string) => Promise<void>
  saveProject: () => Promise<void>
  deleteProject: (id: string) => Promise<void>
  renameProject: (id: string, name: string) => Promise<void>
  fetchDeviceTypes: () => Promise<void>
  addDevice: (device: Device) => void
  updateDevice: (id: string, updates: Partial<Device>) => void
  removeDevice: (id: string) => void
  addConnection: (conn: Connection) => void
  updateConnection: (id: string, updates: Partial<Connection>) => void
  removeConnection: (id: string) => void
  clearCurrentProject: () => void
}

export const useProjectStore = create<ProjectState & ProjectActions>((set, get) => ({
  currentProject: null,
  deviceTypes: [],
  projects: [],
  loading: false,
  error: null,

  fetchProjects: async () => {
    set({ loading: true, error: null })
    try {
      const projects = await api.fetchProjects()
      set({ projects, loading: false })
    } catch (e) {
      set({ error: (e as Error).message, loading: false })
    }
  },

  createProject: async (name: string) => {
    log.info(MODULES.STORE, '创建项目', { name })
    set({ loading: true, error: null })
    try {
      const project = await api.createProject(name)
      log.info(MODULES.STORE, '项目创建成功', { projectId: project.id, name })
      set((state) => ({
        projects: [...state.projects, project],
        loading: false,
      }))
      return project.id
    } catch (e) {
      set({ error: (e as Error).message, loading: false })
      throw e
    }
  },

  openProject: async (id: string) => {
    log.info(MODULES.STORE, '打开项目', { projectId: id })
    set({ loading: true, error: null })
    try {
      const project = await api.fetchProject(id)
      log.info(MODULES.STORE, '项目加载完成', { projectId: id, deviceCount: project.devices.length, connectionCount: project.connections.length })
      set({ currentProject: project, loading: false })
    } catch (e) {
      log.error(MODULES.STORE, '项目加载失败', (e as Error).message)
      set({ error: (e as Error).message, loading: false })
    }
  },

  saveProject: async () => {
    const { currentProject } = get()
    if (!currentProject) return
    log.info(MODULES.STORE, '保存项目', { projectId: currentProject.id, deviceCount: currentProject.devices.length, connectionCount: currentProject.connections.length })
    try {
      await api.updateProject(currentProject.id, {
        devices: currentProject.devices,
        connections: currentProject.connections,
      })
      log.info(MODULES.STORE, '保存成功', { projectId: currentProject.id })
    } catch (e) {
      log.error(MODULES.STORE, '保存失败', (e as Error).message)
      set({ error: (e as Error).message })
    }
  },

  deleteProject: async (id: string) => {
    log.info(MODULES.STORE, '删除项目', { projectId: id })
    set({ loading: true, error: null })
    try {
      await api.deleteProject(id)
      set((state) => ({
        projects: state.projects.filter((p) => p.id !== id),
        currentProject: state.currentProject?.id === id ? null : state.currentProject,
        loading: false,
      }))
    } catch (e) {
      set({ error: (e as Error).message, loading: false })
    }
  },

  renameProject: async (id: string, name: string) => {
    set({ error: null })
    try {
      const updated = await api.renameProject(id, name)
      set((state) => ({
        projects: state.projects.map((p) =>
          p.id === id ? { ...p, name: updated.name, updatedAt: updated.updatedAt } : p
        ),
        currentProject:
          state.currentProject?.id === id
            ? { ...state.currentProject, name: updated.name, updatedAt: updated.updatedAt }
            : state.currentProject,
      }))
    } catch (e) {
      set({ error: (e as Error).message })
    }
  },

  fetchDeviceTypes: async () => {
    set({ error: null })
    try {
      const deviceTypes = await api.fetchDeviceTypes()
      set({ deviceTypes })
    } catch (e) {
      set({ error: (e as Error).message })
    }
  },

  addDevice: (device: Device) => {
    log.info(MODULES.STORE, '添加设备', { deviceId: device.id, typeId: device.typeId, name: device.name, position: { x: device.x, y: device.y } })
    set((state) => {
      if (!state.currentProject) return state
      return {
        currentProject: {
          ...state.currentProject,
          devices: [...state.currentProject.devices, device],
        },
      }
    })
  },

  updateDevice: (id: string, updates: Partial<Device>) => {
    set((state) => {
      if (!state.currentProject) return state
      return {
        currentProject: {
          ...state.currentProject,
          devices: state.currentProject.devices.map((d) =>
            d.id === id ? { ...d, ...updates } : d
          ),
        },
      }
    })
  },

  removeDevice: (id: string) => {
    const currentProject = get().currentProject
    if (currentProject) {
      const portIds = new Set(
        currentProject.devices
          .find((d) => d.id === id)
          ?.ports.map((p) => p.id) ?? []
      )
      log.info(MODULES.STORE, '删除设备', { deviceId: id, cascadeConnections: portIds.size })
    }
    set((state) => {
      if (!state.currentProject) return state
      const portIds = new Set(
        state.currentProject.devices
          .find((d) => d.id === id)
          ?.ports.map((p) => p.id) ?? []
      )
      return {
        currentProject: {
          ...state.currentProject,
          devices: state.currentProject.devices.filter((d) => d.id !== id),
          connections: state.currentProject.connections.filter(
            (c) => !portIds.has(c.sourcePortId) && !portIds.has(c.targetPortId)
          ),
        },
      }
    })
  },

  addConnection: (conn: Connection) => {
    log.info(MODULES.STORE, '添加连线', { connectionId: conn.id, sourcePortId: conn.sourcePortId, targetPortId: conn.targetPortId, cableType: conn.cableType })
    set((state) => {
      if (!state.currentProject) return state
      return {
        currentProject: {
          ...state.currentProject,
          connections: [...state.currentProject.connections, conn],
        },
      }
    })
  },

  updateConnection: (id: string, updates: Partial<Connection>) => {
    set((state) => {
      if (!state.currentProject) return state
      return {
        currentProject: {
          ...state.currentProject,
          connections: state.currentProject.connections.map((c) =>
            c.id === id ? { ...c, ...updates } : c
          ),
        },
      }
    })
  },

  removeConnection: (id: string) => {
    log.info(MODULES.STORE, '删除连线', { connectionId: id })
    set((state) => {
      if (!state.currentProject) return state
      return {
        currentProject: {
          ...state.currentProject,
          connections: state.currentProject.connections.filter((c) => c.id !== id),
        },
      }
    })
  },

  clearCurrentProject: () => {
    set({ currentProject: null })
  },
}))
