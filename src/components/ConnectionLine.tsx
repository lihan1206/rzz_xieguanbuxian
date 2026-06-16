import { useCallback, useMemo } from 'react'
import { useProjectStore } from '@/store/projectStore'
import { useEditorStore } from '@/store/editorStore'
import { CABLE_TYPE_COLORS } from '../../shared/types'
import type { Connection, Device, DeviceType } from '../../shared/types'

interface ConnectionLineProps {
  connection: Connection
  devices: Device[]
  isSelected: boolean
  connectionIndex: number
}

function getPortPosition(
  device: Device,
  portId: string,
  deviceType: DeviceType | undefined
): { x: number; y: number } | null {
  const port = device.ports.find((p) => p.id === portId)
  if (!port) return null

  const w = deviceType?.width ?? 120
  const h = deviceType?.height ?? 80

  const leftPorts = device.ports.filter((p) => p.side === 'left')
  const rightPorts = device.ports.filter((p) => p.side === 'right')

  if (port.side === 'left') {
    const idx = leftPorts.findIndex((p) => p.id === portId)
    return {
      x: device.x,
      y: device.y + (idx + 1) * (h / (leftPorts.length + 1)),
    }
  }
  if (port.side === 'right') {
    const idx = rightPorts.findIndex((p) => p.id === portId)
    return {
      x: device.x + w,
      y: device.y + (idx + 1) * (h / (rightPorts.length + 1)),
    }
  }
  return { x: device.x, y: device.y }
}

function buildOrthogonalPath(
  sx: number, sy: number,
  tx: number, ty: number,
  sourceSide: string,
  targetSide: string,
  offset: number
): string {
  const hGap = 40 + Math.abs(offset) * 8

  const sDir = sourceSide === 'right' ? 1 : -1
  const tDir = targetSide === 'right' ? 1 : -1

  const sx2 = sx + sDir * hGap
  const tx2 = tx + tDir * hGap

  if (Math.abs(sy - ty) < 2) {
    return `M ${sx} ${sy} L ${tx} ${ty}`
  }

  if ((sDir > 0 && tDir < 0) || (sDir < 0 && tDir > 0)) {
    const midX = (sx2 + tx2) / 2
    return [
      `M ${sx} ${sy}`,
      `L ${sx2} ${sy}`,
      `L ${midX} ${sy}`,
      `L ${midX} ${ty}`,
      `L ${tx2} ${ty}`,
      `L ${tx} ${ty}`,
    ].join(' ')
  }

  return [
    `M ${sx} ${sy}`,
    `L ${sx2} ${sy}`,
    `L ${sx2} ${ty}`,
    `L ${tx} ${ty}`,
  ].join(' ')
}

function getPortSide(device: Device, portId: string): string {
  const port = device.ports.find((p) => p.id === portId)
  return port?.side ?? 'right'
}

export default function ConnectionLine({ connection, devices, isSelected, connectionIndex }: ConnectionLineProps) {
  const { deviceTypes } = useProjectStore()
  const { selectConnection, connectionMode } = useEditorStore()

  const sourceDevice = useMemo(
    () => devices.find((d) => d.ports.some((p) => p.id === connection.sourcePortId)),
    [devices, connection.sourcePortId]
  )
  const targetDevice = useMemo(
    () => devices.find((d) => d.ports.some((p) => p.id === connection.targetPortId)),
    [devices, connection.targetPortId]
  )

  const sourcePos = useMemo(() => {
    if (!sourceDevice) return null
    const dt = deviceTypes.find((t) => t.id === sourceDevice.typeId)
    return getPortPosition(sourceDevice, connection.sourcePortId, dt)
  }, [sourceDevice, connection.sourcePortId, deviceTypes])

  const targetPos = useMemo(() => {
    if (!targetDevice) return null
    const dt = deviceTypes.find((t) => t.id === targetDevice.typeId)
    return getPortPosition(targetDevice, connection.targetPortId, dt)
  }, [targetDevice, connection.targetPortId, deviceTypes])

  const handleClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation()
      selectConnection(connection.id)
    },
    [connection.id, selectConnection]
  )

  if (!sourcePos || !targetPos) return null

  const color = CABLE_TYPE_COLORS[connection.cableType] ?? '#6e8498'

  let path: string
  let labelX: number
  let labelY: number

  if (connectionMode === 'orthogonal') {
    const sourceSide = sourceDevice ? getPortSide(sourceDevice, connection.sourcePortId) : 'right'
    const targetSide = targetDevice ? getPortSide(targetDevice, connection.targetPortId) : 'left'
    path = buildOrthogonalPath(
      sourcePos.x, sourcePos.y,
      targetPos.x, targetPos.y,
      sourceSide, targetSide,
      connectionIndex
    )
    labelX = (sourcePos.x + targetPos.x) / 2
    labelY = (sourcePos.y + targetPos.y) / 2
  } else {
    const dx = Math.abs(targetPos.x - sourcePos.x)
    const controlOffset = Math.max(50, dx * 0.4)
    path = `M ${sourcePos.x} ${sourcePos.y} C ${sourcePos.x + controlOffset} ${sourcePos.y}, ${targetPos.x - controlOffset} ${targetPos.y}, ${targetPos.x} ${targetPos.y}`
    labelX = (sourcePos.x + targetPos.x) / 2
    labelY = (sourcePos.y + targetPos.y) / 2 - 6
  }

  return (
    <g data-connection={connection.id} onClick={handleClick} className="cursor-pointer">
      {isSelected && (
        <path d={path} fill="none" stroke={color} strokeWidth={8} opacity={0.15} />
      )}
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={isSelected ? 3 : 2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d={path}
        fill="none"
        stroke="transparent"
        strokeWidth={12}
        className="hover:opacity-60"
      />
      {connection.label && (
        <text
          x={labelX}
          y={labelY}
          textAnchor="middle"
          fill={color}
          fontSize={10}
          fontFamily="inherit"
        >
          {connection.label}
        </text>
      )}
    </g>
  )
}
