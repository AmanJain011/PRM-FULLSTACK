"use client";

import { useState } from "react";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { Loader2, KeyRound, Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { apiClient } from "@/lib/api-client";
import { useAuth } from "@/context/auth-context";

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

const passwordSchema = z.object({
  otp: z.string().min(6, "OTP is required"),
  new_password: z.string().min(8, "Password must be at least 8 characters"),
  confirm_password: z.string().min(8, "Confirm password must be at least 8 characters"),
}).refine((data) => data.new_password === data.confirm_password, {
  message: "Passwords do not match",
  path: ["confirm_password"],
});

type PasswordValues = z.infer<typeof passwordSchema>;

export default function ChangePasswordPage() {
  const router = useRouter();
  const { user, setUser } = useAuth();
  const [loading, setLoading] = useState(false);
  const [requestingOtp, setRequestingOtp] = useState(false);
  const [otpSent, setOtpSent] = useState(false);
  const [step, setStep] = useState<1 | 2>(1);
  
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    watch,
    formState: { errors },
  } = useForm<PasswordValues>({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      otp: "",
      new_password: "",
      confirm_password: "",
    },
  });

  const requestOtp = async () => {
    if (!user?.username) return;
    setRequestingOtp(true);
    try {
      await apiClient.post("/auth/request-otp", { username: user.username });
      toast.success("OTP sent to your registered email address.");
      setOtpSent(true);
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to request OTP.");
    } finally {
      setRequestingOtp(false);
    }
  };

  const onSubmit = async (values: PasswordValues) => {
    setLoading(true);
    try {
      await apiClient.post("/auth/change-password", {
        otp: values.otp,
        newPassword: values.new_password,
        confirmPassword: values.confirm_password,
      });
      
      toast.success("Password changed successfully!");
      
      // Update local user state
      if (user) {
        const updatedUser = { ...user, force_password_change: false };
        setUser(updatedUser);
        localStorage.setItem("prm_user", JSON.stringify(updatedUser));
        
        // Let auth context handle redirect
        router.push("/");
      }
    } catch (error: any) {
      const msg = error.response?.data?.message || "Failed to change password.";
      toast.error(msg);
      if (msg.toLowerCase().includes("otp")) {
        setStep(1);
      }
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4 relative overflow-hidden transition-colors duration-300">
      <div className="absolute top-4 right-4 z-50">
        <ThemeToggle />
      </div>

      {/* Abstract background decorative elements */}
      <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-primary/10 rounded-full blur-[100px]" />
      
      <Card className="w-full max-w-md bg-card/80 backdrop-blur-xl border-border shadow-2xl z-10 transition-colors duration-300">
        <CardHeader className="space-y-3 text-center pb-8 pt-10">
          <div className="mx-auto bg-primary/10 w-16 h-16 flex items-center justify-center rounded-2xl mb-2 ring-1 ring-primary/20 shadow-inner">
            <KeyRound className="h-8 w-8 text-primary" />
          </div>
          <CardTitle className="text-3xl font-heading font-bold tracking-tight text-foreground">Security Required</CardTitle>
          <CardDescription className="text-base text-muted-foreground">
            You must change your default password before continuing.
          </CardDescription>
        </CardHeader>
        <CardContent className="pb-10">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {!otpSent ? (
              <div className="flex flex-col items-center justify-center space-y-4 py-4">
                <p className="text-sm text-center text-muted-foreground">
                  Click the button below to receive a One-Time Password (OTP) at your registered email address.
                </p>
                <Button 
                  type="button" 
                  onClick={requestOtp} 
                  disabled={requestingOtp}
                  className="w-full"
                >
                  {requestingOtp ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  {requestingOtp ? "Sending OTP..." : "Send OTP"}
                </Button>
              </div>
            ) : step === 1 ? (
              <div className="flex flex-col items-center space-y-6 py-4 animate-in fade-in zoom-in-95">
                <p className="text-sm text-center text-muted-foreground">
                  We've sent a 6-digit code to your email. Enter it below to proceed.
                </p>
                
                <Controller
                  control={control}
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
                {errors.otp && (
                  <p className="text-sm font-medium text-destructive mt-1">
                    {errors.otp.message}
                  </p>
                )}
                
                <Button 
                  type="button" 
                  className="w-full h-12 text-base font-semibold"
                  onClick={() => {
                    if (watch("otp")?.length === 6) setStep(2);
                    else toast.error("Please enter a valid 6-digit OTP");
                  }}
                >
                  Verify & Continue
                </Button>
                
                <button 
                  type="button" 
                  onClick={requestOtp} 
                  disabled={requestingOtp}
                  className="text-xs text-primary hover:underline transition-colors mt-2"
                >
                  Didn't receive code? Resend OTP
                </button>
              </div>
            ) : (
              <div className="space-y-6 animate-in slide-in-from-right-4">
                <div className="space-y-2">
                  <Label className="text-foreground">New Password</Label>
                  <div className="relative">
                    <Input
                      type={showNewPassword ? "text" : "password"}
                      placeholder="Enter new password"
                      className="h-12 bg-background border-input pr-10 focus-visible:ring-primary"
                      {...register("new_password")}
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
                  {errors.new_password && (
                    <p className="text-sm font-medium text-destructive mt-1">
                      {errors.new_password.message}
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
                      {...register("confirm_password")}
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
                  {errors.confirm_password && (
                    <p className="text-sm font-medium text-destructive mt-1">
                      {errors.confirm_password.message}
                    </p>
                  )}
                </div>
                
                <div className="flex gap-3 mt-4">
                  <Button 
                    type="button" 
                    variant="outline" 
                    className="w-1/3 h-12"
                    onClick={() => setStep(1)}
                  >
                    Back
                  </Button>
                  <Button type="submit" className="w-2/3 h-12 text-base font-semibold" disabled={loading}>
                    {loading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : null}
                    {loading ? "Updating..." : "Change Password"}
                  </Button>
                </div>
              </div>
            )}
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
