"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2, KeyRound, Eye, EyeOff, MailOpen } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { apiClient } from "@/lib/api-client";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";

const requestOtpSchema = z.object({
  username: z.string().min(1, "Username is required"),
});

const resetPasswordSchema = z.object({
  otp: z.string().min(6, "OTP is required"),
  new_password: z.string().min(8, "Password must be at least 8 characters"),
  confirm_password: z.string().min(8, "Confirm password must be at least 8 characters"),
}).refine((data) => data.new_password === data.confirm_password, {
  message: "Passwords do not match",
  path: ["confirm_password"],
});

type RequestOtpValues = z.infer<typeof requestOtpSchema>;
type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [username, setUsername] = useState("");
  
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const otpForm = useForm<RequestOtpValues>({
    resolver: zodResolver(requestOtpSchema),
    defaultValues: {
      username: "",
    },
  });

  const resetForm = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      otp: "",
      new_password: "",
      confirm_password: "",
    },
  });

  const onRequestOtp = async (values: RequestOtpValues) => {
    setLoading(true);
    try {
      await apiClient.post("/auth/request-otp", { username: values.username });
      toast.success("OTP sent to your registered email address.");
      setUsername(values.username);
      setStep(2);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to request OTP.");
    } finally {
      setLoading(false);
    }
  };

  const onResetPassword = async (values: ResetPasswordValues) => {
    setLoading(true);
    try {
      await apiClient.post("/auth/forgot-password", {
        username,
        otp: values.otp,
        newPassword: values.new_password,
        confirmPassword: values.confirm_password,
      });
      
      toast.success("Password reset successfully! You can now login.");
      router.push("/login");
    } catch (error: any) {
      const msg = error.response?.data?.message || "Failed to reset password.";
      toast.error(msg);
      if (msg.toLowerCase().includes("otp")) {
        setStep(2);
      }
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden transition-colors duration-300">
      <div className="absolute top-4 right-4 z-50">
        <ThemeToggle />
      </div>

      <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[100px]" />
      
      <Card className="w-full max-w-md bg-card/80 backdrop-blur-xl border-border shadow-2xl z-10 transition-colors duration-300">
        <CardHeader className="space-y-3 text-center pb-8 pt-10">
          <div className="mx-auto bg-primary/10 w-16 h-16 flex items-center justify-center rounded-2xl mb-2 ring-1 ring-primary/20 shadow-inner">
            {step === 1 ? <MailOpen className="h-8 w-8 text-primary" /> : <KeyRound className="h-8 w-8 text-primary" />}
          </div>
          <CardTitle className="text-3xl font-heading font-bold tracking-tight text-foreground">
            {step === 1 ? "Forgot Password" : step === 2 ? "Verify OTP" : "Reset Password"}
          </CardTitle>
          <CardDescription className="text-base text-muted-foreground">
            {step === 1 
              ? "Enter your username to receive an OTP via email." 
              : step === 2 
              ? "We've sent a 6-digit code to your email. Enter it below."
              : "Enter your new password."}
          </CardDescription>
        </CardHeader>
        <CardContent className="pb-10">
          {step === 1 && (
            <form onSubmit={otpForm.handleSubmit(onRequestOtp)} className="space-y-6">
              <div className="space-y-2">
                <Label className="text-foreground">Username</Label>
                <Input
                  placeholder="Enter your username"
                  className="h-12 bg-background border-input focus-visible:ring-primary"
                  {...otpForm.register("username")}
                />
                {otpForm.formState.errors.username && (
                  <p className="text-sm font-medium text-destructive mt-1">
                    {otpForm.formState.errors.username.message}
                  </p>
                )}
              </div>
              
              <Button type="submit" className="w-full h-12 text-base font-semibold mt-4" disabled={loading}>
                {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : null}
                {loading ? "Requesting OTP..." : "Request OTP"}
              </Button>
              
              <div className="text-center mt-4">
                <Link href="/login" className="text-sm text-muted-foreground hover:text-primary transition-colors">
                  Back to Login
                </Link>
              </div>
            </form>
          )}

          {(step === 2 || step === 3) && (
            <form onSubmit={resetForm.handleSubmit(onResetPassword)} className="space-y-6">
              {step === 2 && (
                <div className="flex flex-col items-center space-y-6 py-4 animate-in fade-in zoom-in-95">
                  <Controller
                    control={resetForm.control}
                    name="otp"
                    render={({ field }) => (
                      <InputOTP maxLength={6} {...field}>
                        <InputOTPGroup>
                          <InputOTPSlot index={0} className="w-12 h-12 text-lg bg-background dark:bg-zinc-900 dark:border-zinc-700" />
                          <InputOTPSlot index={1} className="w-12 h-12 text-lg bg-background dark:bg-zinc-900 dark:border-zinc-700" />
                          <InputOTPSlot index={2} className="w-12 h-12 text-lg bg-background dark:bg-zinc-900 dark:border-zinc-700" />
                          <InputOTPSlot index={3} className="w-12 h-12 text-lg bg-background dark:bg-zinc-900 dark:border-zinc-700" />
                          <InputOTPSlot index={4} className="w-12 h-12 text-lg bg-background dark:bg-zinc-900 dark:border-zinc-700" />
                          <InputOTPSlot index={5} className="w-12 h-12 text-lg bg-background dark:bg-zinc-900 dark:border-zinc-700" />
                        </InputOTPGroup>
                      </InputOTP>
                    )}
                  />
                  {resetForm.formState.errors.otp && (
                    <p className="text-sm font-medium text-destructive mt-1">
                      {resetForm.formState.errors.otp.message}
                    </p>
                  )}
                  
                  <Button 
                    type="button" 
                    className="w-full h-12 text-base font-semibold"
                    onClick={() => {
                      if (resetForm.watch("otp")?.length === 6) setStep(3);
                      else toast.error("Please enter a valid 6-digit OTP");
                    }}
                  >
                    Verify & Continue
                  </Button>
                  
                  <div className="flex justify-between w-full mt-2">
                    <button 
                      type="button" 
                      onClick={() => setStep(1)} 
                      className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                    >
                      Change Username
                    </button>
                    <button 
                      type="button" 
                      onClick={resetForm.handleSubmit(() => onRequestOtp({ username }))} 
                      disabled={loading}
                      className="text-xs text-primary hover:underline transition-colors"
                    >
                      Resend OTP
                    </button>
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-6 animate-in slide-in-from-right-4">
                  <div className="space-y-2">
                    <Label className="text-foreground">New Password</Label>
                    <div className="relative">
                      <Input
                        type={showNewPassword ? "text" : "password"}
                        placeholder="Enter new password"
                        className="h-12 bg-background border-input pr-10 focus-visible:ring-primary"
                        {...resetForm.register("new_password")}
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors focus:outline-none"
                        tabIndex={-1}
                      >
                        {showNewPassword ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
                      </button>
                    </div>
                    {resetForm.formState.errors.new_password && (
                      <p className="text-sm font-medium text-destructive mt-1">
                        {resetForm.formState.errors.new_password.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <Label className="text-foreground">Confirm Password</Label>
                    <div className="relative">
                      <Input
                        type={showConfirmPassword ? "text" : "password"}
                        placeholder="Confirm new password"
                        className="h-12 bg-background border-input pr-10 focus-visible:ring-primary"
                        {...resetForm.register("confirm_password")}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors focus:outline-none"
                        tabIndex={-1}
                      >
                        {showConfirmPassword ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}
                      </button>
                    </div>
                    {resetForm.formState.errors.confirm_password && (
                      <p className="text-sm font-medium text-destructive mt-1">
                        {resetForm.formState.errors.confirm_password.message}
                      </p>
                    )}
                  </div>
                  
                  <div className="flex gap-3 mt-4">
                    <Button 
                      type="button" 
                      variant="outline" 
                      className="w-1/3 h-12"
                      onClick={() => setStep(2)}
                    >
                      Back
                    </Button>
                    <Button type="submit" className="w-2/3 h-12 text-base font-semibold" disabled={loading}>
                      {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : null}
                      {loading ? "Resetting..." : "Reset Password"}
                    </Button>
                  </div>
                </div>
              )}
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
