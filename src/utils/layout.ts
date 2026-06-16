import type { Device, Connection } from '../../shared/types'

const LAYER_GAP = 300
const ROW_GAP = 150

export function autoLayout(devices: Device[], connections: Connection[]): Device[] {
  if (devices.length === 0) return []

  const adjacency = new Map<string, Set<string>>()
  for (const d of devices) {
    adjacency.set(d.id, new Set())
  }
  for (const conn of connections) {
    const srcDevice = findDeviceByPortId(devices, conn.sourcePortId)
    const tgtDevice = findDeviceByPortId(devices, conn.targetPortId)
    if (srcDevice && tgtDevice && srcDevice.id !== tgtDevice.id) {
      adjacency.get(srcDevice.id)!.add(tgtDevice.id)
      adjacency.get(tgtDevice.id)!.add(srcDevice.id)
    }
  }

  const visited = new Set<string>()
  const layers = new Map<string, number>()

  for (const deviceId of devices.map((d) => d.id)) {
    if (visited.has(deviceId)) continue
    const queue: { id: string; layer: number }[] = [{ id: deviceId, layer: 0 }]
    while (queue.length > 0) {
      const { id, layer } = queue.shift()!
      if (visited.has(id)) {
        layers.set(id, Math.min(layers.get(id)!, layer))
        continue
      }
      visited.add(id)
      layers.set(id, layer)
      for (const neighbor of adjacency.get(id) ?? []) {
        if (!visited.has(neighbor)) {
          queue.push({ id: neighbor, layer: layer + 1 })
        }
      }
    }
  }

  const layerGroups = new Map<number, string[]>()
  for (const [id, layer] of layers) {
    if (!layerGroups.has(layer)) layerGroups.set(layer, [])
    layerGroups.get(layer)!.push(id)
  }

  const sortedLayers = [...layerGroups.entries()].sort((a, b) => a[0] - b[0])

  const maxLayerSize = Math.max(...sortedLayers.map(([, ids]) => ids.length))
  const canvasHeight = maxLayerSize * ROW_GAP

  const result = devices.map((d) => {
    const layer = layers.get(d.id) ?? 0
    const layerDevices = layerGroups.get(layer) ?? []
    const indexInLayer = layerDevices.indexOf(d.id)
    const layerSize = layerDevices.length
    const layerHeight = layerSize * ROW_GAP
    const offsetY = (canvasHeight - layerHeight) / 2

    return {
      ...d,
      x: layer * LAYER_GAP,
      y: indexInLayer * ROW_GAP + offsetY,
    }
  })

  return result
}

function findDeviceByPortId(devices: Device[], portId: string): Device | undefined {
  return devices.find((d) => d.ports.some((p) => p.id === portId))
}
