"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2, Plus } from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const milestoneSchema = z.object({
  title: z.string().min(3, "Milestone title must be at least 3 characters"),
  due_date: z.string().min(1, "Due date is required"),
  status: z.enum(["NOT_STARTED", "IN_PROGRESS", "DONE"]).default("NOT_STARTED"),
});

type MilestoneValues = z.infer<typeof milestoneSchema>;

export function AddMilestoneDialog({ projectId, onMilestoneAdded }: { projectId: number; onMilestoneAdded: () => void }) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<MilestoneValues>({
    resolver: zodResolver(milestoneSchema) as any,
    defaultValues: {
      title: "",
      status: "NOT_STARTED",
    },
  });

  const onSubmit = async (values: MilestoneValues) => {
    setLoading(true);
    try {
      await apiClient.post(`/projects/${projectId}/milestones`, {
        ...values,
        due_date: new Date(values.due_date).toISOString(),
      });
      toast.success("Milestone added successfully!");
      setOpen(false);
      reset();
      onMilestoneAdded();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to add milestone");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button size="sm" />}>
        <Plus className="mr-2 h-4 w-4" />
        Add Milestone
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Add New Milestone</DialogTitle>
          <DialogDescription>
            Define a new major deliverable or phase for this project.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-4">
          <div className="space-y-2">
            <Label>Milestone Title</Label>
            <Input placeholder="e.g. Design System Completion" {...register("title")} />
            {errors.title && <p className="text-sm text-destructive">{errors.title.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>Due Date</Label>
            <Input type="date" {...register("due_date")} />
            {errors.due_date && <p className="text-sm text-destructive">{errors.due_date.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>Status</Label>
            <select
              className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
              {...register("status")}
            >
              <option className="bg-background text-foreground" value="NOT_STARTED">Not Started</option>
              <option className="bg-background text-foreground" value="IN_PROGRESS">In Progress</option>
              <option className="bg-background text-foreground" value="DONE">Done</option>
            </select>
            {errors.status && <p className="text-sm text-destructive">{errors.status.message}</p>}
          </div>

          <div className="pt-4 flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Add Milestone
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
