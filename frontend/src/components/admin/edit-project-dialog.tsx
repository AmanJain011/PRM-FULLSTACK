"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import { useAuth } from "@/context/auth-context";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { AdminProject } from "@/app/admin/projects/page";

const projectSchema = z.object({
  name: z.string().min(3, "Project name must be at least 3 characters"),
  description: z.string().optional(),
  start_date: z.string().min(1, "Start date is required"),
  end_date: z.string().min(1, "End date is required"),
  status: z.enum(["PLANNED", "ACTIVE", "ON_HOLD", "COMPLETED"]).default("PLANNED"),
  manager_id: z.coerce.number().min(1, "Please select a manager"),
  manager_allocation_percentage: z.coerce.number().min(1, "Must be at least 1%").max(100, "Maximum is 100%").default(10),
}).refine((data) => new Date(data.start_date) < new Date(data.end_date), {
  message: "Start date must be before end date",
  path: ["end_date"],
});

type ProjectValues = z.infer<typeof projectSchema>;

interface EditProjectDialogProps {
  project: AdminProject | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function EditProjectDialog({ project, open, onOpenChange, onSuccess }: EditProjectDialogProps) {
  const [loading, setLoading] = useState(false);
  const [managers, setManagers] = useState<any[]>([]);
  const { user } = useAuth();

  useEffect(() => {
    if (open) {
      const fetchManagers = async () => {
        try {
          const res = await apiClient.get("/users");
          setManagers(res.data.filter((u: any) => u.role === "MANAGER" || u.role === "ADMIN"));
        } catch (e) {
          console.error("Failed to fetch managers");
        }
      };
      fetchManagers();
    }
  }, [open]);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<ProjectValues>({
    resolver: zodResolver(projectSchema) as any,
    defaultValues: {
      name: "",
      description: "",
      status: "PLANNED",
      manager_id: 0,
      manager_allocation_percentage: 10,
    },
  });

  useEffect(() => {
    if (project) {
      const managerId = (project as any).manager_user_id || (project as any).manager?.id || 0;
      const managerAlloc = (project as any).allocations?.find(
        (a: any) => Number(a.user_id) === Number(managerId)
      );
      const managerAllocationPercentage = managerAlloc ? Number(managerAlloc.utilization_pct) : 10;

      reset({
        name: project.name,
        description: (project as any).description || "",
        status: project.status as any,
        manager_id: Number(managerId),
        manager_allocation_percentage: managerAllocationPercentage,
        start_date: project.start_date ? new Date(project.start_date).toISOString().split('T')[0] : "",
        end_date: project.end_date ? new Date(project.end_date).toISOString().split('T')[0] : "",
      });
    }
  }, [project, reset]);

  const onSubmit = async (values: ProjectValues) => {
    if (!project) return;
    setLoading(true);
    try {
      await apiClient.put(`/projects/${project.id}`, {
        ...values,
        start_date: new Date(values.start_date).toISOString(),
        end_date: new Date(values.end_date).toISOString(),
      });
      toast.success("Project updated successfully!");
      onOpenChange(false);
      onSuccess();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to update project");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit Project</DialogTitle>
          <DialogDescription>
            Update project details and manager assignments.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label>Project Name</Label>
            <Input placeholder="e.g. Apollo Migration" {...register("name")} />
            {errors.name && <p className="text-sm text-destructive">{errors.name.message}</p>}
          </div>
          
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea placeholder="Brief summary of the project..." {...register("description")} />
            {errors.description && <p className="text-sm text-destructive">{errors.description.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Start Date</Label>
              <Input type="date" {...register("start_date")} />
              {errors.start_date && <p className="text-sm text-destructive">{errors.start_date.message}</p>}
            </div>
            <div className="space-y-2">
              <Label>End Date</Label>
              <Input type="date" {...register("end_date")} />
              {errors.end_date && <p className="text-sm text-destructive">{errors.end_date.message}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <Label>Initial Status</Label>
            <select
              className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
              {...register("status")}
            >
              <option className="bg-background text-foreground" value="PLANNED">Planned</option>
              <option className="bg-background text-foreground" value="ACTIVE">Active</option>
              <option className="bg-background text-foreground" value="ON_HOLD">On Hold</option>
            </select>
          </div>

          <div className="space-y-2">
            <Label>Assign Manager</Label>
            <select
              className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
              {...register("manager_id")}
            >
              <option className="bg-background text-foreground" value="0" disabled>Select a manager...</option>
              {managers.map((m) => (
                <option className="bg-background text-foreground" key={m.id} value={m.id}>{m.username} ({m.role})</option>
              ))}
            </select>
            {errors.manager_id && <p className="text-sm text-destructive">{errors.manager_id.message}</p>}
          </div>

          {watch("manager_id") > 0 && (
            <div className="space-y-2 p-3 border rounded-md bg-muted/20">
              <Label className="flex justify-between">
                <span>Manager Allocation</span>
                <span className="font-mono text-primary">{watch("manager_allocation_percentage") || 10}%</span>
              </Label>
              <Input type="range" min="1" max="100" className="w-full" {...register("manager_allocation_percentage")} />
              <p className="text-xs text-muted-foreground mt-1">Bandwidth reserved for managing this project.</p>
              {errors.manager_allocation_percentage && <p className="text-sm text-destructive">{errors.manager_allocation_percentage.message}</p>}
            </div>
          )}

          <div className="pt-4 flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
