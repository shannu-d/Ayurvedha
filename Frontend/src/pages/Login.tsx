import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";
import { authApi } from "@/services/api";
import { toast } from "sonner";
import { useTranslation } from "react-i18next";
import { GoogleLogin } from "@react-oauth/google";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [needsVerification, setNeedsVerification] = useState(false);
  const { login, googleLogin } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setNeedsVerification(false);
    try {
      await login(email, password);
      toast.success("Welcome back!");
      navigate("/");
    } catch (err: any) {
      if (err?.data?.requiresVerification) {
        setNeedsVerification(true);
        toast.warning("Please verify your email before logging in.");
      } else {
        toast.error(err?.message || "Login failed. Check your credentials.");
      }
    }
    setLoading(false);
  };

  const handleResendVerification = async () => {
    if (!email) { toast.error("Please enter your email first"); return; }
    setResending(true);
    try {
      await authApi.resendOtp(email, "registration");
      toast.success("Verification OTP sent! Check your inbox.");
    } catch {
      toast.error("Could not resend OTP. Please try again.");
    }
    setResending(false);
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <h1 className="font-serif text-3xl font-bold">{t("welcomeBack")}</h1>
          <p className="text-muted-foreground mt-2 text-sm">{t("signInAccount")}</p>
        </div>

        {needsVerification && (
          <div className="mb-4 p-4 bg-amber-50 border border-amber-200 rounded-sm text-sm text-amber-800">
            <p className="font-medium mb-1">{t("emailNotVerified")}</p>
            <p className="text-amber-700 mb-2">{t("emailNotVerifiedDesc")}</p>
            <button
              onClick={handleResendVerification}
              disabled={resending}
              className="text-amber-900 font-semibold underline disabled:opacity-60"
            >
              {resending ? t("sending") : t("resendVerificationOtp")}
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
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
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-medium">{t("password")}</label>
              <Link to="/forgot-password" className="text-xs text-muted-foreground hover:underline">
                {t("forgotPassword")}
              </Link>
            </div>
            <input
              type="password"
              required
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
            {loading ? t("signingIn") : t("signIn")}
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
                toast.success("Welcome back!");
                navigate("/");
              } catch (err: any) {
                toast.error(err?.message || "Google login failed.");
              }
            }}
            onError={() => {
              toast.error("Google login failed.");
            }}
            size="large"
            theme="filled_black"
            width="100%"
            text="continue_with"
            shape="rectangular"
          />
        </div>

        <p className="text-center text-sm text-muted-foreground mt-6">
          {t("noAccount")}{" "}
          <Link to="/register" className="text-foreground font-medium hover:underline">{t("signUp")}</Link>
        </p>
      </div>
    </div>
  );
};

export default Login;
