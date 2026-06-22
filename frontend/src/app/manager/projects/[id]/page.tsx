"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { apiClient } from "@/lib/api-client";
import { Loader2, ArrowLeft, Calendar, Flag, Activity, Users, ShieldCheck, AlertTriangle, ArrowUpDown } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { DataTable } from "@/components/ui/data-table";
import { ColumnDef } from "@tanstack/react-table";
import { AddMilestoneDialog } from "@/components/manager/add-milestone-dialog";

const milestoneColumns: ColumnDef<any>[] = [
  {
    accessorKey: "title",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        className="-ml-4 hover:bg-transparent"
      >
        Milestone
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => <span className="font-medium">{row.getValue("title")}</span>,
  },
  {
    accessorKey: "due_date",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        className="-ml-4 hover:bg-transparent"
      >
        Due Date
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => <span className="text-muted-foreground">{new Date(row.getValue("due_date")).toLocaleDateString()}</span>,
  },
  {
    accessorKey: "status",
    header: "Status",
    cell: ({ row }) => (
      <span className="inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset bg-primary/10 text-primary ring-primary/20">
        {row.getValue("status")}
      </span>
    ),
  },
];

const allocationColumns: ColumnDef<any>[] = [
  {
    accessorKey: "employee_name",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        className="-ml-4 hover:bg-transparent"
      >
        Employee
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => <span className="font-medium">{row.getValue("employee_name")}</span>,
  },
  {
    accessorKey: "utilisation_percentage",
    header: ({ column }) => (
      <Button
        variant="ghost"
        onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
        className="-ml-4 hover:bg-transparent"
      >
        Util %
        <ArrowUpDown className="ml-2 h-4 w-4" />
      </Button>
    ),
    cell: ({ row }) => (
      <span className="inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset bg-emerald-500/10 text-emerald-500 ring-emerald-500/20">
        {row.getValue("utilisation_percentage")}%
      </span>
    ),
  },
  {
    id: "date_range",
    header: "Date Range",
    cell: ({ row }) => (
      <span className="text-muted-foreground text-xs">
        {new Date(row.original.from_date).toLocaleDateString()} - {new Date(row.original.to_date).toLocaleDateString()}
      </span>
    ),
  },
];

export default function ProjectDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [project, setProject] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Health summary state
  const [riskSummary, setRiskSummary] = useState<any>(null);
  const [loadingRisk, setLoadingRisk] = useState(false);
  const [isRiskModalOpen, setIsRiskModalOpen] = useState(false);

  const fetchProjectDetails = async () => {
    if (!id) {
      console.log("fetchProjectDetails: id is empty");
      return;
    }
    setLoading(true);
    try {
      console.log("fetchProjectDetails: fetching project detail, id =", id);
      const response = await apiClient.get(`/projects/${id}`);
      console.log("fetchProjectDetails: project detail =", response.data);
      setProject(response.data);
    } catch (error: any) {
      console.error("fetchProjectDetails error:", error);
      toast.error(error.response?.data?.message || "Failed to load project details");
      router.push("/manager/projects");
    } finally {
      setLoading(false);
    }
  };

  const generateRiskSummary = async () => {
    setLoadingRisk(true);
    try {
      const response = await apiClient.get(`/projects/${id}/risk-summary`);
      setRiskSummary(response.data);
      setIsRiskModalOpen(true);
      toast.success("AI Diagnostics generated!");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to generate diagnostic report");
    } finally {
      setLoadingRisk(false);
    }
  };

  useEffect(() => {
    fetchProjectDetails();
  }, [id]);

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!project) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4 sticky top-0 z-50 -mx-6 -mt-6 px-6 pt-6 pb-4 bg-background border-b shadow-sm mb-6">
        <Link href="/manager/projects">
          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full bg-muted">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h2 className="text-2xl font-heading font-bold tracking-tight">{project.project_name}</h2>
          <p className="text-muted-foreground">Portfolio Details & Active Milestones</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Main Details */}
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Project Specification</CardTitle>
            <CardDescription>{project.description || "No description provided."}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center space-x-12">
              <div className="flex items-center space-x-2">
                <Calendar className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Start Date</p>
                  <p className="text-sm font-medium">{new Date(project.start_date).toLocaleDateString()}</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Calendar className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-xs font-medium text-muted-foreground">End Date</p>
                  <p className="text-sm font-medium">{new Date(project.end_date).toLocaleDateString()}</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Activity className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-xs font-medium text-muted-foreground">Status</p>
                  <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset bg-slate-500/10 text-slate-500 ring-slate-500/20">
                    {project.status}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-6 border-t space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-lg flex items-center">
                  <Flag className="mr-2 h-5 w-5 text-muted-foreground" />
                  Milestone Tracking
                </h3>
                <AddMilestoneDialog projectId={project.project_id} onMilestoneAdded={fetchProjectDetails} />
              </div>
              {project.milestones?.length > 0 ? (
                <div className="rounded-md border">
                  <DataTable columns={milestoneColumns} data={project.milestones} />
                </div>
              ) : (
                <div className="py-8 text-center border rounded-lg border-dashed bg-muted/10 text-sm text-muted-foreground">
                  No milestones configured for this project.
                </div>
              )}
            </div>

            <div className="pt-6 border-t space-y-4">
              <h3 className="font-semibold text-lg flex items-center">
                <Users className="mr-2 h-5 w-5 text-muted-foreground" />
                Resource Allocations
              </h3>
              {project.allocations?.length > 0 ? (
                <div className="rounded-md border">
                  <DataTable columns={allocationColumns} data={project.allocations} />
                </div>
              ) : (
                <div className="py-8 text-center border rounded-lg border-dashed bg-muted/10 text-sm text-muted-foreground">
                  No resources allocated to this project.
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Dynamic Health Card */}
        <div className="space-y-6 md:col-span-1 md:sticky md:top-24 self-start">
          <Card>
            <CardHeader>
              <CardTitle>Health Diagnostics</CardTitle>
              <CardDescription>Live algorithmic health assessment</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-col items-center justify-center p-6 bg-muted/30 rounded-lg border">
                {project.healthStatus === "ON_TRACK" ? (
                  <ShieldCheck className="h-16 w-16 text-emerald-500 mb-2" />
                ) : project.healthStatus === "ATTENTION" ? (
                  <AlertTriangle className="h-16 w-16 text-amber-500 mb-2" />
                ) : (
                  <Activity className="h-16 w-16 text-destructive mb-2" />
                )}
                <h3 className="text-xl font-bold tracking-tight">
                  {project.healthStatus === "ON_TRACK" ? "On Track" :
                    project.healthStatus === "ATTENTION" ? "Needs Attention" : "At Risk"}
                </h3>
              </div>

              {project.milestoneWarnings?.length > 0 && (
                <div className="space-y-2 mt-4">
                  <h4 className="text-sm font-semibold text-destructive">Milestone Warnings</h4>
                  <ul className="text-xs text-muted-foreground list-disc pl-4 space-y-1">
                    {project.milestoneWarnings.map((w: string, i: number) => <li key={i}>{w}</li>)}
                  </ul>
                </div>
              )}

              {project.timesheetWarnings?.length > 0 && (
                <div className="space-y-2 mt-4">
                  <h4 className="text-sm font-semibold text-amber-500">Timesheet Warnings</h4>
                  <ul className="text-xs text-muted-foreground list-disc pl-4 space-y-1">
                    {project.timesheetWarnings.map((w: string, i: number) => <li key={i}>{w}</li>)}
                  </ul>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-4 border-b bg-primary/5">
              <CardTitle className="text-primary flex items-center">
                AI Risk Assessment
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 space-y-4">
              {riskSummary ? (
                <div className="text-center py-4">
                  <ShieldCheck className="mx-auto h-12 w-12 text-primary/40 mb-2" />
                  <p className="text-sm text-muted-foreground mb-4">
                    Diagnostics report is ready for viewing.
                  </p>
                  <Button onClick={() => setIsRiskModalOpen(true)} className="w-full" variant="outline">
                    View AI Report
                  </Button>
                  <Button onClick={generateRiskSummary} disabled={loadingRisk} className="w-full mt-2">
                    {loadingRisk && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Regenerate Report
                  </Button>
                </div>
              ) : (
                <div className="text-center py-4">
                  <p className="text-sm text-muted-foreground mb-4">
                    Generate a deep diagnostic report using Google Gemini 2.0.
                  </p>
                  <Button onClick={generateRiskSummary} disabled={loadingRisk} className="w-full">
                    {loadingRisk && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Run AI Diagnostics
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <Dialog open={isRiskModalOpen} onOpenChange={setIsRiskModalOpen}>
        <DialogContent className="sm:max-w-[600px]">
          <DialogHeader>
            <DialogTitle className="flex items-center text-xl">
              <Activity className="mr-2 h-5 w-5 text-primary" />
              AI Risk Assessment Report
            </DialogTitle>
            <DialogDescription>
              Diagnostic insights generated by Google Gemini 2.0.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            {riskSummary && (
              <div className="text-sm prose prose-sm dark:prose-invert">
                <div className="p-4 bg-muted/30 rounded-lg border leading-relaxed">
                  <p>{riskSummary.riskSummary || riskSummary.assessment}</p>
                </div>
                {riskSummary.recommended_actions && riskSummary.recommended_actions.length > 0 && (
                  <div className="mt-6">
                    <p className="font-semibold text-primary mb-2 flex items-center">
                      <AlertTriangle className="mr-2 h-4 w-4" />
                      Recommended Actions:
                    </p>
                    <ul className="list-disc pl-4 space-y-2">
                      {riskSummary.recommended_actions.map((act: string, idx: number) => (
                        <li key={idx} className="text-muted-foreground">{act}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
          <div className="flex justify-end pt-4 border-t mt-4">
            <Button onClick={() => setIsRiskModalOpen(false)}>Close Report</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
