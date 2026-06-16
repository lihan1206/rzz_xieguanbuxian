export interface Project {
  id: string
  name: string
  createdAt: string
  updatedAt: string
  thumbnail: string | null
}

export interface DeviceType {
  id: string
  name: string
  category: string
  defaultPortCount: number
  iconPath: string
  width: number
  height: number
}

export interface Port {
  id: string
  deviceId: string
  index: number
  label: string
  side: 'left' | 'right' | 'top' | 'bottom'
}

export interface Device {
  id: string
  projectId: string
  typeId: string
  name: string
  x: number
  y: number
  ports: Port[]
}

export interface Connection {
  id: string
  projectId: string
  sourcePortId: string
  targetPortId: string
  cableType: 'cat5e' | 'cat6' | 'fiber' | 'coaxial'
  label: string
}

export interface ProjectDetail extends Project {
  devices: Device[]
  connections: Connection[]
}

export type CableType = Connection['cableType']

export const CABLE_TYPE_LABELS: Record<CableType, string> = {
  cat5e: 'Cat5e',
  cat6: 'Cat6',
  fiber: '光纤',
  coaxial: '同轴',
}

export const CABLE_TYPE_COLORS: Record<CableType, string> = {
  cat5e: '#4a9eff',
  cat6: '#22d3a7',
  fiber: '#ff7a45',
  coaxial: '#a78bfa',
}
