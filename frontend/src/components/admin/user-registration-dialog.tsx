"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import { UserRole } from "@/context/auth-context";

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

const userSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  email: z.string().email("Invalid email format"),
  role: z.nativeEnum(UserRole),
  full_name: z.string().min(2, "Full name must be at least 2 characters"),
  department: z.string().min(2, "Department is required"),
  designation: z.string().min(2, "Designation is required"),
});

type UserValues = z.infer<typeof userSchema>;

interface UserRegistrationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function UserRegistrationDialog({ open, onOpenChange, onSuccess }: UserRegistrationDialogProps) {
  const [loading, setLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<UserValues>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      username: "",
      email: "",
      role: UserRole.EMPLOYEE,
    },
  });

  const onSubmit = async (values: UserValues) => {
    setLoading(true);
    try {
      // 1. Create the user account
      const userPayload = {
        username: values.username,
        email: values.email,
        role: values.role,
      };
      const userRes = await apiClient.post("/users", userPayload);
      const newUserId = userRes.data.id;

      // 2. Create the employee profile for ALL users
      const employeePayload = {
        user_id: newUserId,
        full_name: values.full_name,
        email: values.email,
        department: values.department,
        designation: values.designation,
      };
      await apiClient.post("/employees", employeePayload);

      toast.success("User created successfully!");
      reset();
      onSuccess();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to create user");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Create New User</DialogTitle>
          <DialogDescription>
            Register a new system user. The default password will be generated automatically.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Username</Label>
            <Input placeholder="johndoe" {...register("username")} />
            {errors.username && (
              <p className="text-sm text-destructive">{errors.username.message}</p>
            )}
          </div>
          
          <div className="space-y-2">
            <Label>Email</Label>
            <Input type="email" placeholder="user@example.com" {...register("email")} />
            {errors.email && (
              <p className="text-sm text-destructive">{errors.email.message}</p>
            )}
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

          <div className="pt-4 border-t">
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
              Create
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
