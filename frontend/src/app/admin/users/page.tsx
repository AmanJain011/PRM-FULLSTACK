"use client";

import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api-client";
import { User, UserRole } from "@/context/auth-context";
import { Loader2, Plus, ShieldAlert, CheckCircle2, XCircle, MoreHorizontal, ArrowUpDown, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { ColumnDef } from "@tanstack/react-table";
import Link from "next/link";

import { DataTable } from "@/components/ui/data-table";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { UserRegistrationDialog } from "@/components/admin/user-registration-dialog";
import { SetupProfileDialog } from "@/components/admin/setup-profile-dialog";
import { EditUserDialog } from "@/components/admin/edit-user-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [setupProfileUser, setSetupProfileUser] = useState<User | null>(null);
  const [editUser, setEditUser] = useState<User | null>(null);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get("/users");
      setUsers(response.data);
    } catch (error: any) {
      toast.error("Failed to fetch users");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleToggleStatus = async (user: User) => {
    try {
      if (user.is_active) {
        await apiClient.put(`/users/${user.id}/deactivate`);
        toast.success(`User ${user.username} deactivated`);
      } else {
        await apiClient.put(`/users/${user.id}/reactivate`);
        toast.success(`User ${user.username} reactivated`);
      }
      fetchUsers();
    } catch (error) {
      toast.error("Failed to update user status");
    }
  };

  const columns: ColumnDef<User>[] = [
    {
      id: "sno",
      header: "S.No.",
      cell: ({ row }) => <span className="text-muted-foreground">{row.index + 1}</span>,
    },
    {
      id: "fullName",
      accessorFn: (row) => row.employee?.full_name || "-",
      header: "Full Name",
    },
    {
      accessorKey: "username",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="-ml-4 hover:bg-transparent"
          >
            Username
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        )
      },
    },
    {
      id: "email",
      accessorFn: (row) => row.employee?.email || row.username,
      header: "Email",
      cell: ({ row }) => <span className="text-muted-foreground">{row.getValue("email")}</span>,
    },
    {
      accessorKey: "role",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="-ml-4 hover:bg-transparent"
          >
            Role
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        )
      },
      cell: ({ row }) => {
        const role = String(row.getValue("role"));
        return (
          <span className="inline-flex items-center rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary ring-1 ring-inset ring-primary/20">
            {role}
          </span>
        );
      },
    },
    {
      accessorKey: "is_active",
      header: ({ column }) => {
        return (
          <Button
            variant="ghost"
            onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
            className="-ml-4 hover:bg-transparent"
          >
            Account Status
            <ArrowUpDown className="ml-2 h-4 w-4" />
          </Button>
        )
      },
      cell: ({ row }) => {
        const isActive = row.getValue("is_active") as boolean;
        return (
          <div className="flex items-center">
            {isActive ? (
              <>
                <CheckCircle2 className="mr-2 h-4 w-4 text-emerald-500" />
                <span className="text-emerald-500 font-medium text-sm">Active</span>
              </>
            ) : (
              <>
                <XCircle className="mr-2 h-4 w-4 text-destructive" />
                <span className="text-destructive font-medium text-sm">Inactive</span>
              </>
            )}
          </div>
        );
      },
    },
    {
      id: "work_status",
      accessorFn: (row) => row.employee?.status || "-",
      header: "Work Status",
      cell: ({ row }) => {
        const status = String(row.getValue("work_status"));
        if (status === "-") return <span className="text-muted-foreground">-</span>;

        return (
          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${status === 'ALLOCATED'
            ? 'bg-blue-500/10 text-blue-500 border border-blue-500/20'
            : 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
            }`}>
            {status}
          </span>
        );
      },
    },
    {
      id: "department",
      accessorFn: (row) => row.employee?.department || "-",
      header: "Department",
    },
    {
      id: "designation",
      accessorFn: (row) => row.employee?.designation || "-",
      header: "Designation",
      cell: ({ row }) => <span className="text-muted-foreground truncate max-w-[150px] block">{row.getValue("designation")}</span>,
    },
    {
      accessorKey: "force_password_change",
      header: "Security",
      cell: ({ row }) => {
        const forceChange = row.getValue("force_password_change") as boolean;
        return forceChange ? (
          <div className="flex items-center text-amber-500 text-sm">
            <ShieldAlert className="mr-1 h-4 w-4" />
            Pending Change
          </div>
        ) : (
          <span className="text-muted-foreground text-sm">Secure</span>
        );
      },
    },
    {
      id: "profile",
      header: "Profile",
      cell: ({ row }) => {
        const user = row.original;
        const employee = user.employee;

        if (!employee) {
          return (
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-2 text-xs"
              onClick={() => setSetupProfileUser(user)}
            >
              <Plus className="h-3 w-3 mr-1" />
              Setup
            </Button>
          );
        }

        return (
          <Link href={`/admin/profile/${employee.id}`}>
            <Button variant="ghost" size="sm" className="h-8 px-2 text-primary hover:text-primary/80">
              <ExternalLink className="h-4 w-4 mr-1" />
              View
            </Button>
          </Link>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const user = row.original;
        return (
          <DropdownMenu>
            <DropdownMenuTrigger className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-accent hover:text-accent-foreground transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring">
              <span className="sr-only">Open menu</span>
              <MoreHorizontal className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuGroup>
                <DropdownMenuLabel>Actions</DropdownMenuLabel>
                <DropdownMenuItem onClick={() => setEditUser(user)}>
                  Edit Details
                </DropdownMenuItem>
              </DropdownMenuGroup>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onClick={() => handleToggleStatus(user)}
                className={user.is_active ? "text-destructive" : ""}
              >
                {user.is_active ? "Deactivate User" : "Reactivate User"}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        );
      },
    },
  ];



  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-heading font-bold tracking-tight">User Management</h2>
          <p className="text-muted-foreground">Manage system access and roles.</p>
        </div>
        <Button onClick={() => setIsDialogOpen(true)}>
          <Plus className="mr-2 h-4 w-4" />
          Create User
        </Button>
      </div>

      <Card>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <DataTable columns={columns} data={users} />
          )}
        </CardContent>
      </Card>

      <UserRegistrationDialog
        open={isDialogOpen}
        onOpenChange={setIsDialogOpen}
        onSuccess={() => {
          setIsDialogOpen(false);
          fetchUsers();
        }}
      />

      <SetupProfileDialog
        open={!!setupProfileUser}
        onOpenChange={(open) => !open && setSetupProfileUser(null)}
        userId={setupProfileUser?.id || null}
        userEmail={setupProfileUser?.employee?.email || `${setupProfileUser?.username}@prm.local`}
        onSuccess={() => {
          setSetupProfileUser(null);
          fetchUsers();
        }}
      />

      <EditUserDialog
        user={editUser}
        open={!!editUser}
        onOpenChange={(open) => !open && setEditUser(null)}
        onSuccess={() => {
          setEditUser(null);
          fetchUsers();
        }}
      />
    </div>
  );
}
