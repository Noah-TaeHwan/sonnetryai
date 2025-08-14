import type { Route } from "./+types/login";
import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { useAuth } from "~/lib/auth-context";
import { getAuthErrorMessage, validateEmail } from "~/lib/auth";
import { 
  PenTool, 
  Mail, 
  Lock,
  ArrowRight,
  Eye,
  EyeOff,
  Sparkles
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Checkbox } from "~/components/ui/checkbox";

export function meta({}: Route.MetaArgs): Route.Meta {
  return [
    { title: "Login - SonnetryAI" },
    { name: "description", content: "Login to your SonnetryAI account" },
  ];
}

export async function loader({}: Route.LoaderArgs) {
  return {};
}

export async function action({}: Route.ActionArgs) {
  // Auth is handled on the client side
  return {};
}

export default function LoginPage({ loaderData, actionData }: Route.ComponentProps) {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { signIn, signInWithGoogle, user, loading } = useAuth();
  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  // Redirect if already logged in
  useEffect(() => {
    if (!loading && user) {
      navigate('/dashboard');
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
    
    if (!password) {
      setError("비밀번호를 입력해주세요.");
      return;
    }

    setIsLoading(true);
    
    try {
      const { error: authError } = await signIn(email, password);
      
      if (authError) {
        setError(getAuthErrorMessage(authError));
      } else {
        // Success - user will be redirected by useEffect
        navigate('/dashboard');
      }
    } catch (err) {
      setError("로그인 중 오류가 발생했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError("");
    setIsLoading(true);
    
    try {
      const { error: authError } = await signInWithGoogle();
      
      if (authError) {
        setError(getAuthErrorMessage(authError));
      }
      // Google OAuth will redirect automatically
    } catch (err) {
      setError("Google 로그인 중 오류가 발생했습니다.");
    } finally {
      setIsLoading(false);
    }
  };

  // Floating shapes animation
  const floatingAnimation = {
    y: [0, -20, 0],
    transition: {
      duration: 6,
      repeat: Infinity,
      ease: "easeInOut"
    }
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

      {/* Floating elements */}
      <motion.div
        animate={floatingAnimation}
        className="absolute top-20 left-10 w-20 h-20 bg-purple-500/10 rounded-full blur-xl"
      />
      <motion.div
        animate={floatingAnimation}
        transition={{ delay: 2 }}
        className="absolute bottom-20 right-10 w-32 h-32 bg-pink-500/10 rounded-full blur-xl"
      />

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
          <div className="text-center mb-8">
            <h1 className="text-3xl font-bold text-white mb-2">
              {t('common.welcomeBack')}
            </h1>
            <p className="text-gray-400">
              {t('common.loginToContinue')}
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-4 bg-red-500/10 border border-red-500/20 rounded-xl">
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5" data-lpignore="true" data-form-type="other">
            {/* Email */}
            <div>
              <Label htmlFor="email" className="text-gray-300">
                {t('common.email')}
              </Label>
              <div className="relative mt-2">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500" />
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('auth.emailPlaceholder')}
                  required
                  autoComplete="email"
                  data-lpignore="true"
                  data-form-type="other"
                  className="pl-10 bg-white/[0.03] border-white/[0.08] text-white placeholder:text-gray-600 focus:border-purple-500"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <div className="flex items-center justify-between">
                <Label htmlFor="password" className="text-gray-300">
                  {t('common.password')}
                </Label>
                <Link 
                  to="/reset-password" 
                  className="text-sm text-purple-400 hover:text-purple-300"
                >
                  {t('common.forgotPassword')}
                </Link>
              </div>
              <div className="relative mt-2">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-500" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={t('auth.passwordPlaceholder')}
                  required
                  autoComplete="current-password"
                  data-lpignore="true"
                  data-form-type="other"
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
            </div>

            {/* Remember Me */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Checkbox
                  id="remember"
                  checked={rememberMe}
                  onCheckedChange={(checked) => setRememberMe(checked as boolean)}
                  className="border-gray-600 data-[state=checked]:bg-purple-500 data-[state=checked]:border-purple-500"
                />
                <Label htmlFor="remember" className="text-sm text-gray-400 cursor-pointer">
                  {t('common.rememberMe')}
                </Label>
              </div>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full btn-premium text-white py-6"
            >
              {isLoading ? (
                <span className="flex items-center gap-2">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="h-5 w-5 border-2 border-white/30 border-t-white rounded-full"
                  />
                  {t('common.loginInProgress')}
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  {t('common.login')}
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
                <span className="px-4 bg-gray-950 text-gray-500">{t('common.or')}</span>
              </div>
            </div>

            {/* Google Login */}
            <Button
              type="button"
              variant="outline"
              disabled={isLoading}
              className="w-full btn-outline-premium py-6 hover:text-white"
              onClick={handleGoogleLogin}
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
              {t('common.googleLogin')}
            </Button>
          </form>

          {/* Sign up link */}
          <p className="mt-6 text-center text-sm text-gray-400">
            {t('common.noAccountYet')}{' '}
            <Link to="/signup" className="text-purple-400 hover:text-purple-300 font-medium">
              {t('common.signup')}
            </Link>
          </p>

          {/* Promotional message */}
          <div className="mt-6 p-4 bg-purple-500/10 rounded-xl border border-purple-500/20">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <Sparkles className="h-5 w-5 text-purple-400" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-white">
                  {t('landing.demo.freeTrial')}
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  {t('landing.demo.noCard')} • {t('landing.demo.instantStart')}
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
}