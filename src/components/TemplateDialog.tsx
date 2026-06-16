import { X } from 'lucide-react'
import { v4 as uuidv4 } from 'uuid'
import type { Device, Connection, Port } from '../../shared/types'

interface TemplateDialogProps {
  open: boolean
  onClose: () => void
  onSelect: (devices: Device[], connections: Connection[]) => void
}

interface TemplateDef {
  name: string
  desc: string
  generate: () => { devices: Device[]; connections: Connection[] }
  preview: React.ReactNode
}

function makeDevicePorts(deviceId: string, count: number): Port[] {
  return Array.from({ length: count }, (_, i) => {
    const side = i < count / 2 ? 'left' as const : 'right' as const
    return { id: uuidv4(), deviceId, index: i, label: `P${i + 1}`, side }
  })
}

function starTopology() {
  const projectId = '__template__'
  const switchDev: Device = {
    id: uuidv4(), projectId, typeId: 'switch', name: '核心交换机',
    x: 300, y: 200, ports: makeDevicePorts(uuidv4(), 8),
  }
  switchDev.ports.forEach((p) => { p.deviceId = switchDev.id })

  const terminals: Device[] = Array.from({ length: 4 }, (_, i) => {
    const id = uuidv4()
    const dev: Device = {
      id, projectId, typeId: 'terminal', name: `终端-${i + 1}`,
      x: 80 + i * 180, y: 400, ports: makeDevicePorts(id, 4),
    }
    dev.ports.forEach((p) => { p.deviceId = dev.id })
    return dev
  })

  const connections: Connection[] = terminals.map((t, i) => ({
    id: uuidv4(), projectId,
    sourcePortId: switchDev.ports[i].id,
    targetPortId: t.ports[0].id,
    cableType: 'cat6' as const, label: '',
  }))

  return { devices: [switchDev, ...terminals], connections }
}

function ringTopology() {
  const projectId = '__template__'
  const switches: Device[] = Array.from({ length: 4 }, (_, i) => {
    const id = uuidv4()
    const dev: Device = {
      id, projectId, typeId: 'switch', name: `交换机-${i + 1}`,
      x: 100 + (i % 2) * 300, y: i < 2 ? 100 : 300, ports: makeDevicePorts(id, 8),
    }
    dev.ports.forEach((p) => { p.deviceId = dev.id })
    return dev
  })

  const connections: Connection[] = switches.map((s, i) => ({
    id: uuidv4(), projectId,
    sourcePortId: s.ports[0].id,
    targetPortId: switches[(i + 1) % switches.length].ports[1].id,
    cableType: 'fiber' as const, label: '',
  }))

  return { devices: switches, connections }
}

function treeTopology() {
  const projectId = '__template__'
  const coreId = uuidv4()
  const core: Device = {
    id: coreId, projectId, typeId: 'switch', name: '核心交换机',
    x: 250, y: 60, ports: makeDevicePorts(coreId, 8),
  }
  core.ports.forEach((p) => { p.deviceId = core.id })

  const distSwitches: Device[] = Array.from({ length: 2 }, (_, i) => {
    const id = uuidv4()
    const dev: Device = {
      id, projectId, typeId: 'switch', name: `汇聚交换机-${i + 1}`,
      x: 100 + i * 300, y: 200, ports: makeDevicePorts(id, 8),
    }
    dev.ports.forEach((p) => { p.deviceId = dev.id })
    return dev
  })

  const accessSwitches: Device[] = Array.from({ length: 4 }, (_, i) => {
    const id = uuidv4()
    const dev: Device = {
      id, projectId, typeId: 'switch', name: `接入交换机-${i + 1}`,
      x: 30 + i * 160, y: 360, ports: makeDevicePorts(id, 4),
    }
    dev.ports.forEach((p) => { p.deviceId = dev.id })
    return dev
  })

  const connections: Connection[] = [
    ...distSwitches.map((d, i) => ({
      id: uuidv4(), projectId,
      sourcePortId: core.ports[i].id,
      targetPortId: d.ports[0].id,
      cableType: 'fiber' as const, label: '',
    })),
    ...accessSwitches.map((a, i) => ({
      id: uuidv4(), projectId,
      sourcePortId: distSwitches[Math.floor(i / 2)].ports[2 + (i % 2)].id,
      targetPortId: a.ports[0].id,
      cableType: 'cat6' as const, label: '',
    })),
  ]

  return { devices: [core, ...distSwitches, ...accessSwitches], connections }
}

function haPairTopology() {
  const projectId = '__template__'
  const firewalls: Device[] = Array.from({ length: 2 }, (_, i) => {
    const id = uuidv4()
    const dev: Device = {
      id, projectId, typeId: 'firewall', name: `防火墙-${i + 1}`,
      x: 100 + i * 250, y: 60, ports: makeDevicePorts(id, 8),
    }
    dev.ports.forEach((p) => { p.deviceId = dev.id })
    return dev
  })

  const switches: Device[] = Array.from({ length: 2 }, (_, i) => {
    const id = uuidv4()
    const dev: Device = {
      id, projectId, typeId: 'switch', name: `交换机-${i + 1}`,
      x: 100 + i * 250, y: 250, ports: makeDevicePorts(id, 8),
    }
    dev.ports.forEach((p) => { p.deviceId = dev.id })
    return dev
  })

  const connections: Connection[] = [
    {
      id: uuidv4(), projectId,
      sourcePortId: firewalls[0].ports[0].id,
      targetPortId: firewalls[1].ports[0].id,
      cableType: 'fiber' as const, label: 'HA',
    },
    ...firewalls.flatMap((fw, fi) =>
      switches.map((sw, si) => ({
        id: uuidv4(), projectId,
        sourcePortId: fw.ports[1 + si].id,
        targetPortId: sw.ports[fi].id,
        cableType: 'cat6' as const, label: '',
      }))
    ),
  ]

  return { devices: [...firewalls, ...switches], connections }
}

function serverRoomTopology() {
  const projectId = '__template__'
  const switches: Device[] = Array.from({ length: 2 }, (_, i) => {
    const id = uuidv4()
    const dev: Device = {
      id, projectId, typeId: 'switch', name: `交换机-${i + 1}`,
      x: 150 + i * 200, y: 60, ports: makeDevicePorts(id, 8),
    }
    dev.ports.forEach((p) => { p.deviceId = dev.id })
    return dev
  })

  const patchPanelId = uuidv4()
  const patchPanel: Device = {
    id: patchPanelId, projectId, typeId: 'patch-panel', name: '配线架',
    x: 200, y: 200, ports: makeDevicePorts(patchPanelId, 12),
  }
  patchPanel.ports.forEach((p) => { p.deviceId = patchPanel.id })

  const servers: Device[] = Array.from({ length: 4 }, (_, i) => {
    const id = uuidv4()
    const dev: Device = {
      id, projectId, typeId: 'server', name: `服务器-${i + 1}`,
      x: 60 + i * 150, y: 360, ports: makeDevicePorts(id, 4),
    }
    dev.ports.forEach((p) => { p.deviceId = dev.id })
    return dev
  })

  const connections: Connection[] = [
    {
      id: uuidv4(), projectId,
      sourcePortId: switches[0].ports[0].id,
      targetPortId: switches[1].ports[0].id,
      cableType: 'fiber' as const, label: '',
    },
    {
      id: uuidv4(), projectId,
      sourcePortId: switches[0].ports[1].id,
      targetPortId: patchPanel.ports[0].id,
      cableType: 'cat6' as const, label: '',
    },
    {
      id: uuidv4(), projectId,
      sourcePortId: switches[1].ports[1].id,
      targetPortId: patchPanel.ports[1].id,
      cableType: 'cat6' as const, label: '',
    },
    ...servers.map((s, i) => ({
      id: uuidv4(), projectId,
      sourcePortId: patchPanel.ports[2 + i].id,
      targetPortId: s.ports[0].id,
      cableType: 'cat5e' as const, label: '',
    })),
  ]

  return { devices: [...switches, patchPanel, ...servers], connections }
}

function StarPreview() {
  return (
    <svg viewBox="0 0 80 60" className="h-12 w-16">
      <rect x="32" y="8" width="16" height="10" rx="1.5" fill="#3a5068" stroke="#3a5a6a" strokeWidth="0.5" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <line x1={40} y1={18} x2={10 + i * 20} y2={42} stroke="#22d3a7" strokeWidth="0.5" opacity={0.6} />
          <rect x={4 + i * 20} y={42} width="12" height="8" rx="1" fill="#3a5068" stroke="#3a5a6a" strokeWidth="0.5" />
        </g>
      ))}
    </svg>
  )
}

function RingPreview() {
  return (
    <svg viewBox="0 0 80 60" className="h-12 w-16">
      {[0, 1, 2, 3].map((i) => {
        const x = i < 2 ? 14 + i * 36 : 14 + (i - 2) * 36
        const y = i < 2 ? 10 : 36
        return <rect key={i} x={x} y={y} width="16" height="10" rx="1.5" fill="#3a5068" stroke="#3a5a6a" strokeWidth="0.5" />
      })}
      <path d="M22 20 Q40 28 58 20" fill="none" stroke="#ff7a45" strokeWidth="0.5" opacity={0.6} />
      <path d="M22 46 Q40 38 58 46" fill="none" stroke="#ff7a45" strokeWidth="0.5" opacity={0.6} />
      <line x1="14" y1="20" x2="14" y2="36" stroke="#ff7a45" strokeWidth="0.5" opacity={0.6} />
      <line x1="66" y1="20" x2="66" y2="36" stroke="#ff7a45" strokeWidth="0.5" opacity={0.6} />
    </svg>
  )
}

function TreePreview() {
  return (
    <svg viewBox="0 0 80 60" className="h-12 w-16">
      <rect x="30" y="2" width="20" height="10" rx="1.5" fill="#3a5068" stroke="#3a5a6a" strokeWidth="0.5" />
      {[0, 1].map((i) => (
        <g key={i}>
          <line x1={40} y1={12} x2={18 + i * 36} y2={22} stroke="#22d3a7" strokeWidth="0.5" opacity={0.6} />
          <rect x={10 + i * 36} y={22} width="16" height="8" rx="1" fill="#3a5068" stroke="#3a5a6a" strokeWidth="0.5" />
        </g>
      ))}
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <line x1={18 + (i < 2 ? 0 : 1) * 36} y1={30} x2={8 + i * 18} y2={44} stroke="#22d3a7" strokeWidth="0.5" opacity={0.4} />
          <rect x={2 + i * 18} y={44} width="14" height="8" rx="1" fill="#3a5068" stroke="#3a5a6a" strokeWidth="0.5" />
        </g>
      ))}
    </svg>
  )
}

function HaPreview() {
  return (
    <svg viewBox="0 0 80 60" className="h-12 w-16">
      {[0, 1].map((i) => (
        <rect key={`fw${i}`} x={10 + i * 36} y="6" width="20" height="12" rx="2" fill="#3a5068" stroke="#3a5a6a" strokeWidth="0.5" />
      ))}
      <line x1="30" y1="12" x2="46" y2="12" stroke="#ff7a45" strokeWidth="0.8" opacity={0.7} />
      {[0, 1].map((i) => (
        <g key={`sw${i}`}>
          <line x1={20 + i * 36} y1={18} x2={20 + i * 36} y2={36} stroke="#22d3a7" strokeWidth="0.5" opacity={0.6} />
          <rect x={10 + i * 36} y="36" width="20" height="12" rx="1.5" fill="#3a5068" stroke="#3a5a6a" strokeWidth="0.5" />
        </g>
      ))}
    </svg>
  )
}

function ServerRoomPreview() {
  return (
    <svg viewBox="0 0 80 60" className="h-12 w-16">
      {[0, 1].map((i) => (
        <rect key={i} x={14 + i * 28} y="4" width="16" height="8" rx="1" fill="#3a5068" stroke="#3a5a6a" strokeWidth="0.5" />
      ))}
      <rect x="24" y="20" width="24" height="8" rx="1" fill="#3a5068" stroke="#3a5a6a" strokeWidth="0.5" />
      {[0, 1, 2, 3].map((i) => (
        <g key={i}>
          <line x1={36} y1={28} x2={10 + i * 18} y2={42} stroke="#4a9eff" strokeWidth="0.5" opacity={0.5} />
          <rect x={4 + i * 18} y={42} width="14" height="10" rx="1" fill="#3a5068" stroke="#3a5a6a" strokeWidth="0.5" />
        </g>
      ))}
    </svg>
  )
}

function EmptyPreview() {
  return (
    <svg viewBox="0 0 80 60" className="h-12 w-16">
      <rect x="20" y="18" width="40" height="24" rx="2" fill="none" stroke="#3a5068" strokeWidth="1" strokeDasharray="4 2" />
      <line x1="32" y1="30" x2="48" y2="30" stroke="#3a5068" strokeWidth="1" />
      <line x1="40" y1="22" x2="40" y2="38" stroke="#3a5068" strokeWidth="1" />
    </svg>
  )
}

const templates: TemplateDef[] = [
  {
    name: '星型拓扑',
    desc: '中心交换机连接多个终端设备',
    generate: starTopology,
    preview: <StarPreview />,
  },
  {
    name: '环型拓扑',
    desc: '交换机首尾相连形成环路',
    generate: ringTopology,
    preview: <RingPreview />,
  },
  {
    name: '树型拓扑',
    desc: '核心-汇聚-接入三层架构',
    generate: treeTopology,
    preview: <TreePreview />,
  },
  {
    name: '双机热备',
    desc: '两台防火墙连接两台交换机',
    generate: haPairTopology,
    preview: <HaPreview />,
  },
  {
    name: '机房标准',
    desc: '交换机+配线架+服务器布局',
    generate: serverRoomTopology,
    preview: <ServerRoomPreview />,
  },
  {
    name: '空项目',
    desc: '从空白画布开始',
    generate: () => ({ devices: [], connections: [] }),
    preview: <EmptyPreview />,
  },
]

export default function TemplateDialog({ open, onClose, onSelect }: TemplateDialogProps) {
  if (!open) return null

  const handleSelect = (tpl: TemplateDef) => {
    const { devices, connections } = tpl.generate()
    onSelect(devices, connections)
    onClose()
  }

  return (
    <div className="animate-fade-in fixed inset-0 z-50 flex items-center justify-center bg-black/60" onClick={onClose}>
      <div
        className="w-[520px] rounded-lg border border-panel-border bg-panel-bg shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-panel-border px-4 py-3">
          <span className="text-sm font-semibold text-text-primary">选择模板</span>
          <button
            onClick={onClose}
            className="flex h-6 w-6 items-center justify-center rounded text-text-muted hover:bg-panel-hover hover:text-text-primary"
          >
            <X size={16} />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 p-4">
          {templates.map((tpl) => (
            <button
              key={tpl.name}
              onClick={() => handleSelect(tpl)}
              className="group flex flex-col items-center gap-2 rounded-lg border border-panel-border bg-canvas-bg p-3 transition-colors hover:border-accent-cyan/50 hover:bg-panel-hover"
            >
              <div className="flex h-12 items-center justify-center text-text-muted group-hover:text-text-primary">
                {tpl.preview}
              </div>
              <div className="text-center">
                <div className="text-xs font-medium text-text-primary">{tpl.name}</div>
                <div className="mt-0.5 text-[10px] text-text-muted">{tpl.desc}</div>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
