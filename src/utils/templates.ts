import { v4 as uuidv4 } from 'uuid'
import type { Device, Connection, Port } from '../../shared/types'

function makePorts(deviceId: string, count: number): Port[] {
  return Array.from({ length: count }, (_, i): Port => ({
    id: uuidv4(),
    deviceId,
    index: i,
    label: `P${i + 1}`,
    side: i < count / 2 ? 'left' as const : 'right' as const,
  }))
}

function makeDevice(projectId: string, typeId: string, name: string, x: number, y: number, portCount: number): Device {
  const id = uuidv4()
  return {
    id,
    projectId,
    typeId,
    name,
    x,
    y,
    ports: makePorts(id, portCount),
  }
}

function makeConnection(projectId: string, sourcePortId: string, targetPortId: string, cableType: Connection['cableType'] = 'cat6'): Connection {
  return {
    id: uuidv4(),
    projectId,
    sourcePortId,
    targetPortId,
    cableType,
    label: '',
  }
}

export function starTopology(projectId: string): { devices: Device[]; connections: Connection[] } {
  const switchDev = makeDevice(projectId, 'switch', '核心交换机', 300, 200, 8)
  const devices = [switchDev]

  const positions = [
    { x: 0, y: 0 }, { x: 600, y: 0 },
    { x: 0, y: 200 }, { x: 600, y: 200 },
    { x: 0, y: 400 }, { x: 600, y: 400 },
  ]

  for (let i = 0; i < positions.length; i++) {
    devices.push(makeDevice(projectId, 'server', `服务器-${i + 1}`, positions[i].x, positions[i].y, 4))
  }

  const connections: Connection[] = []
  const rightPorts = switchDev.ports.filter((p) => p.side === 'right')
  const leftPorts = switchDev.ports.filter((p) => p.side === 'left')

  for (let i = 0; i < devices.length - 1; i++) {
    const targetRightPorts = devices[i + 1].ports.filter((p) => p.side === 'right')
    const targetLeftPorts = devices[i + 1].ports.filter((p) => p.side === 'left')
    const sourcePort = i < rightPorts.length ? rightPorts[i] : leftPorts[i - rightPorts.length]
    const targetPort = targetLeftPorts[0] ?? targetRightPorts[0]
    if (sourcePort && targetPort) {
      connections.push(makeConnection(projectId, sourcePort.id, targetPort.id))
    }
  }

  return { devices, connections }
}

export function ringTopology(projectId: string): { devices: Device[]; connections: Connection[] } {
  const count = 5
  const devices: Device[] = []
  const radius = 250
  const centerX = 350
  const centerY = 300

  for (let i = 0; i < count; i++) {
    const angle = (2 * Math.PI * i) / count - Math.PI / 2
    const x = centerX + radius * Math.cos(angle) - 60
    const y = centerY + radius * Math.sin(angle) - 40
    devices.push(makeDevice(projectId, 'switch', `交换机-${i + 1}`, x, y, 4))
  }

  const connections: Connection[] = []
  for (let i = 0; i < count; i++) {
    const next = (i + 1) % count
    const sourcePort = devices[i].ports.filter((p) => p.side === 'right')[0]
    const targetPort = devices[next].ports.filter((p) => p.side === 'left')[0]
    if (sourcePort && targetPort) {
      connections.push(makeConnection(projectId, sourcePort.id, targetPort.id, 'fiber'))
    }
  }

  return { devices, connections }
}

export function treeTopology(projectId: string): { devices: Device[]; connections: Connection[] } {
  const root = makeDevice(projectId, 'switch', '核心交换机', 300, 0, 8)
  const l1Left = makeDevice(projectId, 'switch', '汇聚交换机-1', 100, 200, 6)
  const l1Right = makeDevice(projectId, 'switch', '汇聚交换机-2', 500, 200, 6)

  const l2Devices: Device[] = []
  for (let i = 0; i < 4; i++) {
    const x = i < 2 ? 0 + i * 200 : 400 + (i - 2) * 200
    l2Devices.push(makeDevice(projectId, 'server', `接入设备-${i + 1}`, x, 400, 4))
  }

  const devices = [root, l1Left, l1Right, ...l2Devices]

  const connections: Connection[] = []
  const rootRight = root.ports.filter((p) => p.side === 'right')[0]
  const rootLeft = root.ports.filter((p) => p.side === 'left')[0]
  const l1LeftPort = l1Left.ports.filter((p) => p.side === 'left')[0]
  const l1RightPort = l1Right.ports.filter((p) => p.side === 'left')[0]

  if (rootLeft && l1LeftPort) connections.push(makeConnection(projectId, rootLeft.id, l1LeftPort.id, 'fiber'))
  if (rootRight && l1RightPort) connections.push(makeConnection(projectId, rootRight.id, l1RightPort.id, 'fiber'))

  for (let i = 0; i < 2; i++) {
    const l1Port = l1Left.ports.filter((p) => p.side === 'right')[i]
    const l2Port = l2Devices[i].ports.filter((p) => p.side === 'left')[0]
    if (l1Port && l2Port) connections.push(makeConnection(projectId, l1Port.id, l2Port.id))
  }
  for (let i = 0; i < 2; i++) {
    const l1Port = l1Right.ports.filter((p) => p.side === 'right')[i]
    const l2Port = l2Devices[i + 2].ports.filter((p) => p.side === 'left')[0]
    if (l1Port && l2Port) connections.push(makeConnection(projectId, l1Port.id, l2Port.id))
  }

  return { devices, connections }
}

export function haPair(projectId: string): { devices: Device[]; connections: Connection[] } {
  const primary = makeDevice(projectId, 'firewall', '主防火墙', 100, 100, 6)
  const secondary = makeDevice(projectId, 'firewall', '备防火墙', 100, 300, 6)
  const switchDev = makeDevice(projectId, 'switch', '交换机', 400, 200, 8)

  const devices = [primary, secondary, switchDev]

  const connections: Connection[] = []

  const primaryRight = primary.ports.filter((p) => p.side === 'right')[0]
  const secondaryRight = secondary.ports.filter((p) => p.side === 'right')[0]
  const switchLeft1 = switchDev.ports.filter((p) => p.side === 'left')[0]
  const switchLeft2 = switchDev.ports.filter((p) => p.side === 'left')[1]

  if (primaryRight && switchLeft1) connections.push(makeConnection(projectId, primaryRight.id, switchLeft1.id))
  if (secondaryRight && switchLeft2) connections.push(makeConnection(projectId, secondaryRight.id, switchLeft2.id))

  const haPort1 = primary.ports.filter((p) => p.side === 'right')[1]
  const haPort2 = secondary.ports.filter((p) => p.side === 'right')[1]
  if (haPort1 && haPort2) connections.push(makeConnection(projectId, haPort1.id, haPort2.id, 'cat5e'))

  return { devices, connections }
}

export function serverRoom(projectId: string): { devices: Device[]; connections: Connection[] } {
  const coreSwitch = makeDevice(projectId, 'switch', '核心交换机', 300, 50, 12)
  const firewall = makeDevice(projectId, 'firewall', '防火墙', 50, 50, 4)
  const patchPanel = makeDevice(projectId, 'patch-panel', '配线架', 300, 250, 12)

  const servers: Device[] = []
  for (let i = 0; i < 4; i++) {
    servers.push(makeDevice(projectId, 'server', `服务器-${i + 1}`, 50 + i * 180, 450, 4))
  }

  const devices = [coreSwitch, firewall, patchPanel, ...servers]
  const connections: Connection[] = []

  const fwRight = firewall.ports.filter((p) => p.side === 'right')[0]
  const swLeft = coreSwitch.ports.filter((p) => p.side === 'left')[0]
  if (fwRight && swLeft) connections.push(makeConnection(projectId, fwRight.id, swLeft.id, 'fiber'))

  const swRight0 = coreSwitch.ports.filter((p) => p.side === 'right')[0]
  const ppLeft0 = patchPanel.ports.filter((p) => p.side === 'left')[0]
  if (swRight0 && ppLeft0) connections.push(makeConnection(projectId, swRight0.id, ppLeft0.id))

  for (let i = 0; i < servers.length; i++) {
    const ppRight = patchPanel.ports.filter((p) => p.side === 'right')[i]
    const srvLeft = servers[i].ports.filter((p) => p.side === 'left')[0]
    if (ppRight && srvLeft) connections.push(makeConnection(projectId, ppRight.id, srvLeft.id))
  }

  return { devices, connections }
}

export interface TemplateDefinition {
  id: string
  name: string
  description: string
  generate: (projectId: string) => { devices: Device[]; connections: Connection[] }
}

export const TEMPLATES: TemplateDefinition[] = [
  { id: 'star', name: '星型拓扑', description: '核心交换机连接多台服务器', generate: starTopology },
  { id: 'ring', name: '环型拓扑', description: '交换机环形连接', generate: ringTopology },
  { id: 'tree', name: '树型拓扑', description: '三层树状网络结构', generate: treeTopology },
  { id: 'ha', name: 'HA 双机', description: '主备防火墙高可用', generate: haPair },
  { id: 'server-room', name: '机房布线', description: '标准机房配线架布局', generate: serverRoom },
]
