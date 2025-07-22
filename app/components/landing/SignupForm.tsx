import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Spinner } from "~/components/ui/spinner";
import { Alert, AlertDescription } from "~/components/ui/alert";
import { useNavigation } from "react-router";

interface SignupFormProps {
  error?: string;
}

export function SignupForm({ error }: SignupFormProps) {
  const navigation = useNavigation();
  const isSubmitting = navigation.state === "submitting";

  return (
    <form className="space-y-4" method="post">
      <div className="space-y-2">
        <label htmlFor="signup-email" className="text-sm font-medium">
          이메일
        </label>
        <Input
          id="signup-email"
          name="email"
          type="email"
          placeholder="writer@example.com"
          required
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="signup-password" className="text-sm font-medium">
          비밀번호
        </label>
        <Input
          id="signup-password"
          name="password"
          type="password"
          placeholder="8자 이상 입력해주세요"
          required
        />
      </div>
      <div className="space-y-2">
        <label htmlFor="signup-password-confirm" className="text-sm font-medium">
          비밀번호 확인
        </label>
        <Input
          id="signup-password-confirm"
          name="signup-password-confirm"
          type="password"
          placeholder="비밀번호를 다시 입력해주세요"
          required
        />
      </div>
      <div className="space-y-2">
        <label className="flex items-start gap-2 text-sm">
          <input type="checkbox" className="rounded mt-0.5" required />
          <span className="text-muted-foreground">
            <a href="#" className="text-primary hover:underline">서비스 이용약관</a> 및{" "}
            <a href="#" className="text-primary hover:underline">개인정보 처리방침</a>에 동의합니다
          </span>
        </label>
      </div>
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      <input type="hidden" name="intent" value="signup" />
      <Button type="submit" className="w-full" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            <Spinner size="sm" className="mr-2" />
            가입 중...
          </>
        ) : (
          "무료로 시작하기"
        )}
      </Button>
      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t" />
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-background px-2 text-muted-foreground">또는</span>
        </div>
      </div>
      <Button variant="outline" className="w-full" type="button">
        <svg className="mr-2 h-4 w-4" viewBox="0 0 24 24">
          <path
            d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            fill="#4285F4"
          />
          <path
            d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            fill="#34A853"
          />
          <path
            d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            fill="#FBBC05"
          />
          <path
            d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            fill="#EA4335"
          />
        </svg>
        Google 계정으로 계속하기
      </Button>
      <p className="text-center text-sm text-muted-foreground">
        이미 계정이 있으신가요?{" "}
        <a href="#" className="text-primary hover:underline">
          로그인
        </a>
      </p>
    </form>
  );
}