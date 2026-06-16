import { Router, type Request, type Response } from 'express'
import { getDb } from '../database.js'
import type { DeviceType } from '../../shared/types.js'

const router = Router()

router.get('/', async (_req: Request, res: Response): Promise<void> => {
  const db = await getDb()
  const result = db.exec(
    'SELECT id, name, category, default_port_count, icon_path, width, height FROM device_types ORDER BY category, name',
  )
  const deviceTypes: DeviceType[] = result[0]?.values.map((row) => ({
    id: row[0] as string,
    name: row[1] as string,
    category: row[2] as string,
    defaultPortCount: row[3] as number,
    iconPath: row[4] as string,
    width: row[5] as number,
    height: row[6] as number,
  })) ?? []
  res.json({ success: true, data: deviceTypes })
})

export default router
