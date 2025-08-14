import type { Route } from "./+types/signup";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router";
import { useAuth } from "~/lib/auth-context";
import {
  getAuthErrorMessage,
  validateEmail,
  validatePassword,
} from "~/lib/auth";
import {
  PenTool,
  Mail,
  Lock,
  User,
  ArrowRight,
  Eye,
  EyeOff,
  Check,
  X,
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Checkbox } from "~/components/ui/checkbox";
import { useNotification } from "~/lib/notification-context";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "Sign Up - SonnetryAI" },
    {
      name: "description",
      content: "Join SonnetryAI and transform your writing with AI",
    },
  ];
}

export async function loader({}: Route.LoaderArgs) {
  return {};
}

export async function action({}: Route.ActionArgs) {
  // Auth is handled on the client side
  return {};
}

// Password strength indicator component
function PasswordStrength({ password }: { password: string }) {
  const { t } = useTranslation();

  const getStrength = () => {
    if (!password) return 0;
    let strength = 0;
    if (password.length >= 8) strength++;
    if (password.match(/[a-z]/)) strength++;
    if (password.match(/[A-Z]/)) strength++;
    if (password.match(/[0-9]/)) strength++;
    if (password.match(/[^a-zA-Z0-9]/)) strength++;
    return strength;
  };

  const strength = getStrength();
  const strengthColors = [
    "bg-red-500",
    "bg-orange-500",
    "bg-yellow-500",
    "bg-green-500",
    "bg-green-600",
  ];
  const strengthTexts = [
    t("auth.passwordStrength.veryWeak"),
    t("auth.passwordStrength.weak"),
    t("auth.passwordStrength.fair"),
    t("auth.passwordStrength.good"),
    t("auth.passwordStrength.strong"),
  ];

  return (
    <div className="mt-2">
      <div className="flex gap-1 mb-1">
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className={`h-1 flex-1 rounded-full transition-all duration-300 ${
              i < strength ? strengthColors[strength - 1] : "bg-gray-700"
            }`}
          />
        ))}
      </div>
      {password && (
        <p
          className={`text-xs ${
            strength < 3 ? "text-gray-500" : "text-green-400"
          }`}
        >
          {strengthTexts[strength - 1]}
        </p>
      )}
    </div>
  );
}

export default function SignupPage({
  loaderData,
  actionData,
}: Route.ComponentProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { showSuccess } = useNotification();
  const { signUp, signInWithGoogle, user, loading } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);
  const [agreeToTerms, setAgreeToTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState<"free" | "pro">("free");
  const [error, setError] = useState("");

  // Get plan from URL params
  useEffect(() => {
    if (typeof window !== "undefined") {
      const urlParams = new URLSearchParams(window.location.search);
      const planParam = urlParams.get("plan");
      if (planParam === "pro" && selectedPlan !== "pro") {
        setSelectedPlan("pro");
      }
    }
  }, []);

  // Redirect if already logged in
  useEffect(() => {
    if (!loading && user) {
      navigate("/dashboard");
    }
  }, [user, loading, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    // Validation
    if (!validateEmail(email)) {
      setError("올바른 이메일 형식이 아닙니다.");
      return;
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.isValid) {
      setError(passwordValidation.errors[0]);
      return;
    }

    if (password !== passwordConfirm) {
      setError("비밀번호가 일치하지 않습니다.");
      return;
    }

    if (!agreeToTerms) {
      setError("서비스 이용약관 및 개인정보 처리방침에 동의해주세요.");
      return;
    }

    setIsLoading(true);

    try {
      const { error: authError } = await signUp(email, password, {
        full_name: email.split("@")[0], // Use email prefix as default name
      });

      if (authError) {
        setError(getAuthErrorMessage(authError));
      } else {
        // Success - show confirmation message or redirect
        // TODO: Store selectedPlan in user profile after successful signup
        showSuccess("회원가입이 완료되었습니다! 이메일을 확인해주세요.");
        navigate("/login");
      }
    } catch (err) {
      setError("회원가입 중 오류가 발생했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleSignup = async () => {
    setError("");
    setIsLoading(true);

    try {
      const { error: authError } = await signInWithGoogle();

      if (authError) {
        setError(getAuthErrorMessage(authError));
      }
      // Google OAuth will redirect automatically
    } catch (err) {
      setError("Google 회원가입 중 오류가 발생했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-gray-950 to-slate-900 flex items-center justify-center px-4 py-12 pt-20">
      {/* Background effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-500/[0.05] via-transparent to-pink-500/[0.05] blur-3xl" />

      {/* Grid pattern */}
      <div className="absolute inset-0 opacity-10">
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: `
            linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)
          `,
            backgroundSize: "50px 50px",
          }}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="relative z-10 w-full max-w-md"
      >
        {/* Logo */}
        <Link
          to="/"
          className="flex items-center justify-center space-x-2 mb-8"
        >
          <PenTool className="h-10 w-10 text-purple-400" />
          <span className="text-2xl font-bold gradient-text-premium">
            SonnetryAI
          </span>
        </Link>

        {/* Main Card */}
        <div className="bg-white/[0.03] backdrop-blur-xl rounded-2xl border border-white/[0.08] p-8 shadow-2xl">
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">
              {t("landing.getStarted")}
            </h1>
            <p className="text-gray-400">
              {t("landing.getStartedDescription")}
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          {/* Plan Selection */}
          <div className="mb-6">
            <Label className="text-gray-300 mb-3 block">
              {t("auth.selectPlan")}
            </Label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSelectedPlan("free")}
                className={`p-4 rounded-xl border transition-all duration-200 ${
                  selectedPlan === "free"
                    ? "border-purple-500 bg-purple-500/10"
                    : "border-white/[0.08] hover:border-white/[0.15]"
                }`}
              >
                <div className="text-left">
                  <p className="font-semibold text-white">
                    {t("landing.pricing.free.name")}
                  </p>
                  <p className="text-sm text-gray-400">
                    {t("landing.pricing.free.price")}
                  </p>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setSelectedPlan("pro")}
                className={`p-4 rounded-xl border transition-all duration-200 relative ${
                  selectedPlan === "pro"
                    ? "border-purple-500 bg-purple-500/10"
                    : "border-white/[0.08] hover:border-white/[0.15]"
                }`}
              >
                <div className="text-left">
                  <p className="font-semibold text-white">
                    {t("landing.pricing.pro.name")}
                  </p>
                  <p className="text-sm text-gray-400">
                    {t("landing.pricing.pro.price")}/
                    {t("landing.pricing.pro.period")}
                  </p>
                </div>
                <span className="absolute -top-2 -right-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white text-xs px-2 py-1 rounded-full">
                  {t("landing.pricing.pro.popular")}
                </span>
              </button>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5" data-lpignore="true" data-form-type="other">
            {/* Email */}
            <div>
              <Label htmlFor="email" className="text-gray-300">
                {t("common.email")}
              </Label>
              <div className="relative mt-2">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t("auth.emailPlaceholder")}
                  required
                  autoComplete="off"
                  data-lpignore="true"
                  data-form-type="other"
                  className="pl-10 bg-white/[0.03] border-white/[0.08] text-white placeholder:text-gray-600 focus:border-purple-500"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <Label htmlFor="password" className="text-gray-300">
                {t("common.password")}
              </Label>
              <div className="relative mt-2">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t("auth.passwordPlaceholder")}
                  required
                  autoComplete="new-password"
                  data-lpignore="true"
                  data-form-type="other"
                  className="pl-10 pr-10 bg-white/[0.03] border-white/[0.08] text-white placeholder:text-gray-600 focus:border-purple-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                >
                  {showPassword ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
              <PasswordStrength password={password} />
            </div>

            {/* Password Confirm */}
            <div>
              <Label htmlFor="password-confirm" className="text-gray-300">
                {t("common.passwordConfirm")}
              </Label>
              <div className="relative mt-2">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500" />
                <Input
                  id="password-confirm"
                  type={showPasswordConfirm ? "text" : "password"}
                  value={passwordConfirm}
                  onChange={(e) => setPasswordConfirm(e.target.value)}
                  placeholder={t("auth.passwordConfirmPlaceholder")}
                  required
                  autoComplete="new-password"
                  data-lpignore="true"
                  data-form-type="other"
                  className="pl-10 pr-10 bg-white/[0.03] border-white/[0.08] text-white placeholder:text-gray-600 focus:border-purple-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPasswordConfirm(!showPasswordConfirm)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                >
                  {showPasswordConfirm ? (
                    <EyeOff className="h-5 w-5" />
                  ) : (
                    <Eye className="h-5 w-5" />
                  )}
                </button>
              </div>
              {passwordConfirm && (
                <div className="mt-2 flex items-center gap-2">
                  {password === passwordConfirm ? (
                    <>
                      <Check className="h-4 w-4 text-green-400" />
                      <span className="text-xs text-green-400">
                        {t("auth.passwordsMatch")}
                      </span>
                    </>
                  ) : (
                    <>
                      <X className="h-4 w-4 text-red-400" />
                      <span className="text-xs text-red-400">
                        {t("errors.passwordMismatch")}
                      </span>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Terms Agreement */}
            <div className="flex items-start gap-3">
              <Checkbox
                id="terms"
                checked={agreeToTerms}
                onCheckedChange={(checked) =>
                  setAgreeToTerms(checked as boolean)
                }
                className="mt-1 border-gray-600 data-[state=checked]:bg-purple-500 data-[state=checked]:border-purple-500"
              />
              <Label
                htmlFor="terms"
                className="text-sm text-gray-400 cursor-pointer"
              >
                <span>
                  {i18n.language === "ko" ? (
                    <>
                      <Link
                        to="/terms"
                        className="text-purple-400 hover:text-purple-300 underline"
                        target="_blank"
                      >
                        서비스 이용약관
                      </Link>
                      {" 및 "}
                      <Link
                        to="/privacy"
                        className="text-purple-400 hover:text-purple-300 underline"
                        target="_blank"
                      >
                        개인정보 처리방침
                      </Link>
                      에 동의합니다
                    </>
                  ) : (
                    <>
                      I agree to the{" "}
                      <Link
                        to="/terms"
                        className="text-purple-400 hover:text-purple-300 underline"
                        target="_blank"
                      >
                        Terms of Service
                      </Link>
                      {" and "}
                      <Link
                        to="/privacy"
                        className="text-purple-400 hover:text-purple-300 underline"
                        target="_blank"
                      >
                        Privacy Policy
                      </Link>
                    </>
                  )}
                </span>
              </Label>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={isLoading || !agreeToTerms}
              className="w-full btn-premium text-white py-6"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{
                      duration: 1,
                      repeat: Infinity,
                      ease: "linear",
                    }}
                    className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full"
                  />
                  {t("common.signupInProgress")}
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  {t("common.signup")}
                  <ArrowRight className="h-5 w-5" />
                </span>
              )}
            </Button>

            {/* Divider */}
            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-700" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-gray-950 text-gray-500">
                  {t("common.or")}
                </span>
              </div>
            </div>

            {/* Google Sign Up */}
            <Button
              type="button"
              variant="outline"
              disabled={isLoading}
              className="w-full btn-outline-premium py-6 hover:text-white"
              onClick={handleGoogleSignup}
            >
              <svg className="h-5 w-5 mr-2" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                />
              </svg>
              {t("common.googleLogin")}
            </Button>
          </form>

          {/* Already have account */}
          <p className="mt-6 text-center text-sm text-gray-400">
            {t("common.alreadyHaveAccount")}{" "}
            <Link
              to="/login"
              className="text-purple-400 hover:text-purple-300 font-medium"
            >
              {t("common.login")}
            </Link>
          </p>
        </div>
      </motion.div>
    </div>
  );
}
