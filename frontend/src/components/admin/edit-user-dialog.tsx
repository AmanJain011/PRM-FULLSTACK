"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import { UserRole, User } from "@/context/auth-context";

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

const editSchema = z.object({
  role: z.nativeEnum(UserRole),
  full_name: z.string().min(2, "Full name must be at least 2 characters"),
  department: z.string().min(2, "Department is required"),
  designation: z.string().min(2, "Designation is required"),
});

type EditValues = z.infer<typeof editSchema>;

interface EditUserDialogProps {
  user: User | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function EditUserDialog({ user, open, onOpenChange, onSuccess }: EditUserDialogProps) {
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EditValues>({
    resolver: zodResolver(editSchema),
  });

  // Populate form when dialog opens with a user
  useEffect(() => {
    if (user && open) {
      reset({
        role: (user.role as UserRole) || UserRole.EMPLOYEE,
        full_name: user.employee?.full_name || "",
        department: user.employee?.department || "",
        designation: user.employee?.designation || "",
      });
    }
  }, [user, open, reset]);

  const onSubmit = async (values: EditValues) => {
    if (!user) return;
    
    setLoading(true);
    try {
      await apiClient.put(`/users/${user.id}`, values);
      toast.success("User updated successfully!");
      onSuccess();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to update user");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Edit User</DialogTitle>
          <DialogDescription>
            Update user role and profile details. Username and email cannot be changed.
          </DialogDescription>
        </DialogHeader>
        
        {user && (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4 pb-2">
              <div className="space-y-1">
                <Label className="text-muted-foreground text-xs">Username</Label>
                <p className="text-sm font-medium">{user.username}</p>
              </div>
              <div className="space-y-1">
                <Label className="text-muted-foreground text-xs">Email</Label>
                <p className="text-sm font-medium">{user.employee?.email || user.username + "@prm.local"}</p>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Role</Label>
              <select
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                {...register("role")}
              >
                <option value={UserRole.EMPLOYEE} className="bg-background text-foreground">Employee</option>
                <option value={UserRole.MANAGER} className="bg-background text-foreground">Manager</option>
                <option value={UserRole.ADMIN} className="bg-background text-foreground">Admin</option>
              </select>
              {errors.role && (
                <p className="text-sm text-destructive">{errors.role.message}</p>
              )}
            </div>

            <div className="pt-2">
              <h4 className="text-sm font-medium mb-3">Profile Details</h4>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label>Full Name</Label>
                  <Input placeholder="John Doe" {...register("full_name")} />
                  {errors.full_name && (
                    <p className="text-sm text-destructive">{errors.full_name.message}</p>
                  )}
                </div>
                
                <div className="grid grid-cols-2 gap-4">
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
                    <Input placeholder="Software Developer" {...register("designation")} />
                    {errors.designation && (
                      <p className="text-sm text-destructive">{errors.designation.message}</p>
                    )}
                  </div>
                </div>
              </div>
            </div>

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
        )}
      </DialogContent>
    </Dialog>
  );
}
