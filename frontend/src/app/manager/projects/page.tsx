"use client";

import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api-client";
import { Loader2, FolderKanban, Plus, ExternalLink, Activity, AlertTriangle, ShieldCheck, ArrowUpDown } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { useAuth } from "@/context/auth-context";
import { ColumnDef } from "@tanstack/react-table";

import { DataTable } from "@/components/ui/data-table";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export interface ProjectHealth {
  project_id: number;
  project_name: string;
  status: string;
  start_date: string;
  end_date: string;
  healthStatus: "ON_TRACK" | "ATTENTION" | "AT_RISK";
  health_score?: number;
  milestone_count?: number;
  milestoneWarnings: string[];
  timesheetWarnings: string[];
}

export default function ManagerProjectsPage() {
  const { user } = useAuth();
  const [projects, setProjects] = useState<ProjectHealth[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get("/manager/projects");
      setProjects(response.data);
    } catch (error: any) {
      toast.error("Failed to fetch managed projects");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const columns: ColumnDef<ProjectHealth>[] = [
    {
      id: "sno",
      header: "S.No.",
      cell: ({ row }) => <span className="text-muted-foreground">{row.index + 1}</span>,
    },
    {
      accessorKey: "project_name",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="-ml-4 hover:bg-transparent"
        >
          Project Name
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => <span className="font-heading font-semibold tracking-tight">{row.getValue("project_name")}</span>,
    },
    {
      accessorKey: "status",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="-ml-4 hover:bg-transparent"
        >
          Status
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const status = String(row.getValue("status"));
        return (
          <span className="inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset bg-slate-500/10 text-slate-500 ring-slate-500/20">
            {status}
          </span>
        );
      },
    },
    {
      accessorKey: "healthStatus",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="-ml-4 hover:bg-transparent"
        >
          Health
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const health = String(row.getValue("healthStatus"));
        if (health === "ON_TRACK") {
          return (
            <div className="flex items-center text-emerald-500 font-medium text-sm">
              <ShieldCheck className="mr-1.5 h-4 w-4" /> On Track
            </div>
          );
        } else if (health === "ATTENTION") {
          return (
            <div className="flex items-center text-amber-500 font-medium text-sm">
              <AlertTriangle className="mr-1.5 h-4 w-4" /> Needs Attention
            </div>
          );
        }
        return (
          <div className="flex items-center text-destructive font-medium text-sm">
            <Activity className="mr-1.5 h-4 w-4" /> At Risk
          </div>
        );
      },
    },
    {
      accessorKey: "milestone_count",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="-ml-4 hover:bg-transparent"
        >
          Milestones
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
    },
    {
      id: "actions",
      header: "Details",
      cell: ({ row }) => {
        const project = row.original;
        return (
          <Link href={`/manager/projects/${project.project_id}`}>
            <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
              <span className="sr-only">Open Project</span>
              <ExternalLink className="h-4 w-4" />
            </Button>
          </Link>
        );
      },
    },
  ];



  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-heading font-bold tracking-tight">Project Portfolio</h2>
          <p className="text-muted-foreground">Monitor the health and milestones of your assigned projects.</p>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle>Active Projects</CardTitle>
          <CardDescription>A comprehensive overview including calculated health metrics.</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <DataTable columns={columns} data={projects} />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
