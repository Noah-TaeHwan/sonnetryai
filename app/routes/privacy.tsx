import type { Route } from "./+types/privacy";
import { motion } from "framer-motion";
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { 
  PenTool,
  ArrowLeft,
  Shield
} from "lucide-react";
import { Button } from "~/components/ui/button";

export function meta({}: Route.MetaArgs): Route.Meta {
  return [
    { title: "Privacy Policy - SonnetryAI" },
    { name: "description", content: "SonnetryAI Privacy Policy" },
  ];
}

export async function loader({}: Route.LoaderArgs) {
  return {};
}

export default function PrivacyPage({ loaderData }: Route.ComponentProps) {
  const { t, i18n } = useTranslation();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-gray-950 to-slate-900">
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

      {/* Header */}
      <header className="relative z-10 border-b border-white/10">
        <div className="max-w-4xl mx-auto px-6 py-6">
          <div className="flex items-center justify-between">
            <Link to="/" className="flex items-center space-x-2">
              <PenTool className="h-8 w-8 text-purple-400" />
              <span className="text-xl font-bold gradient-text-premium">
                SonnetryAI
              </span>
            </Link>
            <Link to="/">
              <Button variant="ghost" className="text-gray-400 hover:text-white">
                <ArrowLeft className="h-4 w-4 mr-2" />
                {i18n.language === 'ko' ? '홈으로' : 'Back to Home'}
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* Content */}
      <div className="relative z-10 max-w-4xl mx-auto px-6 py-12">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="bg-white/[0.03] backdrop-blur-xl rounded-2xl border border-white/[0.08] p-8 md:p-12"
        >
          <div className="flex items-center gap-4 mb-8">
            <div className="p-3 bg-purple-500/10 rounded-xl">
              <Shield className="h-8 w-8 text-purple-400" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-white">
                {t('legal.privacyTitle')}
              </h1>
              <p className="text-gray-400 mt-1">
                {t('legal.lastUpdated')}: 2025년 1월 22일
              </p>
            </div>
          </div>

          <div className="prose prose-invert max-w-none">
            <div className="space-y-8 text-gray-300">
              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">1. 개인정보 수집 및 이용 목적</h2>
                <p className="leading-relaxed">
                  SonnetryAI는 이용자에게 최적의 서비스를 제공하기 위해 최소한의 개인정보를 수집합니다.
                  수집된 정보는 서비스 제공 및 개선 목적으로만 사용됩니다.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">2. 수집하는 개인정보 항목</h2>
                <p className="leading-relaxed mb-4">
                  회사는 다음과 같은 개인정보를 수집합니다:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li><strong>필수 정보:</strong> 이메일 주소, 비밀번호 (암호화하여 저장)</li>
                  <li><strong>선택 정보:</strong> 프로필 정보 (닉네임, 프로필 사진)</li>
                  <li><strong>자동 수집 정보:</strong> 서비스 이용 기록, 접속 IP 정보, 브라우저 정보</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">3. 개인정보의 이용</h2>
                <p className="leading-relaxed">
                  수집된 개인정보는 다음과 같은 목적으로 이용됩니다:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4 mt-4">
                  <li>회원 식별 및 본인 확인</li>
                  <li>서비스 제공 및 맞춤형 콘텐츠 추천</li>
                  <li>서비스 개선 및 신규 서비스 개발</li>
                  <li>법령 및 이용약관 위반 행위 방지</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">4. 개인정보의 보관 및 파기</h2>
                <p className="leading-relaxed">
                  이용자의 개인정보는 원칙적으로 개인정보의 수집 및 이용목적이 달성되면 지체 없이 파기합니다.
                  단, 관계법령의 규정에 의하여 보존할 필요가 있는 경우 회사는 관계법령에서 정한 일정한 기간 동안 회원정보를 보관합니다.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">5. 개인정보의 제3자 제공</h2>
                <p className="leading-relaxed">
                  회사는 원칙적으로 이용자의 개인정보를 제3자에게 제공하지 않습니다.
                  다만, 다음의 경우에는 예외로 합니다:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4 mt-4">
                  <li>이용자가 사전에 동의한 경우</li>
                  <li>법령의 규정에 의거하거나, 수사 목적으로 법령에 정해진 절차와 방법에 따라 수사기관의 요구가 있는 경우</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">6. 개인정보의 안전성 확보 조치</h2>
                <p className="leading-relaxed">
                  회사는 개인정보의 안전성 확보를 위해 다음과 같은 조치를 취하고 있습니다:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4 mt-4">
                  <li>비밀번호의 암호화 저장 및 관리</li>
                  <li>해킹이나 컴퓨터 바이러스 등에 대비한 보안프로그램 설치</li>
                  <li>개인정보에 대한 접근 제한</li>
                  <li>SSL 인증서를 통한 데이터 전송 구간 암호화</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">7. 이용자의 권리</h2>
                <p className="leading-relaxed">
                  이용자는 언제든지 다음과 같은 권리를 행사할 수 있습니다:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4 mt-4">
                  <li>개인정보 열람 요구</li>
                  <li>오류 등이 있을 경우 정정 요구</li>
                  <li>삭제 요구</li>
                  <li>처리정지 요구</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">8. 쿠키(Cookie) 사용</h2>
                <p className="leading-relaxed">
                  회사는 이용자에게 개별적인 맞춤서비스를 제공하기 위해 쿠키를 사용합니다.
                  이용자는 웹브라우저 설정을 통해 쿠키 사용을 거부할 수 있으나, 이 경우 서비스 이용에 제한이 있을 수 있습니다.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">9. 개인정보 보호책임자</h2>
                <p className="leading-relaxed">
                  회사는 개인정보 처리에 관한 업무를 총괄해서 책임지고, 개인정보 처리와 관련한 이용자의 불만처리 및 피해구제 등을 위하여 아래와 같이 개인정보 보호책임자를 지정하고 있습니다.
                </p>
                <div className="mt-4 p-4 bg-white/[0.02] rounded-lg">
                  <p><strong>개인정보 보호책임자</strong></p>
                  <p>이메일: privacy@sonnetryai.com</p>
                </div>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">10. 개인정보 처리방침 변경</h2>
                <p className="leading-relaxed">
                  이 개인정보 처리방침은 시행일로부터 적용되며, 법령 및 방침에 따른 변경내용의 추가, 삭제 및 정정이 있는 경우에는 변경사항의 시행 7일 전부터 공지사항을 통하여 고지할 것입니다.
                </p>
              </section>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}