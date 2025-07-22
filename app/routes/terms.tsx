import type { Route } from "./+types/terms";
import { motion } from "framer-motion";
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { 
  PenTool,
  ArrowLeft,
  FileText
} from "lucide-react";
import { Button } from "~/components/ui/button";

export function meta({}: Route.MetaArgs): Route.Meta {
  return [
    { title: "Terms of Service - SonnetryAI" },
    { name: "description", content: "SonnetryAI Terms of Service" },
  ];
}

export async function loader({}: Route.LoaderArgs) {
  return {};
}

export default function TermsPage({ loaderData }: Route.ComponentProps) {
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
              <FileText className="h-8 w-8 text-purple-400" />
            </div>
            <div>
              <h1 className="text-3xl md:text-4xl font-bold text-white">
                {t('legal.termsTitle')}
              </h1>
              <p className="text-gray-400 mt-1">
                {t('legal.lastUpdated')}: 2025년 1월 22일
              </p>
            </div>
          </div>

          <div className="prose prose-invert max-w-none">
            <div className="space-y-8 text-gray-300">
              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">1. 서비스 이용약관 동의</h2>
                <p className="leading-relaxed">
                  SonnetryAI(이하 "서비스")를 이용해 주셔서 감사합니다. 본 약관은 회사와 이용자 간의 서비스 이용에 관한 권리와 의무를 규정합니다.
                  서비스를 이용하시거나 회원으로 가입하실 경우 본 약관에 동의하신 것으로 간주됩니다.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">2. 서비스 이용</h2>
                <p className="leading-relaxed mb-4">
                  SonnetryAI는 AI 기반 글쓰기 도구로서 다음과 같은 기능을 제공합니다:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>원고 분석 및 문체 학습</li>
                  <li>AI 기반 문장 제안 (Ghost Text)</li>
                  <li>작품 저장 및 버전 관리</li>
                  <li>다양한 형식으로 내보내기</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">3. 이용자의 의무</h2>
                <p className="leading-relaxed">
                  이용자는 서비스 이용 시 다음 사항을 준수해야 합니다:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4 mt-4">
                  <li>타인의 저작권을 침해하는 콘텐츠 업로드 금지</li>
                  <li>불법적이거나 유해한 콘텐츠 생성 금지</li>
                  <li>서비스의 정상적인 운영을 방해하는 행위 금지</li>
                  <li>타인의 개인정보를 무단으로 수집하거나 이용하는 행위 금지</li>
                </ul>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">4. 지적재산권</h2>
                <p className="leading-relaxed">
                  이용자가 서비스를 통해 생성한 콘텐츠의 저작권은 이용자에게 있습니다.
                  회사는 서비스 제공을 위해 필요한 범위 내에서만 이용자의 콘텐츠를 사용할 수 있습니다.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">5. 개인정보 보호</h2>
                <p className="leading-relaxed">
                  회사는 이용자의 개인정보를 보호하기 위해 최선을 다합니다.
                  개인정보 처리에 관한 자세한 사항은 개인정보 처리방침을 참고해 주시기 바랍니다.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">6. 서비스 변경 및 중단</h2>
                <p className="leading-relaxed">
                  회사는 서비스 개선을 위해 서비스의 일부 또는 전부를 변경할 수 있습니다.
                  중요한 변경사항은 사전에 공지하겠습니다.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">7. 면책사항</h2>
                <p className="leading-relaxed">
                  회사는 천재지변, 전쟁, 기타 불가항력적인 사유로 인한 서비스 제공 중단에 대해 책임을 지지 않습니다.
                  또한 이용자의 귀책사유로 인한 서비스 이용 장애에 대해서도 책임을 지지 않습니다.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">8. 약관의 변경</h2>
                <p className="leading-relaxed">
                  회사는 필요한 경우 약관을 변경할 수 있으며, 변경된 약관은 서비스 내 공지를 통해 안내됩니다.
                  변경된 약관에 동의하지 않는 경우 서비스 이용을 중단하고 탈퇴할 수 있습니다.
                </p>
              </section>

              <section>
                <h2 className="text-2xl font-semibold text-white mb-4">9. 문의사항</h2>
                <p className="leading-relaxed">
                  본 약관에 관한 문의사항은 다음 연락처로 문의해 주시기 바랍니다:
                </p>
                <p className="mt-4">
                  이메일: support@sonnetryai.com
                </p>
              </section>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}