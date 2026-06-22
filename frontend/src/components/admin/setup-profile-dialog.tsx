"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const profileSchema = z.object({
  full_name: z.string().min(2, "Full name must be at least 2 characters"),
  department: z.string().min(2, "Department is required"),
  designation: z.string().min(2, "Designation is required"),
});

type ProfileValues = z.infer<typeof profileSchema>;

interface SetupProfileDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  userId: number | null;
  userEmail: string;
  onSuccess: () => void;
}

export function SetupProfileDialog({ open, onOpenChange, userId, userEmail, onSuccess }: SetupProfileDialogProps) {
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema) as any,
    defaultValues: {
      full_name: "",
      department: "",
      designation: "",
    },
  });

  const onSubmit = async (values: ProfileValues) => {
    if (!userId) return;
    setLoading(true);
    try {
      const payload = {
        user_id: userId,
        email: userEmail,
        ...values,
      };
      await apiClient.post("/employees", payload);
      toast.success("Profile setup successfully!");
      reset();
      onSuccess();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to setup profile");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Setup Profile Details</DialogTitle>
          <DialogDescription>
            Complete the profile details for this user account.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Full Name</Label>
            <Input placeholder="John Doe" {...register("full_name")} />
            {errors.full_name && (
              <p className="text-sm text-destructive">{errors.full_name.message}</p>
            )}
          </div>
          
          <div className="space-y-2">
            <Label>Department</Label>
            <select
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
              {...register("department")}
            >
              <option value="" className="bg-background text-foreground">Select Department</option>
              <option value="Engineering" className="bg-background text-foreground">Engineering</option>
              <option value="Product Management" className="bg-background text-foreground">Product Management</option>
              <option value="Quality Assurance" className="bg-background text-foreground">Quality Assurance</option>
              <option value="UI/UX Design" className="bg-background text-foreground">UI/UX Design</option>
              <option value="Operations" className="bg-background text-foreground">Operations</option>
              <option value="Administration" className="bg-background text-foreground">Administration</option>
            </select>
            {errors.department && (
              <p className="text-sm text-destructive">{errors.department.message}</p>
            )}
          </div>
          
          <div className="space-y-2">
            <Label>Designation</Label>
            <Input placeholder="Manager" {...register("designation")} />
            {errors.designation && (
              <p className="text-sm text-destructive">{errors.designation.message}</p>
            )}
          </div>

          <div className="pt-4 flex justify-end space-x-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Save Profile
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
