import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "~/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs";
import { LoginForm } from "./LoginForm";
import { SignupForm } from "./SignupForm";
import { useTranslation } from 'react-i18next';

interface AuthCardProps {
  error?: string;
}

export function AuthCard({ error }: AuthCardProps) {
  const [activeTab, setActiveTab] = useState("login");
  const { t, ready } = useTranslation();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!ready || !mounted) {
    return (
      <Card className="w-full max-w-md mx-auto bg-[#111111] border-gray-800">
        <CardHeader className="space-y-1">
          <div className="h-8 w-32 bg-gray-800 rounded animate-pulse"></div>
          <div className="h-4 w-48 bg-gray-800 rounded animate-pulse"></div>
        </CardHeader>
        <CardContent>
          <div className="h-64 bg-gray-800 rounded animate-pulse"></div>
        </CardContent>
      </Card>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.6 }}
    >
      <Card className="w-full max-w-md mx-auto glass-subtle border-white/5 shadow-soft backdrop-blur-xl">
        <CardHeader className="space-y-1 pb-6">
          <CardTitle className="text-2xl font-semibold bg-gradient-to-r from-gray-100 to-gray-300 bg-clip-text text-transparent">
            {t('landing.getStarted')}
          </CardTitle>
          <CardDescription className="text-gray-400">
            {t('landing.getStartedDescription')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2 bg-black/20 backdrop-blur-sm border border-white/5">
              <TabsTrigger 
                value="login" 
                className="data-[state=active]:bg-white/10 data-[state=active]:text-gray-100 data-[state=active]:backdrop-blur-md text-gray-400 transition-all duration-200"
              >
                {t('common.login')}
              </TabsTrigger>
              <TabsTrigger 
                value="signup" 
                className="data-[state=active]:bg-white/10 data-[state=active]:text-gray-100 data-[state=active]:backdrop-blur-md text-gray-400 transition-all duration-200"
              >
                {t('common.signup')}
              </TabsTrigger>
            </TabsList>
            <TabsContent value="login" className="mt-6">
              <LoginForm error={error} />
            </TabsContent>
            <TabsContent value="signup" className="mt-6">
              <SignupForm error={error} />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </motion.div>
  );
}