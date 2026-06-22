"use client";

import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api-client";
import { Loader2, Calendar, Clock, CheckCircle2, FileText, Filter, ArrowUpDown, Lock, Unlock } from "lucide-react";
import { toast } from "sonner";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/ui/data-table";
import { ColumnDef } from "@tanstack/react-table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const formatWeekStartDate = (dateInput: string | Date): string => {
  const dateObj = new Date(dateInput);
  if (isNaN(dateObj.getTime())) return "N/A";
  
  // Find Monday of the week in UTC
  const day = dateObj.getUTCDay();
  const diff = day === 0 ? 1 : 1 - day;
  
  const monday = new Date(dateObj);
  monday.setUTCDate(monday.getUTCDate() + diff);
  
  // Format as local date using local timezone components
  const localMonday = new Date(
    monday.getUTCFullYear(),
    monday.getUTCMonth(),
    monday.getUTCDate()
  );
  return localMonday.toLocaleDateString();
};

export default function TimesheetsReviewPage() {
  const [timesheets, setTimesheets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [weekFilter, setWeekFilter] = useState("");
  const [frozenEmployees, setFrozenEmployees] = useState<any[]>([]);
  const [loadingFrozen, setLoadingFrozen] = useState(true);

  const fetchTimesheets = async (weekStart?: string) => {
    setLoading(true);
    try {
      const url = weekStart ? `/manager/timesheets?week_start_date=${weekStart}` : `/manager/timesheets`;
      const response = await apiClient.get(url);
      setTimesheets(response.data);
    } catch (error: any) {
      toast.error("Failed to fetch timesheets");
    } finally {
      setLoading(false);
    }
  };

  const fetchFrozenEmployees = async () => {
    setLoadingFrozen(true);
    try {
      const response = await apiClient.get("/manager/employees/frozen");
      setFrozenEmployees(response.data);
    } catch (error) {
      console.error("Failed to fetch frozen subordinates", error);
    } finally {
      setLoadingFrozen(false);
    }
  };

  useEffect(() => {
    fetchTimesheets();
    fetchFrozenEmployees();
  }, []);

  const handleApprove = async (id: number) => {
    try {
      await apiClient.patch(`/manager/timesheets/${id}/approve`);
      toast.success("Timesheet approved successfully!");
      fetchTimesheets(weekFilter || undefined);
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.message || "Failed to approve timesheet");
      console.error(error);
    }
  };

  const handleRestoreAccess = async (employeeId: number) => {
    try {
      await apiClient.patch(`/manager/employees/${employeeId}/restore-timesheet`);
      toast.success("Subordinate timesheet access restored successfully!");
      fetchFrozenEmployees();
    } catch (error: any) {
      toast.error(error.response?.data?.message || error.message || "Failed to restore access");
      console.error(error);
    }
  };

  const frozenColumns: ColumnDef<any>[] = [
    {
      id: "sno",
      header: "S.No.",
      cell: ({ row }) => <span className="text-muted-foreground">{row.index + 1}</span>,
    },
    {
      accessorKey: "full_name",
      header: "Employee",
      cell: ({ row }) => (
        <div>
          <div className="font-medium">{row.original.full_name}</div>
          <div className="text-xs text-muted-foreground">{row.original.email}</div>
        </div>
      )
    },
    {
      accessorKey: "employee_code",
      header: "Emp Code",
      cell: ({ row }) => <span className="font-mono text-xs">{row.original.employee_code}</span>,
    },
    {
      accessorKey: "designation",
      header: "Designation",
    },
    {
      accessorKey: "department",
      header: "Department",
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleRestoreAccess(row.original.id)}
          className="h-8 border-emerald-500/30 text-emerald-500 hover:bg-emerald-500/10 hover:text-emerald-600"
        >
          <Unlock className="h-4 w-4 mr-1" /> Restore Access
        </Button>
      ),
    },
  ];

  const columns: ColumnDef<any>[] = [
    {
      id: "sno",
      header: "S.No.",
      cell: ({ row }) => <span className="text-muted-foreground">{row.index + 1}</span>,
    },
    {
      accessorKey: "employee.full_name",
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
    },
    {
      accessorKey: "week_start_date",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="-ml-4 hover:bg-transparent"
        >
          Week Start
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => (
        <span className="flex items-center text-muted-foreground">
          <Calendar className="h-4 w-4 mr-1.5" />
          {formatWeekStartDate(row.original.week_start_date)}
        </span>
      ),
    },
    {
      id: "total_hours",
      header: "Total Hours",
      cell: ({ row }) => {
        const total = row.original.entries?.reduce((acc: number, cur: any) => acc + Number(cur.hours_worked), 0) || 0;
        return (
          <div className="flex items-center">
            <Clock className="h-4 w-4 mr-1.5 text-muted-foreground" />
            <span className="font-mono">{total}h</span>
          </div>
        );
      },
    },
    {
      accessorKey: "status",
      header: ({ column }) => (
        <Button
          variant="ghost"
          onClick={() => column.toggleSorting(column.getIsSorted() === "asc")}
          className="-ml-4 hover:bg-transparent"
        >
          Status
          <ArrowUpDown className="ml-2 h-4 w-4" />
        </Button>
      ),
      cell: ({ row }) => {
        const status = String(row.original.status);
        return (
          <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${
            status === 'APPROVED' ? 'bg-green-500/10 text-green-500 ring-green-500/20' : 'bg-slate-500/10 text-slate-500 ring-slate-500/20'
          }`}>
            {status}
          </span>
        );
      },
    },
    {
      id: "actions",
      header: "Actions",
      cell: ({ row }) => {
        const ts = row.original;
        if (ts.status === 'SUBMITTED') {
          return (
            <Button variant="outline" size="sm" onClick={() => handleApprove(ts.id)} className="h-8">
              <CheckCircle2 className="h-4 w-4 mr-1 text-green-500" /> Approve
            </Button>
          );
        }
        return <span className="text-muted-foreground text-xs italic">Approved</span>;
      },
    },
  ];

  const handleFilter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!weekFilter) {
      fetchTimesheets();
      return;
    }
    
    // Parse the date components directly to avoid timezone shift
    const [y, m, d] = weekFilter.split('-');
    const dateObj = new Date(Number(y), Number(m) - 1, Number(d));
    
    // Find the Monday of that week
    const day = dateObj.getDay();
    const diff = dateObj.getDate() - day + (day === 0 ? -6 : 1);
    const monday = new Date(dateObj);
    monday.setDate(diff);
    
    // Format back to yyyy-mm-dd
    const yStr = monday.getFullYear();
    const mStr = String(monday.getMonth() + 1).padStart(2, '0');
    const dStr = String(monday.getDate()).padStart(2, '0');
    const formattedDate = `${yStr}-${mStr}-${dStr}`;
    
    setWeekFilter(formattedDate);
    fetchTimesheets(formattedDate);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-heading font-bold tracking-tight">Timesheet Approvals</h2>
          <p className="text-muted-foreground">Monitor and audit weekly hours logged by deployed employees.</p>
        </div>
        
        <div className="flex flex-col items-end gap-1">
          <form onSubmit={handleFilter} className="flex items-center space-x-2 bg-background p-1 border rounded-md shadow-sm">
            <Input 
              type="date" 
              value={weekFilter} 
              onChange={(e) => setWeekFilter(e.target.value)} 
              className="border-0 focus-visible:ring-0 shadow-none text-foreground bg-transparent color-scheme-dark"
              style={{ colorScheme: 'dark' }}
            />
            <Button type="submit" variant="secondary" size="sm">
              <Filter className="h-4 w-4 mr-2" /> Filter Week
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => { setWeekFilter(""); fetchTimesheets(); }}>
              Clear
            </Button>
          </form>
          <p className="text-[11px] text-muted-foreground mr-2">Filters timesheets by week (automatically snaps to Monday)</p>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle>Submitted Timesheets</CardTitle>
          <CardDescription>All logs submitted across active projects</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-6">
              {timesheets.length === 0 ? (
                <div className="py-12 text-center border rounded-lg border-dashed bg-muted/10">
                  <FileText className="mx-auto h-8 w-8 text-muted-foreground/50 mb-2" />
                  <p className="text-sm text-muted-foreground">No timesheets found for the selected period.</p>
                </div>
              ) : (
                <DataTable columns={columns} data={timesheets} />
              )}
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center space-x-2">
            <Lock className="h-5 w-5 text-destructive" />
            <div>
              <CardTitle>Frozen Timesheet Roster</CardTitle>
              <CardDescription>Subordinates whose timesheet access has been suspended due to unsubmitted logs.</CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {loadingFrozen ? (
            <div className="flex justify-center py-12">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : (
            <div className="space-y-6">
              {frozenEmployees.length === 0 ? (
                <div className="py-12 text-center border rounded-lg border-dashed bg-muted/10">
                  <Unlock className="mx-auto h-8 w-8 text-muted-foreground/50 mb-2" />
                  <p className="text-sm text-muted-foreground">All subordinates have active timesheet access. No frozen accounts found.</p>
                </div>
              ) : (
                <DataTable columns={frozenColumns} data={frozenEmployees} />
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
