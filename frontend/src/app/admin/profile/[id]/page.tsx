"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { apiClient } from "@/lib/api-client";
import { Loader2, ArrowLeft, Trash2, Plus, Star, Briefcase, Mail, CheckCircle2, Pencil } from "lucide-react";
import { toast } from "sonner";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

const skillSchema = z.object({
  skill_name: z.string().min(1, "Skill name is required"),
  category: z.enum(["Backend", "Frontend", "DevOps", "QA", "Other"], {
    message: "Category is required",
  }),
  proficiency_level: z.enum(["Beginner", "Intermediate", "Advanced"], {
    message: "Proficiency level is required",
  }),
});

type SkillValues = z.infer<typeof skillSchema>;

const profileSchema = z.object({
  full_name: z.string().min(2, "Name must be at least 2 characters"),
  email: z.string().email("Invalid email address"),
  department: z.string().min(2, "Department is required"),
  designation: z.string().min(2, "Designation is required"),
});

type ProfileValues = z.infer<typeof profileSchema>;

export default function EmployeeProfilePage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;

  const [employee, setEmployee] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isSkillDialogOpen, setIsSkillDialogOpen] = useState(false);
  const [savingSkill, setSavingSkill] = useState(false);

  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SkillValues>({
    resolver: zodResolver(skillSchema),
    defaultValues: {
      skill_name: "",
      category: "Backend",
      proficiency_level: "Intermediate",
    },
  });

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    reset: resetProfile,
    formState: { errors: profileErrors },
  } = useForm<ProfileValues>({
    resolver: zodResolver(profileSchema),
  });

  const fetchEmployee = async () => {
    setLoading(true);
    try {
      const response = await apiClient.get(`/employees/${id}`);
      setEmployee(response.data);
      resetProfile({
        full_name: response.data.full_name,
        email: response.data.email,
        department: response.data.department,
        designation: response.data.designation,
      });
    } catch (error: any) {
      toast.error("Failed to load profile");
      router.push("/admin/users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployee();
  }, [id]);

  const onAddSkill = async (values: SkillValues) => {
    setSavingSkill(true);
    try {
      await apiClient.post(`/employees/${id}/skills`, values);
      toast.success("Skill added to profile");
      setIsSkillDialogOpen(false);
      reset();
      fetchEmployee();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to add skill");
    } finally {
      setSavingSkill(false);
    }
  };

  const onUpdateProfile = async (values: ProfileValues) => {
    setSavingProfile(true);
    try {
      await apiClient.put(`/employees/${id}`, values);
      toast.success("Profile updated successfully");
      setIsEditDialogOpen(false);
      fetchEmployee();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to update profile");
    } finally {
      setSavingProfile(false);
    }
  };

  const removeSkill = async (skillId: number) => {
    try {
      await apiClient.delete(`/employees/${id}/skills/${skillId}`);
      toast.success("Skill removed");
      fetchEmployee();
    } catch (error) {
      toast.error("Failed to remove skill");
    }
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!employee) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center space-x-4">
        <Link href="/admin/users">
          <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full bg-muted">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h2 className="text-2xl font-heading font-bold tracking-tight">{employee.full_name}</h2>
          <p className="text-muted-foreground">Employee Profile & Capabilities</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Profile Card */}
        <div className="md:col-span-1 space-y-6">
          <Card>
            <CardHeader className="flex flex-row items-start justify-between">
              <div>
                <CardTitle>Profile Details</CardTitle>
                <CardDescription>Organizational identifiers</CardDescription>
              </div>
              <Button variant="ghost" size="icon" onClick={() => setIsEditDialogOpen(true)}>
                <Pencil className="h-4 w-4" />
              </Button>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="flex items-center space-x-3">
                <Briefcase className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium leading-none">Designation</p>
                  <p className="text-sm text-muted-foreground">{employee.designation}</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <CheckCircle2 className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium leading-none">Department</p>
                  <p className="text-sm text-muted-foreground">{employee.department}</p>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <Mail className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-sm font-medium leading-none">Email Address</p>
                  <p className="text-sm text-muted-foreground">{employee.email}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Assigned Projects</CardTitle>
              <CardDescription>Current and past allocations</CardDescription>
            </CardHeader>
            <CardContent>
              {employee.allocations?.length > 0 ? (
                <div className="space-y-4">
                  {employee.allocations.map((alloc: any) => (
                    <div key={alloc.id} className="p-3 border rounded-lg bg-muted/20">
                      <p className="font-semibold text-sm">{alloc.project?.name || "Unknown Project"}</p>
                      <div className="flex justify-between items-center mt-2 text-xs text-muted-foreground">
                        <span>{new Date(alloc.from_date).toLocaleDateString()} - {new Date(alloc.to_date).toLocaleDateString()}</span>
                        <Badge variant="secondary">{alloc.utilisation_percentage}% Time</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-6 text-muted-foreground">
                  <Briefcase className="mx-auto h-6 w-6 opacity-50 mb-2" />
                  <p className="text-sm">No active assignments</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Skills Card */}
        <Card className="md:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <div>
              <CardTitle>Skills Inventory</CardTitle>
              <CardDescription>Assessed technical and professional proficiencies</CardDescription>
            </div>
            <Button size="sm" onClick={() => setIsSkillDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" /> Add Skill
            </Button>
          </CardHeader>
          <CardContent>
            {employee.skills?.length > 0 ? (
              <div className="flex flex-wrap gap-2 mt-4">
                {employee.skills.map((skill: any) => (
                  <Badge key={skill.id} variant="secondary" className="px-3 py-1 text-sm bg-muted flex items-center group">
                    <span className="font-semibold mr-2">{skill.skill_name}</span>
                    <span className="text-xs opacity-70 mr-2 border-l pl-2 border-border">{skill.category}</span>
                    <span className="text-[10px] uppercase tracking-wider text-primary mr-2 bg-primary/10 px-1 rounded">
                      {skill.proficiency_level}
                    </span>
                    <button
                      onClick={() => removeSkill(skill.id)}
                      className="opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:bg-destructive/10 rounded-full p-0.5 ml-1"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            ) : (
              <div className="py-12 text-center border rounded-lg border-dashed mt-4 bg-muted/10">
                <Star className="mx-auto h-8 w-8 text-muted-foreground/50 mb-2" />
                <h3 className="text-sm font-medium">No skills registered</h3>
                <p className="text-sm text-muted-foreground mt-1">Add skills to enable AI resource matching.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Add Skill Dialog */}
      <Dialog open={isSkillDialogOpen} onOpenChange={setIsSkillDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Add Proficiency</DialogTitle>
            <DialogDescription>
              Record a new skill capability for this employee.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit(onAddSkill)} className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Skill Name</Label>
              <Input placeholder="e.g. React, NestJS, AWS" {...register("skill_name")} />
              {errors.skill_name && (
                <p className="text-sm text-destructive">{errors.skill_name.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Category</Label>
              <select
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                {...register("category")}
              >
                <option value="Backend" className="bg-background text-foreground">Backend</option>
                <option value="Frontend" className="bg-background text-foreground">Frontend</option>
                <option value="DevOps" className="bg-background text-foreground">DevOps</option>
                <option value="QA" className="bg-background text-foreground">QA</option>
                <option value="Other" className="bg-background text-foreground">Other</option>
              </select>
              {errors.category && (
                <p className="text-sm text-destructive">{errors.category.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Proficiency Level</Label>
              <select
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                {...register("proficiency_level")}
              >
                <option value="Beginner" className="bg-background text-foreground">Beginner</option>
                <option value="Intermediate" className="bg-background text-foreground">Intermediate</option>
                <option value="Advanced" className="bg-background text-foreground">Advanced</option>
              </select>
              {errors.proficiency_level && (
                <p className="text-sm text-destructive">{errors.proficiency_level.message}</p>
              )}
            </div>

            <div className="pt-4 flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={() => setIsSkillDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingSkill}>
                {savingSkill && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Skill
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Profile Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Edit Employee Profile</DialogTitle>
            <DialogDescription>
              Update the core organizational details for this employee.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleProfileSubmit(onUpdateProfile)} className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input placeholder="John Doe" {...registerProfile("full_name")} />
              {profileErrors.full_name && <p className="text-sm text-destructive">{profileErrors.full_name.message}</p>}
            </div>

            <div className="space-y-2">
              <Label>Email Address</Label>
              <Input placeholder="john.doe@prm.com" {...registerProfile("email")} />
              {profileErrors.email && <p className="text-sm text-destructive">{profileErrors.email.message}</p>}
            </div>

            <div className="space-y-2">
              <Label>Department</Label>
              <Input placeholder="Engineering" {...registerProfile("department")} />
              {profileErrors.department && <p className="text-sm text-destructive">{profileErrors.department.message}</p>}
            </div>

            <div className="space-y-2">
              <Label>Designation</Label>
              <Input placeholder="Software Engineer II" {...registerProfile("designation")} />
              {profileErrors.designation && <p className="text-sm text-destructive">{profileErrors.designation.message}</p>}
            </div>

            <div className="pt-4 flex justify-end space-x-2">
              <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={savingProfile}>
                {savingProfile && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
