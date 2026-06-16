import { useEffect, useState } from 'react'
import { Plus, FolderSymlink, Loader2, LayoutTemplate } from 'lucide-react'
import { useProjectStore } from '@/store/projectStore'
import ProjectCard from '@/components/ProjectCard'
import NewProjectDialog from '@/components/NewProjectDialog'

export default function Home() {
  const projects = useProjectStore((s) => s.projects)
  const loading = useProjectStore((s) => s.loading)
  const fetchProjects = useProjectStore((s) => s.fetchProjects)
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogWithTemplate, setDialogWithTemplate] = useState(false)

  useEffect(() => {
    fetchProjects()
  }, [fetchProjects])

  const handleNewProject = () => {
    setDialogWithTemplate(false)
    setDialogOpen(true)
  }

  const handleNewFromTemplate = () => {
    setDialogWithTemplate(true)
    setDialogOpen(true)
  }

  return (
    <div className="h-screen flex flex-col bg-canvas-bg overflow-hidden">
      <header className="flex items-center justify-between px-6 py-4 border-b border-panel-border bg-panel-bg/50 backdrop-blur-sm shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 rounded-md bg-accent-cyan/15 flex items-center justify-center">
            <FolderSymlink className="w-5 h-5 text-accent-cyan" />
          </div>
          <h1 className="text-lg font-semibold text-text-primary tracking-wide">
            携观布线图自动生成软件
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleNewProject}
            className="flex items-center gap-2 px-4 py-2 bg-accent-cyan hover:bg-accent-cyanDark text-white text-sm font-medium rounded-md transition-colors"
          >
            <Plus className="w-4 h-4" />
            新建项目
          </button>
          <button
            onClick={handleNewFromTemplate}
            className="flex items-center gap-2 px-4 py-2 border border-panel-border bg-panel-bg hover:bg-panel-hover text-text-secondary hover:text-text-primary text-sm font-medium rounded-md transition-colors"
          >
            <LayoutTemplate className="w-4 h-4" />
            从模板创建
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto p-6">
        {loading && projects.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <Loader2 className="w-8 h-8 text-accent-cyan animate-spin" />
          </div>
        ) : projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-4">
            <div className="w-20 h-20 rounded-2xl bg-panel-bg border border-panel-border flex items-center justify-center">
              <FolderSymlink className="w-10 h-10 text-text-muted/50" />
            </div>
            <div className="text-center">
              <p className="text-text-secondary text-base mb-1">暂无项目</p>
              <p className="text-text-muted text-sm">点击「新建项目」开始创建布线图</p>
            </div>
            <div className="flex items-center gap-3 mt-2">
              <button
                onClick={handleNewProject}
                className="flex items-center gap-2 px-5 py-2.5 bg-accent-cyan hover:bg-accent-cyanDark text-white text-sm font-medium rounded-md transition-colors"
              >
                <Plus className="w-4 h-4" />
                新建项目
              </button>
              <button
                onClick={handleNewFromTemplate}
                className="flex items-center gap-2 px-5 py-2.5 border border-panel-border bg-panel-bg hover:bg-panel-hover text-text-secondary hover:text-text-primary text-sm font-medium rounded-md transition-colors"
              >
                <LayoutTemplate className="w-4 h-4" />
                从模板创建
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {projects.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        )}
      </main>

      <NewProjectDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        showTemplates={dialogWithTemplate}
      />
    </div>
  )
}
