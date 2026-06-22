"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2, Search, BrainCircuit, UserCheck, Calendar, Briefcase, Star, ArrowUpDown, FileText } from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import { ColumnDef } from "@tanstack/react-table";
import { DataTable } from "@/components/ui/data-table";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

const matchSchema = z.object({
  requirement_description: z.string().min(10, "Description must be at least 10 characters"),
  hours_needed: z.coerce.number().min(1).max(40).optional(),
});

type MatchValues = z.infer<typeof matchSchema>;

const allocationSchema = z.object({
  project_id: z.coerce.number().min(1, "Please select a project"),
  from_date: z.string().min(1, "Start date is required"),
  to_date: z.string().min(1, "End date is required"),
  utilisation_percentage: z.coerce.number().min(1).max(100),
});

export default function ResourceAllocationPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);

  const [matching, setMatching] = useState(false);
  const [candidates, setCandidates] = useState<any[]>([]);

  const [selectedProjectId, setSelectedProjectId] = useState<number | "">("");

  // Allocation Modal State
  const [allocating, setAllocating] = useState(false);
  const [selectedCandidate, setSelectedCandidate] = useState<any>(null);

  // Details Modal State
  const [viewingDetails, setViewingDetails] = useState<any>(null);

  const {
    register: registerMatch,
    handleSubmit: handleMatchSubmit,
    formState: { errors: matchErrors },
  } = useForm<MatchValues>({
    resolver: zodResolver(matchSchema) as any,
    defaultValues: {
      requirement_description: "",
      hours_needed: 20,
    },
  });

  const {
    register: registerAlloc,
    handleSubmit: handleAllocSubmit,
    watch: watchAlloc,
    reset: resetAlloc,
    formState: { errors: allocErrors },
  } = useForm<z.infer<typeof allocationSchema>>({
    resolver: zodResolver(allocationSchema) as any,
    defaultValues: {
      utilisation_percentage: 50,
    },
  });

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        const response = await apiClient.get("/manager/projects");
        setProjects(response.data.filter((p: any) => p.status !== "COMPLETED"));
      } catch (error) {
        toast.error("Failed to load projects");
      } finally {
        setLoadingProjects(false);
      }
    };
    fetchProjects();
  }, []);

  const onMatch = async (values: MatchValues) => {
    if (!selectedProjectId) {
      toast.error("Please select a target project first");
      return;
    }

    setMatching(true);
    setCandidates([]);
    try {
      const response = await apiClient.post("/ai/skill-match", values);
      setCandidates(response.data);
      if (response.data.length === 0) {
        toast.info("No available candidates match these requirements.");
      } else {
        toast.success(`Found ${response.data.length} matching candidates!`);
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to run AI matcher");
    } finally {
      setMatching(false);
    }
  };

  const openAllocationModal = (candidate: any) => {
    setSelectedCandidate(candidate);
    const maxAvailable = Math.max(0, Math.min(100, candidate.availableCapacity ?? 100));
    const defaultVal = Math.min(50, maxAvailable);
    resetAlloc({
      project_id: Number(selectedProjectId),
      utilisation_percentage: defaultVal,
      from_date: "",
      to_date: "",
    });
  };

  const onAllocate = async (values: z.infer<typeof allocationSchema>) => {
    if (!selectedCandidate) return;

    const maxAvailable = Math.max(0, Math.min(100, selectedCandidate.availableCapacity ?? 100));
    if (values.utilisation_percentage > maxAvailable) {
      toast.error(`Cannot allocate more than available capacity of ${maxAvailable}%`);
      return;
    }

    setAllocating(true);
    try {
      await apiClient.post("/allocations", {
        project_id: values.project_id,
        employee_id: Number(selectedCandidate.employee_id),
        from_date: new Date(values.from_date).toISOString(),
        to_date: new Date(values.to_date).toISOString(),
        utilisation_percentage: values.utilisation_percentage,
      });
      toast.success("Resource successfully allocated!");
      setSelectedCandidate(null);
      // Remove candidate from list or refresh
      setCandidates(candidates.filter(c => c.employee_id !== selectedCandidate.employee_id));
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to allocate resource");
    } finally {
      setAllocating(false);
    }
  };

  const columns: ColumnDef<any>[] = [
    {
      id: "sno",
      header: "S.No.",
    },
    {
      accessorKey: "full_name",
      header: ({ column }) => {
        return (
          <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="-ml-4">
            Candidate
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const c = row.original;
        return (
          <div>
            <div className="font-medium text-base">{c.full_name}</div>
            <div className="flex items-center text-xs text-muted-foreground mt-1">
              <Briefcase className="mr-1 h-3 w-3" /> {c.designation}
            </div>
          </div>
        );
      },
    },
    {
      accessorKey: "availableCapacity",
      header: ({ column }) => {
        return (
          <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="-ml-4">
            Current Load
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const rawAvailable = row.original.availableCapacity ?? 100;
        const available = Math.max(0, Math.min(100, rawAvailable));
        const occupied = 100 - available;
        let badgeColor = "bg-emerald-500/10 text-emerald-500 ring-emerald-500/20 dark:bg-emerald-500/20";
        if (occupied >= 100) {
          badgeColor = "bg-destructive/10 text-destructive ring-destructive/20 dark:bg-destructive/20";
        } else if (occupied > 50) {
          badgeColor = "bg-amber-500/10 text-amber-500 ring-amber-500/20 dark:bg-amber-500/20";
        }
        return (
          <div className="flex flex-col gap-1">
            <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${badgeColor} w-fit`}>
              {occupied}% Occupied
            </span>
            <span className="text-xs text-muted-foreground font-medium">
              {available}% Available
            </span>
          </div>
        );
      },
    },
    {
      accessorKey: "match_score",
      header: ({ column }) => {
        return (
          <Button variant="ghost" onClick={() => column.toggleSorting(column.getIsSorted() === "asc")} className="-ml-4">
            Match Score
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        );
      },
      cell: ({ row }) => {
        const score = row.original.match_score;
        return (
          <div className="flex items-center font-medium">
            <Star className="mr-1 h-3.5 w-3.5 text-amber-500 fill-amber-500" />
            {(score * 100).toFixed(0)}%
          </div>
        );
      },
    },
    {
      id: "actions",
      header: () => <div className="text-right">Actions</div>,
      cell: ({ row }) => {
        const c = row.original;
        const isFull = (c.availableCapacity ?? 100) <= 0;
        return (
          <div className="flex justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => setViewingDetails(c)}>
              <FileText className="mr-2 h-3.5 w-3.5" />
              Details
            </Button>
            <Button 
              size="sm" 
              onClick={() => openAllocationModal(c)}
              disabled={isFull}
              className={isFull ? "bg-muted text-muted-foreground cursor-not-allowed hover:bg-muted" : ""}
            >
              {isFull ? "No Capacity" : "Allocate"}
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-heading font-bold tracking-tight">AI Resource Allocation</h2>
        <p className="text-muted-foreground">Find and deploy the best talent for your project roles using AI skill-matching.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Matcher Form */}
        <Card className="md:col-span-1 border-primary/20 shadow-md">
          <CardHeader className="bg-primary/5 pb-4 border-b">
            <CardTitle className="flex items-center text-primary">
              <BrainCircuit className="mr-2 h-5 w-5" />
              Intelligence Matcher
            </CardTitle>
            <CardDescription>
              Describe the role. AI will parse skills and find available candidates.
            </CardDescription>
          </CardHeader>
          <form onSubmit={handleMatchSubmit(onMatch)}>
            <CardContent className="space-y-4 pt-4">
              <div className="space-y-2">
                <Label>Target Project</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  value={selectedProjectId}
                  onChange={(e) => setSelectedProjectId(e.target.value ? Number(e.target.value) : "")}
                  disabled={loadingProjects}
                >
                  <option value="" className="bg-background">Select a project...</option>
                  {projects.map((p) => (
                    <option key={p.project_id} value={p.project_id} className="bg-background text-foreground">
                      {p.project_name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <Label>Role Requirements (Prompt)</Label>
                <Textarea
                  placeholder="e.g. Need a Senior Full-Stack dev with React and NestJS experience..."
                  className="min-h-[120px]"
                  {...registerMatch("requirement_description")}
                />
                {matchErrors.requirement_description && (
                  <p className="text-sm text-destructive">{matchErrors.requirement_description.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Expected Hours / Week</Label>
                <Input
                  type="number"
                  {...registerMatch("hours_needed")}
                  placeholder="20"
                />
                <p className="text-xs text-muted-foreground">Filters out staff lacking bandwidth.</p>
                {matchErrors.hours_needed && (
                  <p className="text-sm text-destructive">{matchErrors.hours_needed.message}</p>
                )}
              </div>
            </CardContent>
            <CardFooter>
              <Button type="submit" disabled={matching || !selectedProjectId} className="w-full">
                {matching ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Search className="mr-2 h-4 w-4" />
                )}
                {matching ? "Analyzing talent pool..." : "Find Candidates"}
              </Button>
            </CardFooter>
          </form>
        </Card>

        {/* Results Area */}
        <div className="md:col-span-2 space-y-4">
          <h3 className="text-lg font-medium flex items-center">
            <UserCheck className="mr-2 h-5 w-5 text-muted-foreground" />
            Recommended Candidates
          </h3>

          {!matching && candidates.length === 0 && (
            <Card className="border-dashed bg-muted/10">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <BrainCircuit className="h-12 w-12 text-muted-foreground/30 mb-4" />
                <p className="text-muted-foreground font-medium">No candidates to display</p>
                <p className="text-sm text-muted-foreground/80 mt-1">
                  Run the AI matcher to find suitable team members.
                </p>
              </CardContent>
            </Card>
          )}

          {matching && (
            <Card className="border-dashed">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <Loader2 className="h-12 w-12 text-primary animate-spin mb-4" />
                <p className="font-medium text-primary animate-pulse">Running AI inference...</p>
                <p className="text-sm text-muted-foreground mt-1">Cross-referencing skills and availability.</p>
              </CardContent>
            </Card>
          )}

          {!matching && candidates.length > 0 && (
            <DataTable columns={columns} data={candidates} searchKey="full_name" />
          )}
        </div>
      </div>

      {/* Allocation Dialog */}
      <Dialog open={!!selectedCandidate} onOpenChange={(open) => !open && setSelectedCandidate(null)}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Deploy Resource</DialogTitle>
            <DialogDescription>
              Finalize allocation details for <span className="font-semibold text-foreground">{selectedCandidate?.full_name}</span>.
              <span className="block mt-1.5 text-xs text-muted-foreground">
                Current Load: <strong className="text-foreground">{100 - (selectedCandidate?.availableCapacity ?? 100)}%</strong> occupied | Remaining Capacity: <strong className="text-foreground">{selectedCandidate?.availableCapacity ?? 100}%</strong>
              </span>
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAllocSubmit(onAllocate)} className="space-y-4 py-4">

            <input type="hidden" {...registerAlloc("project_id")} />

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-1">
                <Label>Start Date</Label>
                <Input type="date" {...registerAlloc("from_date")} />
                {allocErrors.from_date && (
                  <p className="text-sm text-destructive">{allocErrors.from_date.message}</p>
                )}
              </div>
              <div className="space-y-2 col-span-1">
                <Label>End Date</Label>
                <Input type="date" {...registerAlloc("to_date")} />
                {allocErrors.to_date && (
                  <p className="text-sm text-destructive">{allocErrors.to_date.message}</p>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex justify-between">
                <Label>Utilization Percentage (1-{selectedCandidate?.availableCapacity ?? 100})</Label>
                <span className="text-xs text-muted-foreground font-semibold">Max: {selectedCandidate?.availableCapacity ?? 100}%</span>
              </div>
              <div className="flex items-center space-x-4">
                <Input 
                  type="range" 
                  min="1" 
                  max={selectedCandidate?.availableCapacity ?? 100} 
                  className="flex-1 cursor-pointer" 
                  {...registerAlloc("utilisation_percentage")} 
                />
                <span className="font-mono text-sm w-12 text-right">
                  {watchAlloc("utilisation_percentage")}%
                </span>
              </div>
              <p className="text-xs text-muted-foreground">Adjust bandwidth allocation for this employee. Cannot exceed remaining capacity.</p>
              {allocErrors.utilisation_percentage && (
                <p className="text-sm text-destructive">{allocErrors.utilisation_percentage.message}</p>
              )}
            </div>

            <div className="pt-4 flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={() => setSelectedCandidate(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={allocating}>
                {allocating && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                <Calendar className="mr-2 h-4 w-4" />
                Confirm Allocation
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Details Dialog */}
      <Dialog open={!!viewingDetails} onOpenChange={(open) => !open && setViewingDetails(null)}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>Candidate Details</DialogTitle>
            <DialogDescription>
              AI analysis and matched skills for {viewingDetails?.full_name}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-6 py-4">
            <div className="bg-primary/5 p-4 rounded-lg border border-primary/20">
              <h4 className="text-sm font-semibold flex items-center mb-2">
                <BrainCircuit className="mr-2 h-4 w-4 text-primary" />
                AI Reasoning
              </h4>
              <p className="text-sm text-foreground/90 leading-relaxed italic">
                "{viewingDetails?.ai_reasoning}"
              </p>
            </div>

            <div>
              <h4 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground mb-3">
                Relevant Skills Extracted
              </h4>
              <div className="flex flex-wrap gap-2">
                {(viewingDetails?.matched_skills || []).map((skill: string, sIdx: number) => (
                  <span key={sIdx} className="inline-flex items-center rounded-md bg-secondary px-2.5 py-1 text-xs font-medium ring-1 ring-inset ring-secondary-foreground/10">
                    {skill}
                  </span>
                ))}
              </div>
            </div>
          </div>
          <div className="pt-4 flex justify-end">
            <Button onClick={() => setViewingDetails(null)}>Close</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
