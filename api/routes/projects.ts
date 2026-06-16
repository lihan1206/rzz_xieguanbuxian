import { Router, type Request, type Response } from 'express'
import { v4 as uuidv4 } from 'uuid'
import { getDb, markDirty } from '../database.js'
import type { Project, Device, Connection, ProjectDetail } from '../../shared/types.js'

const router = Router()

function mapProjectRow(row: unknown[]): Project {
  return {
    id: row[0] as string,
    name: row[1] as string,
    createdAt: row[2] as string,
    updatedAt: row[3] as string,
    thumbnail: (row[4] as string) ?? null,
  }
}

function mapDeviceRow(row: unknown[]): Device {
  return {
    id: row[0] as string,
    projectId: row[1] as string,
    typeId: row[2] as string,
    name: row[3] as string,
    x: row[4] as number,
    y: row[5] as number,
    ports: JSON.parse(row[6] as string),
  }
}

function mapConnectionRow(row: unknown[]): Connection {
  return {
    id: row[0] as string,
    projectId: row[1] as string,
    sourcePortId: row[2] as string,
    targetPortId: row[3] as string,
    cableType: row[4] as Connection['cableType'],
    label: row[5] as string,
  }
}

router.get('/', async (_req: Request, res: Response): Promise<void> => {
  const db = await getDb()
  const result = db.exec(
    'SELECT id, name, created_at, updated_at, thumbnail FROM projects ORDER BY updated_at DESC',
  )
  const projects: Project[] = result[0]?.values.map(mapProjectRow) ?? []
  res.json({ success: true, data: projects })
})

router.post('/', async (req: Request, res: Response): Promise<void> => {
  const { name } = req.body
  if (!name) {
    res.status(400).json({ success: false, error: '项目名称不能为空' })
    return
  }

  const db = await getDb()
  const id = uuidv4()
  const now = new Date().toISOString()

  db.run(
    'INSERT INTO projects (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)',
    [id, name, now, now],
  )
  markDirty()

  const project: Project = { id, name, createdAt: now, updatedAt: now, thumbnail: null }
  res.json({ success: true, data: project })
})

router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  const db = await getDb()
  const { id } = req.params

  const projectResult = db.exec(
    'SELECT id, name, created_at, updated_at, thumbnail FROM projects WHERE id = ?',
    [id],
  )
  if (!projectResult[0]?.values.length) {
    res.status(404).json({ success: false, error: '项目不存在' })
    return
  }

  const project = mapProjectRow(projectResult[0].values[0])

  const devicesResult = db.exec(
    'SELECT id, project_id, type_id, name, x, y, ports FROM devices WHERE project_id = ?',
    [id],
  )
  const devices: Device[] = devicesResult[0]?.values.map(mapDeviceRow) ?? []

  const connectionsResult = db.exec(
    'SELECT id, project_id, source_port_id, target_port_id, cable_type, label FROM connections WHERE project_id = ?',
    [id],
  )
  const connections: Connection[] = connectionsResult[0]?.values.map(mapConnectionRow) ?? []

  const detail: ProjectDetail = { ...project, devices, connections }
  res.json({ success: true, data: detail })
})

router.put('/:id', async (req: Request, res: Response): Promise<void> => {
  const db = await getDb()
  const { id } = req.params
  const { devices, connections } = req.body

  const projectResult = db.exec('SELECT id FROM projects WHERE id = ?', [id])
  if (!projectResult[0]?.values.length) {
    res.status(404).json({ success: false, error: '项目不存在' })
    return
  }

  const now = new Date().toISOString()

  try {
    db.exec('BEGIN TRANSACTION')

    db.run('DELETE FROM connections WHERE project_id = ?', [id])
    db.run('DELETE FROM devices WHERE project_id = ?', [id])
    db.run('UPDATE projects SET updated_at = ? WHERE id = ?', [now, id])

    if (Array.isArray(devices)) {
      for (const d of devices) {
        db.run(
          'INSERT INTO devices (id, project_id, type_id, name, x, y, ports) VALUES (?, ?, ?, ?, ?, ?, ?)',
          [d.id, id, d.typeId, d.name, d.x, d.y, JSON.stringify(d.ports)],
        )
      }
    }

    if (Array.isArray(connections)) {
      for (const c of connections) {
        db.run(
          'INSERT INTO connections (id, project_id, source_port_id, target_port_id, cable_type, label) VALUES (?, ?, ?, ?, ?, ?)',
          [c.id, id, c.sourcePortId, c.targetPortId, c.cableType, c.label],
        )
      }
    }

    db.exec('COMMIT')
    markDirty()
    res.json({ success: true, data: { updatedAt: now } })
  } catch {
    db.exec('ROLLBACK')
    res.status(500).json({ success: false, error: '更新项目失败' })
  }
})

router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  const db = await getDb()
  const { id } = req.params

  const projectResult = db.exec('SELECT id FROM projects WHERE id = ?', [id])
  if (!projectResult[0]?.values.length) {
    res.status(404).json({ success: false, error: '项目不存在' })
    return
  }

  db.run('DELETE FROM connections WHERE project_id = ?', [id])
  db.run('DELETE FROM devices WHERE project_id = ?', [id])
  db.run('DELETE FROM projects WHERE id = ?', [id])
  markDirty()

  res.json({ success: true })
})

router.patch('/:id', async (req: Request, res: Response): Promise<void> => {
  const db = await getDb()
  const { id } = req.params
  const { name } = req.body

  if (!name) {
    res.status(400).json({ success: false, error: '项目名称不能为空' })
    return
  }

  const projectResult = db.exec('SELECT id FROM projects WHERE id = ?', [id])
  if (!projectResult[0]?.values.length) {
    res.status(404).json({ success: false, error: '项目不存在' })
    return
  }

  const now = new Date().toISOString()
  db.run('UPDATE projects SET name = ?, updated_at = ? WHERE id = ?', [name, now, id])
  markDirty()

  res.json({ success: true, data: { name, updatedAt: now } })
})

export default router
