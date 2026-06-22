"use client";

import { useState, useEffect } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2, Calendar, Send, Plus, Trash2, ShieldAlert } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { apiClient } from "@/lib/api-client";
import { useAuth } from "@/context/auth-context";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";

// Helpers
const getUTCMonday = (d: Date) => {
  const date = new Date(d);
  const day = date.getUTCDay();
  const diff = date.getUTCDate() - day + (day === 0 ? -6 : 1);
  date.setUTCDate(diff);
  date.setUTCHours(0, 0, 0, 0);
  return date;
};

const formatDateForInput = (d: Date) => {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
};

const timesheetSchema = z.object({
  week_start_date: z.string().min(1, "Week start date is required"),
  entries: z.array(
    z.object({
      project_id: z.coerce.number().min(1, "Project is required"),
      hours_worked: z.coerce.number().min(0.5, "Must log at least 0.5 hours"),
      activity_tags: z.string().optional(),
    })
  ).min(1, "You must add at least one entry"),
});

type TimesheetValues = z.infer<typeof timesheetSchema>;

export default function NewTimesheetPage() {
  const router = useRouter();
  const { user } = useAuth();
  const [allocations, setAllocations] = useState<any[]>([]);
  const [loadingAllocs, setLoadingAllocs] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isFrozen, setIsFrozen] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);
  
  // Default to this week's Monday
  const currentMonday = getUTCMonday(new Date());

  const {
    register,
    control,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = useForm<TimesheetValues>({
    resolver: zodResolver(timesheetSchema) as any,
    defaultValues: {
      week_start_date: formatDateForInput(currentMonday),
      entries: [{ project_id: 0, hours_worked: 0, activity_tags: "" }],
    },
  });

  useEffect(() => {
    const checkFrozenStatus = async () => {
      if (!user?.id) return;
      try {
        const response = await apiClient.get(`/employees/${user.id}`);
        setIsFrozen(response.data.timesheet_frozen === true);
      } catch (error) {
        console.error("Failed to check frozen status", error);
      } finally {
        setLoadingProfile(false);
      }
    };
    checkFrozenStatus();
  }, [user]);

  const { fields, append, remove } = useFieldArray({
    control,
    name: "entries",
  });

  const selectedWeek = watch("week_start_date");

  useEffect(() => {
    const fetchAllocations = async () => {
      if (!selectedWeek) return;
      
      const d = new Date(selectedWeek);
      if (d.getUTCDay() !== 1) {
        toast.error("Please select a Monday.");
        return;
      }

      setLoadingAllocs(true);
      try {
        const response = await apiClient.get(`/timesheets/my-allocations?week_start_date=${d.toISOString()}`);
        setAllocations(response.data);
      } catch (error: any) {
        toast.error("Failed to fetch active allocations for this week.");
        setAllocations([]);
      } finally {
        setLoadingAllocs(false);
      }
    };

    fetchAllocations();
  }, [selectedWeek]);

  const onSubmit = async (values: TimesheetValues) => {
    setSubmitting(true);
    try {
      // Transform tags from comma-separated string to array
      const payload = {
        week_start_date: new Date(values.week_start_date).toISOString(),
        entries: values.entries.map((entry) => ({
          project_id: entry.project_id,
          hours_worked: entry.hours_worked,
          activity_tags: entry.activity_tags 
            ? entry.activity_tags.split(",").map(t => t.trim()).filter(t => t.length > 0) 
            : [],
        })),
      };

      await apiClient.post("/timesheets", payload);
      toast.success("Timesheet successfully submitted!");
      router.push("/employee/timesheets");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to submit timesheet");
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingProfile) {
    return (
      <div className="h-[40vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h2 className="text-2xl font-heading font-bold tracking-tight">Log Weekly Hours</h2>
        <p className="text-muted-foreground">Submit your timesheet against your active project allocations.</p>
      </div>

      {isFrozen && (
        <div className="p-5 border rounded-lg bg-destructive/10 text-destructive text-sm flex flex-col space-y-2 border-destructive/20">
          <div className="flex items-center font-semibold text-base">
            <ShieldAlert className="h-5 w-5 mr-2" />
            Timesheet Access Frozen
          </div>
          <p className="text-muted-foreground text-sm">
            Your timesheet submission access has been suspended due to unsubmitted logs. You can still view historical entries, but you cannot create or edit logs. Please contact your direct reporting manager to restore your access.
          </p>
        </div>
      )}

      <Card>
        <form onSubmit={handleSubmit(onSubmit)}>
          <CardHeader>
            <CardTitle>Timesheet Entry</CardTitle>
            <CardDescription>
              Select the Monday of the week you are logging hours for.
            </CardDescription>
          </CardHeader>
          <fieldset disabled={isFrozen} className="w-full">
            <CardContent className="space-y-6">
              
              {/* Week Selection */}
              <div className="space-y-2 max-w-sm">
                <Label>Week Start Date (Monday)</Label>
                <Input 
                  type="date" 
                  {...register("week_start_date")} 
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val) {
                      const d = new Date(val);
                      if (d.getUTCDay() !== 1) {
                        toast.warning("Date must be a Monday. Auto-correcting.");
                        setValue("week_start_date", formatDateForInput(getUTCMonday(d)));
                      } else {
                        setValue("week_start_date", val);
                      }
                    }
                  }}
                />
                {errors.week_start_date && (
                  <p className="text-sm text-destructive">{errors.week_start_date.message}</p>
                )}
              </div>

              {loadingAllocs && (
                <div className="flex items-center text-sm text-muted-foreground animate-pulse">
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Fetching your active allocations...
                </div>
              )}

              {!loadingAllocs && allocations.length === 0 && !isFrozen && (
                <div className="p-4 border rounded-md bg-destructive/10 text-destructive text-sm flex items-center">
                  <ShieldAlert className="h-5 w-5 mr-2" />
                  You do not have any active project allocations for this week.
                </div>
              )}

              {!loadingAllocs && allocations.length > 0 && (
                <div className="space-y-4 pt-4 border-t">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-semibold">Hours Log</h3>
                    <Button type="button" variant="outline" size="sm" onClick={() => append({ project_id: 0, hours_worked: 0, activity_tags: "" })} disabled={isFrozen}>
                      <Plus className="mr-2 h-4 w-4" /> Add Row
                    </Button>
                  </div>

                  {fields.map((field, index) => (
                    <div key={field.id} className="grid grid-cols-12 gap-4 items-start p-4 border rounded-md bg-muted/20 relative">
                      <div className="col-span-12 sm:col-span-4 space-y-2">
                        <Label>Project</Label>
                        <select
                          className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                          {...register(`entries.${index}.project_id`)}
                        >
                          <option value="0" disabled className="bg-background text-foreground">Select Project...</option>
                          {allocations.map((a) => (
                            <option key={a.allocation_id} value={a.project_id} className="bg-background text-foreground">
                              {a.project_name} (Max: {a.max_hours_allowed}h)
                            </option>
                          ))}
                        </select>
                        {errors.entries?.[index]?.project_id && (
                          <p className="text-xs text-destructive">{errors.entries[index]?.project_id?.message}</p>
                        )}
                      </div>
                      
                      <div className="col-span-12 sm:col-span-2 space-y-2">
                        <Label>Hours</Label>
                        <Input type="number" step="0.5" {...register(`entries.${index}.hours_worked`)} />
                        {errors.entries?.[index]?.hours_worked && (
                          <p className="text-xs text-destructive">{errors.entries[index]?.hours_worked?.message}</p>
                        )}
                      </div>
                      
                      <div className="col-span-12 sm:col-span-5 space-y-2">
                        <Label>Activity Tags (comma-separated)</Label>
                        <Input placeholder="e.g. Frontend, API, Debugging" {...register(`entries.${index}.activity_tags`)} />
                      </div>

                      <div className="col-span-12 sm:col-span-1 flex justify-end pt-8">
                        {fields.length > 1 && (
                          <Button type="button" variant="ghost" size="icon" onClick={() => remove(index)} className="text-destructive hover:text-destructive/80 hover:bg-destructive/10" disabled={isFrozen}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              {errors.entries && typeof errors.entries.message === 'string' && (
                <p className="text-sm text-destructive font-medium">{errors.entries.message}</p>
              )}

            </CardContent>
            <CardFooter className="bg-muted/30 pt-6">
              <Button type="submit" className="w-full" disabled={submitting || allocations.length === 0 || isFrozen}>
                {submitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                {submitting ? "Submitting Timesheet..." : "Submit Timesheet"}
              </Button>
            </CardFooter>
          </fieldset>
        </form>
      </Card>
    </div>
  );
}
