"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2, Save, Settings2, Cpu, Clock, Briefcase } from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";

const configSchema = z.object({
  llm_provider: z.string().min(1, "LLM provider is required"),
  gemini_api_key: z.string().optional(),
  self_hosted_llm_url: z.string().optional(),
  self_hosted_llm_key: z.string().optional(),
  self_hosted_llm_model: z.string().optional(),
  self_hosted_llm_header: z.string().optional(),
  scheduler_interval: z.string().min(1, "Cron expression is required"),
  max_weekly_hours: z.number().min(1).max(168),
});

type ConfigValues = z.infer<typeof configSchema>;

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<ConfigValues>({
    resolver: zodResolver(configSchema),
    defaultValues: {
      llm_provider: "gemini",
      gemini_api_key: "",
      self_hosted_llm_url: "",
      self_hosted_llm_key: "",
      self_hosted_llm_model: "gemma3:12b-it-q8_0",
      self_hosted_llm_header: "apikey",
      scheduler_interval: "0 0 * * *",
      max_weekly_hours: 40,
    },
  });

  const llmProvider = watch("llm_provider");

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    try {
      const response = await apiClient.get("/config");
      reset({
        llm_provider: response.data.llm_provider || "gemini",
        gemini_api_key: response.data.gemini_api_key || "",
        self_hosted_llm_url: response.data.self_hosted_llm_url || "",
        self_hosted_llm_key: response.data.self_hosted_llm_key || "",
        self_hosted_llm_model: response.data.self_hosted_llm_model || "gemma3:12b-it-q8_0",
        self_hosted_llm_header: response.data.self_hosted_llm_header || "apikey",
        scheduler_interval: response.data.scheduler_interval || "0 0 * * *",
        max_weekly_hours: response.data.max_weekly_hours || 40,
      });
    } catch (error) {
      toast.error("Failed to load system configurations");
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (values: ConfigValues) => {
    setSaving(true);
    try {
      await apiClient.put("/config", values);
      toast.success("System configurations updated securely");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to update configurations");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="h-[60vh] flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-heading font-bold tracking-tight">System Configuration</h2>
          <p className="text-muted-foreground">Manage global parameters and external API integrations.</p>
        </div>
      </div>

      <div className="w-full">
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-6 md:grid-cols-2 items-start">
          <Card className="flex flex-col h-full">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Cpu className="h-5 w-5 text-primary" />
                <span>AI Infrastructure</span>
              </CardTitle>
              <CardDescription>
                Configure the LLM engine powering the resource allocation matcher.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>LLM Provider Engine</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                  {...register("llm_provider")}
                >
                  <option value="gemini" className="bg-background text-foreground">Google Gemini 2.0</option>
                  <option value="self_hosted" className="bg-background text-foreground">Self-hosted LLM (Gemma/Ollama)</option>
                  <option value="openai" className="bg-background text-foreground">OpenAI GPT-4o (Coming Soon)</option>
                </select>
                {errors.llm_provider && <p className="text-sm text-destructive">{errors.llm_provider.message}</p>}
              </div>

              {llmProvider === "gemini" && (
                <div className="space-y-2">
                  <Label>Gemini API Key</Label>
                  <Input 
                    type="password" 
                    placeholder="AIzaSy..." 
                    {...register("gemini_api_key")} 
                    className="font-mono text-sm"
                  />
                  <p className="text-xs text-muted-foreground">This key is securely encrypted at rest.</p>
                  {errors.gemini_api_key && <p className="text-sm text-destructive">{errors.gemini_api_key.message}</p>}
                </div>
              )}

              {llmProvider === "self_hosted" && (
                <>
                  <div className="space-y-2">
                    <Label>Self-hosted LLM Endpoint URL</Label>
                    <Input 
                      type="text" 
                      placeholder="http://localhost:11434/api/generate" 
                      {...register("self_hosted_llm_url")} 
                      className="font-mono text-sm"
                    />
                    <p className="text-xs text-muted-foreground">Full endpoint URL where requests will be routed.</p>
                    {errors.self_hosted_llm_url && <p className="text-sm text-destructive">{errors.self_hosted_llm_url.message}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label>Self-hosted API Key (Optional)</Label>
                    <Input 
                      type="password" 
                      placeholder="Optional API Key" 
                      {...register("self_hosted_llm_key")} 
                      className="font-mono text-sm"
                    />
                    <p className="text-xs text-muted-foreground">Optional API Key for authentication headers.</p>
                    {errors.self_hosted_llm_key && <p className="text-sm text-destructive">{errors.self_hosted_llm_key.message}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label>Model Identifier</Label>
                    <Input 
                      type="text" 
                      placeholder="gemma3:12b-it-q8_0" 
                      {...register("self_hosted_llm_model")} 
                      className="font-mono text-sm"
                    />
                    <p className="text-xs text-muted-foreground">Model parameter sent in the payload body.</p>
                    {errors.self_hosted_llm_model && <p className="text-sm text-destructive">{errors.self_hosted_llm_model.message}</p>}
                  </div>

                  <div className="space-y-2">
                    <Label>API Key Header Name</Label>
                    <Input 
                      type="text" 
                      placeholder="apikey" 
                      {...register("self_hosted_llm_header")} 
                      className="font-mono text-sm"
                    />
                    <p className="text-xs text-muted-foreground">The HTTP header name used to send the API Key (e.g. apikey, x-api-key, Authorization).</p>
                    {errors.self_hosted_llm_header && <p className="text-sm text-destructive">{errors.self_hosted_llm_header.message}</p>}
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card className="flex flex-col h-full">
            <CardHeader>
              <CardTitle className="flex items-center space-x-2">
                <Settings2 className="h-5 w-5 text-primary" />
                <span>Operational Parameters</span>
              </CardTitle>
              <CardDescription>
                Global thresholds and automated schedule configurations.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label className="flex items-center space-x-2">
                  <Clock className="h-4 w-4 text-muted-foreground" />
                  <span>System Scheduler Interval (Cron)</span>
                </Label>
                <Input placeholder="0 0 * * *" {...register("scheduler_interval")} className="font-mono" />
                <p className="text-xs text-muted-foreground">Standard 5-part cron expression. Defaults to midnight daily.</p>
                {errors.scheduler_interval && <p className="text-sm text-destructive">{errors.scheduler_interval.message}</p>}
              </div>

              <div className="space-y-2">
                <Label className="flex items-center space-x-2">
                  <Briefcase className="h-4 w-4 text-muted-foreground" />
                  <span>Maximum Weekly Hours</span>
                </Label>
                <Input type="number" {...register("max_weekly_hours", { valueAsNumber: true })} />
                <p className="text-xs text-muted-foreground">Hard cap on timesheet hours loggable per week per employee.</p>
                {errors.max_weekly_hours && <p className="text-sm text-destructive">{errors.max_weekly_hours.message}</p>}
              </div>
            </CardContent>
          </Card>
        </form>

        <div className="mt-6 flex justify-end">
          <Button 
            onClick={handleSubmit(onSubmit)} 
            disabled={saving} 
            className="w-full md:w-auto"
          >
            {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            <Save className="mr-2 h-4 w-4" />
            Save System Configurations
          </Button>
        </div>
      </div>
    </div>
  );
}
