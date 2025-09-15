import { AppSidebar } from '../app-sidebar'
import { SidebarProvider } from '@/components/ui/sidebar'
import { ThemeProvider } from '../theme-provider'

export default function AppSidebarExample() {
  const style = {
    "--sidebar-width": "20rem",
    "--sidebar-width-icon": "4rem",
  }

  return (
    <ThemeProvider>
      <SidebarProvider style={style as React.CSSProperties}>
        <div className="flex h-96 w-full border rounded-lg overflow-hidden">
          <AppSidebar />
          <div className="flex-1 p-6 bg-background">
            <h2 className="text-lg font-semibold mb-2">Main Content Area</h2>
            <p className="text-muted-foreground">This is where the main application content would appear.</p>
          </div>
        </div>
      </SidebarProvider>
    </ThemeProvider>
  )
}