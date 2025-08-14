import type { Route } from "./+types/reset-password.confirm";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useTranslation } from 'react-i18next';
import { Link, useSearchParams } from 'react-router';
import { 
  PenTool, 
  Lock,
  Eye,
  EyeOff,
  CheckCircle,
  AlertCircle,
  ArrowRight,
  Check,
  X
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { useNotification } from "~/lib/notification-context";

export function meta({}: Route.MetaArgs): Route.Meta {
  return [
    { title: "Set New Password - SonnetryAI" },
    { name: "description", content: "Set your new password for SonnetryAI" },
  ];
}

export async function loader({}: Route.LoaderArgs) {
  return {};
}

export async function action({}: Route.ActionArgs) {
  // TODO: Implement password reset with Supabase
  return { success: true };
}

// Password strength indicator component (reused from signup)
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
  const strengthColors = ["bg-red-500", "bg-orange-500", "bg-yellow-500", "bg-green-500", "bg-green-600"];
  const strengthTexts = [
    t('auth.passwordStrength.veryWeak'),
    t('auth.passwordStrength.weak'),
    t('auth.passwordStrength.fair'),
    t('auth.passwordStrength.good'),
    t('auth.passwordStrength.strong')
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
        <p className={`text-xs ${strength < 3 ? "text-gray-500" : "text-green-400"}`}>
          {strengthTexts[strength - 1]}
        </p>
      )}
    </div>
  );
}

export default function ResetPasswordConfirmPage({ loaderData, actionData }: Route.ComponentProps) {
  const { t } = useTranslation();
  const { showError } = useNotification();
  const [searchParams] = useSearchParams();
  const [password, setPassword] = useState("");
  const [passwordConfirm, setPasswordConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showPasswordConfirm, setShowPasswordConfirm] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isValidating, setIsValidating] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Validate token on mount
  useEffect(() => {
    const token = searchParams.get('token');
    if (!token) {
      setIsValidating(false);
      setTokenValid(false);
      return;
    }

    // TODO: Validate token with Supabase
    // For now, simulate validation
    setTimeout(() => {
      setIsValidating(false);
      setTokenValid(true);
    }, 1500);
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== passwordConfirm) {
      showError(t('errors.passwordMismatch'));
      return;
    }
    if (password.length < 8) {
      showError(t('auth.passwordMinLength'));
      return;
    }
    
    setIsLoading(true);
    // TODO: Implement actual password reset with Supabase
    setTimeout(() => {
      setIsLoading(false);
      setIsSuccess(true);
    }, 1500);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-gray-950 to-slate-900 flex items-center justify-center px-4 py-12 pt-20">
      {/* Background effects */}
      <div className="absolute inset-0 bg-gradient-to-br from-purple-500/[0.05] via-transparent to-pink-500/[0.05] blur-3xl" />
      
      {/* Grid pattern */}
      <div className="absolute inset-0 opacity-10">
        <div className="absolute inset-0" style={{
          backgroundImage: `
            linear-gradient(rgba(255,255,255,0.05) 1px, transparent 1px),
            linear-gradient(90deg, rgba(255,255,255,0.05) 1px, transparent 1px)
          `,
          backgroundSize: '50px 50px'
        }} />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="relative z-10 w-full max-w-md"
      >
        {/* Logo */}
        <Link to="/" className="flex items-center justify-center space-x-2 mb-8">
          <PenTool className="h-10 w-10 text-purple-400" />
          <span className="text-2xl font-bold gradient-text-premium">
            SonnetryAI
          </span>
        </Link>

        {/* Main Card */}
        <div className="bg-white/[0.03] backdrop-blur-xl rounded-2xl border border-white/[0.08] p-8 shadow-2xl">
          {isValidating ? (
            /* Loading State */
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-12"
            >
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                className="h-12 w-12 border-3 border-purple-500/30 border-t-purple-500 rounded-full mx-auto mb-4"
              />
              <p className="text-gray-400">
                {t('common.validatingLink')}
              </p>
            </motion.div>
          ) : !tokenValid ? (
            /* Invalid Token */
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="text-center"
            >
              <div className="mb-6 flex justify-center">
                <div className="p-4 bg-red-500/20 rounded-full">
                  <AlertCircle className="h-12 w-12 text-red-400" />
                </div>
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">
                {t('common.invalidLink')}
              </h2>
              <p className="text-gray-400 mb-8">
                {t('common.linkExpiredOrInvalid')}
              </p>
              <Link to="/reset-password">
                <Button className="btn-outline-premium">
                  {t('common.requestNewLink')}
                </Button>
              </Link>
            </motion.div>
          ) : isSuccess ? (
            /* Success Message */
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
              className="text-center"
            >
              <div className="mb-6 flex justify-center">
                <div className="p-4 bg-green-500/20 rounded-full">
                  <CheckCircle className="h-12 w-12 text-green-400" />
                </div>
              </div>
              <h2 className="text-2xl font-bold text-white mb-2">
                {t('common.passwordUpdated')}
              </h2>
              <p className="text-gray-400 mb-8">
                {t('common.passwordUpdateSuccess')}
              </p>
              <Link to="/login">
                <Button className="btn-premium text-white">
                  {t('common.login')}
                </Button>
              </Link>
            </motion.div>
          ) : (
            /* Password Reset Form */
            <>
              <div className="text-center mb-8">
                <h1 className="text-3xl font-bold text-white mb-2">
                  {t('common.setNewPassword')}
                </h1>
                <p className="text-gray-400 text-sm">
                  {t('common.enterNewPasswordBelow')}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {/* New Password */}
                <div>
                  <Label htmlFor="password" className="text-gray-300">
                    {t('common.newPassword')}
                  </Label>
                  <div className="relative mt-2">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500" />
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={t('auth.passwordPlaceholder')}
                      required
                      className="pl-10 pr-10 bg-white/[0.03] border-white/[0.08] text-white placeholder:text-gray-600 focus:border-purple-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                  <PasswordStrength password={password} />
                </div>

                {/* Confirm Password */}
                <div>
                  <Label htmlFor="password-confirm" className="text-gray-300">
                    {t('common.confirmNewPassword')}
                  </Label>
                  <div className="relative mt-2">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500" />
                    <Input
                      id="password-confirm"
                      type={showPasswordConfirm ? "text" : "password"}
                      value={passwordConfirm}
                      onChange={(e) => setPasswordConfirm(e.target.value)}
                      placeholder={t('auth.passwordConfirmPlaceholder')}
                      required
                      className="pl-10 pr-10 bg-white/[0.03] border-white/[0.08] text-white placeholder:text-gray-600 focus:border-purple-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswordConfirm(!showPasswordConfirm)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-300"
                    >
                      {showPasswordConfirm ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                  {passwordConfirm && (
                    <div className="mt-2 flex items-center gap-2">
                      {password === passwordConfirm ? (
                        <>
                          <Check className="h-4 w-4 text-green-400" />
                          <span className="text-xs text-green-400">{t('auth.passwordsMatch')}</span>
                        </>
                      ) : (
                        <>
                          <X className="h-4 w-4 text-red-400" />
                          <span className="text-xs text-red-400">{t('errors.passwordMismatch')}</span>
                        </>
                      )}
                    </div>
                  )}
                </div>

                {/* Submit Button */}
                <Button
                  type="submit"
                  disabled={isLoading || password.length < 8 || password !== passwordConfirm}
                  className="w-full btn-premium text-white py-6"
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <motion.div
                        animate={{ rotate: 360 }}
                        transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                        className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full"
                      />
                      {t('common.updating')}
                    </span>
                  ) : (
                    <span className="flex items-center gap-2">
                      {t('common.updatePassword')}
                      <ArrowRight className="h-5 w-5" />
                    </span>
                  )}
                </Button>
              </form>
            </>
          )}
        </div>

        {/* Help text */}
        {!isSuccess && tokenValid && !isValidating && (
          <p className="mt-6 text-center text-sm text-gray-500">
            {t('common.havingTrouble')}{' '}
            <Link to="/reset-password" className="text-purple-400 hover:text-purple-300">
              {t('common.requestNewLink')}
            </Link>
          </p>
        )}
      </motion.div>
    </div>
  );
}