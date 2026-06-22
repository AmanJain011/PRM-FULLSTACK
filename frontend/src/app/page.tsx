"use client";

import { Loader2 } from "lucide-react";
import { useAuth } from "@/context/auth-context";

export default function Home() {
  const { loading } = useAuth();

  return (
    <div className="flex-1 flex flex-col items-center justify-center bg-black min-h-screen">
      <div className="space-y-4 text-center animate-pulse">
        <Loader2 className="mx-auto h-8 w-8 animate-spin text-neutral-400" />
        <p className="text-sm text-neutral-500 font-medium tracking-wide">
          Loading Resource Management Platform...
        </p>
      </div>
    </div>
  );
}
