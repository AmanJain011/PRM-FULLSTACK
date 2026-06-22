"use client";

import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api-client";
import { Loader2, Plus, ArrowUpDown, MoreHorizontal } from "lucide-react";
import { toast } from "sonner";
import { ColumnDef } from "@tanstack/react-table";

import { DataTable } from "@/components/ui/data-table";
import { CreateProjectDialog } from "@/components/admin/create-project-dialog";
import { EditProjectDialog } from "@/components/admin/edit-project-dialog";
import { Pencil } from "lucide-react";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export interface AdminProject {
  id: number;
  name: string;
  status: string;
  start_date: string;
  end_date: string;
  manager: {
    username: string;
    employee?: {
      full_name: string;
    }
  };
}

export default function AdminProjectsPage() {
  const [projects, setProjects] = useState<AdminProject[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingProject, setEditingProject] = useState<AdminProject | null>(null);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get("/projects");
      setProjects(response.data);
    } catch (error: any) {
      toast.error("Failed to fetch projects");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, []);

  const columns: ColumnDef<AdminProject>[] = [
    {
      id: "sno",
      header: "S.No.",
      cell: ({ row }) => <span className="text-muted-foreground">{row.index + 1}</span>,
    },
    {
      accessorKey: "name",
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
      cell: ({ row }) => <span className="font-heading font-semibold tracking-tight">{row.getValue("name")}</span>,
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
      id: "manager",
      accessorFn: (row) => row.manager?.employee?.full_name || row.manager?.username || "Unassigned",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="-ml-4 hover:bg-transparent"
        >
          Assigned Manager
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => <span>{row.getValue("manager")}</span>,
    },
    {
      accessorKey: "start_date",
      header: "Start Date",
      cell: ({ row }) => {
        const date = row.getValue("start_date") as string;
        return <span className="text-muted-foreground">{new Date(date).toLocaleDateString()}</span>;
      },
    },
    {
      accessorKey: "end_date",
      header: "End Date",
      cell: ({ row }) => {
        const date = row.getValue("end_date") as string;
        return <span className="text-muted-foreground">{new Date(date).toLocaleDateString()}</span>;
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const project = row.original;
        return (
          <Button 
            variant="ghost" 
            size="sm" 
            className="h-8 px-2 text-primary hover:text-primary/80"
            onClick={() => setEditingProject(project)}
          >
            <Pencil className="h-4 w-4 mr-2" />
            Edit
          </Button>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-heading font-bold tracking-tight">Project Management</h2>
          <p className="text-muted-foreground">Manage organization projects and assignments.</p>
        </div>
        <CreateProjectDialog onProjectCreated={fetchProjects} />
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle>All Projects</CardTitle>
          <CardDescription>A complete list of projects and their assigned managers.</CardDescription>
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

      <EditProjectDialog
        project={editingProject}
        open={!!editingProject}
        onOpenChange={(open) => !open && setEditingProject(null)}
        onSuccess={() => {
          setEditingProject(null);
          fetchProjects();
        }}
      />
    </div>
  );
}
