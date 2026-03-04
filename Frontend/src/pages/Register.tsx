import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { authApi } from "@/services/api";
import { toast } from "sonner";
import { InputOTP, InputOTPGroup, InputOTPSlot } from "@/components/ui/input-otp";
import { useTranslation } from "react-i18next";
import { GoogleLogin } from "@react-oauth/google";

type Step = "form" | "otp";

const Register = () => {
  const [step, setStep] = useState<Step>("form");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const { verifyOtp, googleLogin } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await authApi.register(name, email, password);
      toast.success("OTP sent! Check your email.");
      setStep("otp");
    } catch (err: any) {
      toast.error(err.message || "Registration failed");
    }
    setLoading(false);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (otp.length !== 6) {
      toast.error("Please enter the full 6-digit OTP");
      return;
    }
    setLoading(true);
    try {
      await verifyOtp(email, otp);
      toast.success("Email verified! Welcome to Ayurvedha 🌿");
      navigate("/");
    } catch (err: any) {
      toast.error(err.message || "Invalid or expired OTP");
    }
    setLoading(false);
  };

  const handleResendOtp = async () => {
    setResending(true);
    try {
      await authApi.resendOtp(email, "registration");
      toast.success("A new OTP has been sent to your email");
    } catch {
      toast.error("Could not resend OTP. Please try again.");
    }
    setResending(false);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="w-full max-w-sm">

        {/* Step 1: Registration form */}
        {step === "form" && (
          <>
            <div className="text-center mb-8">
              <h1 className="font-serif text-3xl font-bold">{t("createAccount")}</h1>
              <p className="text-muted-foreground mt-2 text-sm">{t("joinCommunity")}</p>
            </div>
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label className="text-sm font-medium mb-1.5 block">{t("fullName")}</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-border rounded-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                  placeholder="John Doe"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">{t("email")}</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-border rounded-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                  placeholder="you@example.com"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">{t("password")}</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2.5 text-sm border border-border rounded-sm bg-background focus:outline-none focus:ring-1 focus:ring-ring"
                  placeholder="••••••••"
                />
              </div>
              <button
                type="submit"
                disabled={loading}
                className="w-full bg-foreground text-background py-3 rounded-sm text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {loading ? t("sendingOtp") : t("createAccount")}
              </button>
            </form>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-background px-2 text-muted-foreground">{t("orContinueWith")}</span>
              </div>
            </div>

            <div className="flex justify-center w-full">
              <GoogleLogin
                onSuccess={async (credentialResponse) => {
                  if (!credentialResponse.credential) return;
                  try {
                    await googleLogin(credentialResponse.credential);
                    toast.success("Welcome to Ayurvedha 🌿");
                    navigate("/");
                  } catch (err: any) {
                    toast.error(err?.message || "Google registration failed.");
                  }
                }}
                onError={() => {
                  toast.error("Google registration failed.");
                }}
                size="large"
                theme="filled_black"
                width="100%"
                text="continue_with"
                shape="rectangular"
              />
            </div>

            <p className="text-center text-sm text-muted-foreground mt-6">
              {t("alreadyHaveAccount")}{" "}
              <Link to="/login" className="text-foreground font-medium hover:underline">{t("signIn")}</Link>
            </p>
          </>
        )}

        {/* Step 2: OTP Verification */}
        {step === "otp" && (
          <>
            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-primary/10 mb-4">
                <svg className="w-7 h-7 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25H4.5a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75" />
                </svg>
              </div>
              <h1 className="font-serif text-3xl font-bold">{t("verifyEmail")}</h1>
              <p className="text-muted-foreground mt-2 text-sm">
                {t("codeSentTo")}{" "}
                <span className="font-medium text-foreground">{email}</span>
              </p>
            </div>

            <form onSubmit={handleVerifyOtp} className="space-y-6">
              <div className="flex justify-center">
                <InputOTP maxLength={6} value={otp} onChange={setOtp}>
                  <InputOTPGroup>
                    <InputOTPSlot index={0} />
                    <InputOTPSlot index={1} />
                    <InputOTPSlot index={2} />
                    <InputOTPSlot index={3} />
                    <InputOTPSlot index={4} />
                    <InputOTPSlot index={5} />
                  </InputOTPGroup>
                </InputOTP>
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full bg-foreground text-background py-3 rounded-sm text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {loading ? t("verifying") : t("verifyCreateAccount")}
              </button>
            </form>

            <div className="text-center mt-6 space-y-2">
              <p className="text-sm text-muted-foreground">
                {t("didntReceiveCode")}{" "}
                <button
                  onClick={handleResendOtp}
                  disabled={resending}
                  className="text-foreground font-medium hover:underline disabled:opacity-50"
                >
                  {resending ? t("sending") : t("resendOtp")}
                </button>
              </p>
              <button
                onClick={() => setStep("form")}
                className="text-xs text-muted-foreground hover:underline"
              >
                {t("backToRegistration")}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default Register;
