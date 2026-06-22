"use client";

import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api-client";
import { Loader2, Calendar, Clock, FileText } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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

export default function MyTimesheetsPage() {
  const [timesheets, setTimesheets] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTimesheets = async () => {
      try {
        const response = await apiClient.get("/timesheets/my-timesheets");
        setTimesheets(response.data);
      } catch (error: any) {
        toast.error("Failed to fetch timesheet history");
      } finally {
        setLoading(false);
      }
    };

    fetchTimesheets();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-heading font-bold tracking-tight">Timesheet History</h2>
          <p className="text-muted-foreground">View all your previously submitted weekly logs.</p>
        </div>
        <Link href="/employee/timesheets/new">
          <Button>Log New Week</Button>
        </Link>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle>Submission Records</CardTitle>
          <CardDescription>All historical timesheets submitted to the system</CardDescription>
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
                  <p className="text-sm text-muted-foreground">No timesheets submitted yet.</p>
                  <Link href="/employee/timesheets/new" className="mt-4 inline-block">
                    <Button variant="outline" size="sm">Submit Your First Timesheet</Button>
                  </Link>
                </div>
              ) : (
                timesheets.map((ts) => (
                  <Card key={ts.id} className="overflow-hidden shadow-sm ring-1 ring-border border-0">
                    <div className="bg-muted/40 px-4 py-3 flex flex-wrap items-center justify-between border-b">
                      <div className="flex items-center space-x-4">
                        <div className="font-semibold flex items-center">
                          <Calendar className="h-4 w-4 mr-2 text-primary" />
                          Week of {formatWeekStartDate(ts.week_start_date)}
                        </div>
                      </div>
                      <div className="flex items-center">
                        <span className="inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset bg-emerald-500/10 text-emerald-500 ring-emerald-500/20 uppercase tracking-wide">
                          {ts.status}
                        </span>
                      </div>
                    </div>
                    <div className="p-0">
                      <Table>
                        <TableHeader>
                          <TableRow className="bg-transparent hover:bg-transparent">
                            <TableHead className="w-[300px]">Project</TableHead>
                            <TableHead>Hours Logged</TableHead>
                            <TableHead>Activities</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {ts.entries?.map((entry: any) => (
                            <TableRow key={entry.id} className="bg-transparent hover:bg-muted/20">
                              <TableCell className="font-medium">
                                {entry.project?.name}
                              </TableCell>
                              <TableCell>
                                <div className="flex items-center font-mono">
                                  <Clock className="h-4 w-4 mr-1.5 text-muted-foreground" />
                                  {entry.hours_worked}h
                                </div>
                              </TableCell>
                              <TableCell>
                                <div className="flex flex-wrap gap-1">
                                  {entry.activity_tags?.map((tag: any) => (
                                    <span key={tag.id} className="inline-flex items-center rounded-sm bg-primary/10 px-1.5 py-0.5 text-[10px] font-medium text-primary uppercase tracking-wider">
                                      {tag.tag_name}
                                    </span>
                                  ))}
                                  {(!entry.activity_tags || entry.activity_tags.length === 0) && (
                                    <span className="text-muted-foreground text-xs italic">No tags provided</span>
                                  )}
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                    <div className="bg-muted/10 px-4 py-2 flex justify-end items-center border-t border-dashed">
                      <p className="text-sm font-semibold flex items-center text-primary">
                        Total Weekly Hours: <span className="ml-2 bg-primary/20 text-primary px-2 py-0.5 rounded font-mono">
                          {ts.entries?.reduce((acc: number, cur: any) => acc + Number(cur.hours_worked), 0) || 0}h
                        </span>
                      </p>
                    </div>
                  </Card>
                ))
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
