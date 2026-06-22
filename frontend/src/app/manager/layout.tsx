"use client";

import { useAuth } from "@/context/auth-context";
import { ManagerSidebar } from "@/components/layout/manager-sidebar";
import { ManagerHeader } from "@/components/layout/manager-header";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Loader2 } from "lucide-react";

export default function ManagerLayout({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, loading } = useAuth();
  const router = useRouter();
  const [isAuthorized, setIsAuthorized] = useState(false);

  useEffect(() => {
    if (!loading) {
      if (!isAuthenticated) {
        router.push("/login");
      } else {
        const role = String(user?.role).toUpperCase();
        if (role !== "MANAGER") {
          // Boot to root to be routed appropriately
          router.push("/");
        } else {
          setIsAuthorized(true);
        }
      }
    }
  }, [isAuthenticated, loading, user, router]);

  if (loading || !isAuthorized) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-background">
      <div className="hidden lg:block">
        <ManagerSidebar />
      </div>
      
      <div className="flex-1 flex flex-col overflow-hidden">
        <ManagerHeader />
        <main className="flex-1 overflow-y-auto bg-muted/30 hide-scrollbar">
          <div className="mx-auto max-w-7xl p-6">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
