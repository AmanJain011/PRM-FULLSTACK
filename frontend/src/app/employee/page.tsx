"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/context/auth-context";
import { apiClient } from "@/lib/api-client";
import { Briefcase, Building, UserCheck, Calendar, Activity, Loader2 } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const [allocations, setAllocations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Helper to get the Monday of the current week
  const getMonday = (d: Date) => {
    const date = new Date(d);
    const day = date.getDay();
    const diff = date.getDate() - day + (day === 0 ? -6 : 1);
    date.setDate(diff);
    date.setHours(0, 0, 0, 0);
    return date;
  };

  useEffect(() => {
    const fetchAllocations = async () => {
      try {
        const localMonday = getMonday(new Date());
        const utcMonday = new Date(Date.UTC(localMonday.getFullYear(), localMonday.getMonth(), localMonday.getDate()));
        const response = await apiClient.get(`/timesheets/my-allocations?week_start_date=${utcMonday.toISOString()}`);
        setAllocations(response.data);
      } catch (error) {
        console.error("Failed to load allocations", error);
      } finally {
        setLoading(false);
      }
    };
    fetchAllocations();
  }, []);

  const employee = user?.employee;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-heading font-bold tracking-tight">Welcome, {employee?.full_name || user?.username}</h2>
        <p className="text-muted-foreground">Here is your current resource profile and active assignments.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        {/* Profile Summary Card */}
        <Card className="md:col-span-1 shadow-sm">
          <CardHeader>
            <CardTitle>My Profile</CardTitle>
            <CardDescription>System registry details</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center space-x-3 text-sm">
              <Building className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium text-foreground">Department</p>
                <p className="text-muted-foreground">{employee?.department || "N/A"}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3 text-sm">
              <Briefcase className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium text-foreground">Designation</p>
                <p className="text-muted-foreground">{employee?.designation || "N/A"}</p>
              </div>
            </div>
            <div className="flex items-center space-x-3 text-sm">
              <UserCheck className="h-5 w-5 text-muted-foreground" />
              <div>
                <p className="font-medium text-foreground">Status</p>
                <span className="inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset bg-emerald-500/10 text-emerald-500 ring-emerald-500/20">
                  {employee?.status || "Active"}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Current Allocations Card */}
        <Card className="md:col-span-2 shadow-sm">
          <CardHeader className="flex flex-row items-start justify-between">
            <div>
              <CardTitle>Current Week Allocations</CardTitle>
              <CardDescription>Your assigned projects for the week of {getMonday(new Date()).toLocaleDateString()}</CardDescription>
            </div>
            <Link href="/employee/timesheets/new">
              <Button size="sm">Log Timesheet</Button>
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-6">
                <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
              </div>
            ) : allocations.length === 0 ? (
              <div className="py-8 text-center border rounded-lg border-dashed bg-muted/10">
                <Activity className="mx-auto h-8 w-8 text-muted-foreground/50 mb-2" />
                <p className="text-sm text-muted-foreground font-medium">You are currently on the Bench.</p>
                <p className="text-xs text-muted-foreground mt-1">No active projects allocated for this week.</p>
              </div>
            ) : (
              <div className="rounded-md border">
                <Table>
                  <TableHeader className="bg-muted/50">
                    <TableRow>
                      <TableHead>Project</TableHead>
                      <TableHead>Utilization</TableHead>
                      <TableHead>Max Weekly Hours</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {allocations.map((alloc) => (
                      <TableRow key={alloc.allocation_id}>
                        <TableCell className="font-medium">{alloc.project_name}</TableCell>
                        <TableCell>
                          <span className="inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset bg-primary/10 text-primary ring-primary/20">
                            {alloc.utilisation_percentage}%
                          </span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center text-sm">
                            <Calendar className="mr-2 h-4 w-4 text-muted-foreground" />
                            {alloc.max_hours_allowed} hrs
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
