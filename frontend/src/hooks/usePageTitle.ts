// src/hooks/usePageTitle.ts
import { useLocation } from "react-router-dom";
import { menuItems } from "@/components/custom/AppSidebar"; // import your menuItems array

export function usePageTitle() {
  const location = useLocation();
  const currentPath = location.pathname;

  // Find matching menu item
  const matchedItem = menuItems.find(
    (item:any) => item.url === currentPath || (item.url === "/" && currentPath === "/")
  );

  // Fallback title
  return matchedItem?.title || "Dashboard";
}