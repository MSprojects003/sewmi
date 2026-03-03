// src/components/AppLayout.tsx
import { AppSidebar } from "@/components/custom/AppSidebar";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { Outlet } from "react-router-dom";
import { usePageTitle } from "@/hooks/usePageTitle";   // ← new import

export default function AppLayout() {
  const pageTitle = usePageTitle();   // ← get dynamic title

  return (
    <SidebarProvider defaultOpen={true}>
      <div className="group flex h-dvh w-full">
        <AppSidebar />

        <SidebarInset>
          {/* Top bar with toggle button + dynamic title */}
          <header className="sticky top-0 z-10 flex h-14 shrink-0 items-center gap-2 border-b bg-background px-4">
            <SidebarTrigger />
            <div className="ml-2 text-lg font-semibold">{pageTitle}</div>  {/* ← dynamic! */}
          </header>

          {/* Main content */}
          <div className="flex flex-1 flex-col gap-4 p-4">
            <Outlet />
          </div>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}