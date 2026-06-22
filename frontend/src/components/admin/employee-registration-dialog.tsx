"use client";

import { useState, useEffect } from "react";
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

const employeeSchema = z.object({
  user_id: z.preprocess((val) => Number(val), z.number().min(1, "Please select a system user account")),
  full_name: z.string().min(2, "Full name must be at least 2 characters"),
  email: z.string().email("Invalid email format"),
  department: z.string().min(2, "Department is required"),
  designation: z.string().min(2, "Designation is required"),
  status: z.enum(["Active", "On Leave", "Terminated"]).default("Active"),
});

type EmployeeValues = z.infer<typeof employeeSchema>;

interface EmployeeRegistrationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
}

export function EmployeeRegistrationDialog({ open, onOpenChange, onSuccess }: EmployeeRegistrationDialogProps) {
  const [loading, setLoading] = useState(false);
  const [availableUsers, setAvailableUsers] = useState<any[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<EmployeeValues>({
    resolver: zodResolver(employeeSchema) as any,
    defaultValues: {
      full_name: "",
      email: "",
      department: "",
      designation: "",
      status: "Active",
    },
  });

  useEffect(() => {
    if (open) {
      fetchUnlinkedUsers();
    }
  }, [open]);

  const fetchUnlinkedUsers = async () => {
    setLoadingUsers(true);
    try {
      // In a real app, the backend might have an endpoint for unlinked users
      // For now we fetch all users and let the backend throw 409 if already linked
      const response = await apiClient.get("/users");
      setAvailableUsers(response.data.filter((u: any) => u.is_active));
    } catch (error) {
      toast.error("Failed to fetch system users");
    } finally {
      setLoadingUsers(false);
    }
  };

  const onSubmit = async (values: EmployeeValues) => {
    setLoading(true);
    try {
      await apiClient.post("/employees", {
        user_id: Number(values.user_id),
        full_name: values.full_name,
        email: values.email,
        department: values.department,
        designation: values.designation,
        status: values.status,
      });
      toast.success("Employee registered successfully!");
      reset();
      onSuccess();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to register employee");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Register Employee</DialogTitle>
          <DialogDescription>
            Create an organizational profile and link it to an existing system user account.
          </DialogDescription>
        </DialogHeader>
        
        {loadingUsers ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2 col-span-2">
                <Label>Link to System Account</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50"
                  {...register("user_id", { valueAsNumber: true })}
                >
                  <option value="">Select a user account...</option>
                  {availableUsers.map((user) => (
                    <option key={user.id} value={user.id} className="bg-background text-foreground">
                      {user.username} ({user.role})
                    </option>
                  ))}
                </select>
                {errors.user_id && (
                  <p className="text-sm text-destructive">{errors.user_id.message}</p>
                )}
              </div>

              <div className="space-y-2 col-span-2">
                <Label>Full Name</Label>
                <Input placeholder="Jane Doe" {...register("full_name")} />
                {errors.full_name && (
                  <p className="text-sm text-destructive">{errors.full_name.message}</p>
                )}
              </div>
              
              <div className="space-y-2 col-span-2">
                <Label>Corporate Email</Label>
                <Input type="email" placeholder="jane.doe@company.com" {...register("email")} />
                {errors.email && (
                  <p className="text-sm text-destructive">{errors.email.message}</p>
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
                <Input placeholder="Senior Developer" {...register("designation")} />
                {errors.designation && (
                  <p className="text-sm text-destructive">{errors.designation.message}</p>
                )}
              </div>
            </div>

            <div className="pt-4 flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={loading}>
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Register
              </Button>
            </div>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
