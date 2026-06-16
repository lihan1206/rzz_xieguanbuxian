import type { Project, ProjectDetail, DeviceType } from '../../shared/types'

const BASE_URL = '/api'

class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const url = `${BASE_URL}${path}`
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  })
  if (!res.ok) {
    const body = await res.text().catch(() => res.statusText)
    throw new ApiError(body || `Request failed: ${res.status}`, res.status)
  }
  if (res.status === 204) return undefined as T
  const json = await res.json()
  if (json.success && json.data !== undefined) return json.data as T
  return json as T
}

export async function fetchProjects(): Promise<Project[]> {
  return request<Project[]>('/projects')
}

export async function createProject(name: string): Promise<Project> {
  return request<Project>('/projects', {
    method: 'POST',
    body: JSON.stringify({ name }),
  })
}

export async function fetchProject(id: string): Promise<ProjectDetail> {
  return request<ProjectDetail>(`/projects/${id}`)
}

export async function updateProject(
  id: string,
  data: Partial<Pick<ProjectDetail, 'devices' | 'connections'>>
): Promise<ProjectDetail> {
  return request<ProjectDetail>(`/projects/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  })
}

export async function deleteProject(id: string): Promise<void> {
  return request<void>(`/projects/${id}`, {
    method: 'DELETE',
  })
}

export async function renameProject(id: string, name: string): Promise<Pick<Project, 'name' | 'updatedAt'>> {
  return request<Pick<Project, 'name' | 'updatedAt'>>(`/projects/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ name }),
  })
}

export async function fetchDeviceTypes(): Promise<DeviceType[]> {
  return request<DeviceType[]>('/device-types')
}
