import { Outlet } from 'react-router-dom'
import { Sidebar } from './Sidebar'
import { Navbar } from './Navbar'

interface LayoutProps {
  onTriggerDemo?: () => void
  isProcessing?: boolean
}

export function Layout({ onTriggerDemo, isProcessing }: LayoutProps) {
  return (
    <div className="flex min-h-screen bg-background text-foreground grid-pattern">
      <Sidebar onTriggerDemo={onTriggerDemo} isProcessing={isProcessing} />
      <div className="flex-1 flex flex-col min-w-0">
        <Navbar />
        <main className="flex-1 p-6 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
