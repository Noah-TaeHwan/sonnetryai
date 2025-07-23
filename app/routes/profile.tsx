import type { Route } from "./+types/profile";
import { useState } from "react";
import { motion } from "framer-motion";
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router';
import { 
  ArrowLeft,
  FileText,
  User,
  Settings,
  LogOut,
  ChevronDown,
  Camera,
  Mail,
  Calendar,
  Award,
  PenTool,
  TrendingUp,
  Clock,
  BookOpen,
  Target,
  Zap,
  Shield,
  Download
} from "lucide-react";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import { Textarea } from "~/components/ui/textarea";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card";
import { LanguageSelector } from "~/components/ui/language-selector";

export function meta({}: Route.MetaArgs): Route.Meta {
  return [
    { title: "Profile - SonnetryAI" },
    { name: "description", content: "Manage your writer profile" },
  ];
}

// Stat Card Component
function StatCard({ icon, label, value, trend }: {
  icon: React.ReactNode;
  label: string;
  value: string;
  trend?: string;
}) {
  return (
    <Card className="bg-white/[0.03] border-white/[0.08] hover:bg-white/[0.05] transition-colors">
      <CardContent className="p-6">
        <div className="flex items-start justify-between">
          <div className="space-y-1">
            <p className="text-sm text-gray-400">{label}</p>
            <p className="text-2xl font-bold text-white">{value}</p>
            {trend && (
              <p className="text-xs text-green-400">+{trend} this month</p>
            )}
          </div>
          <div className="text-purple-400">
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

// Achievement Badge Component
function AchievementBadge({ icon, title, description, unlocked = true }: {
  icon: React.ReactNode;
  title: string;
  description: string;
  unlocked?: boolean;
}) {
  return (
    <motion.div
      whileHover={unlocked ? { scale: 1.05 } : {}}
      className={`
        p-4 rounded-lg border text-center
        ${unlocked 
          ? 'bg-gradient-to-br from-purple-500/10 to-indigo-500/10 border-purple-500/30' 
          : 'bg-gray-900/50 border-gray-700 opacity-50'
        }
      `}
    >
      <div className={`text-3xl mb-2 ${unlocked ? 'text-purple-400' : 'text-gray-600'}`}>
        {icon}
      </div>
      <h4 className={`font-medium ${unlocked ? 'text-white' : 'text-gray-400'}`}>
        {title}
      </h4>
      <p className="text-xs text-gray-400 mt-1">{description}</p>
    </motion.div>
  );
}

export default function ProfilePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  
  const [profile, setProfile] = useState({
    displayName: 'Writer',
    bio: 'Passionate storyteller exploring new worlds through words.',
    email: 'writer@example.com',
    memberSince: '2025-06-15',
    preferredGenre: 'Fantasy',
    writingGoal: '1000'
  });

  const [isEditing, setIsEditing] = useState(false);
  const [editedProfile, setEditedProfile] = useState(profile);

  const handleSave = () => {
    setProfile(editedProfile);
    setIsEditing(false);
    // TODO: Save to backend
  };

  const handleCancel = () => {
    setEditedProfile(profile);
    setIsEditing(false);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-gray-950 to-slate-900">
      {/* Navigation Header */}
      <header className="border-b border-white/[0.08] bg-gray-950/50 backdrop-blur-xl sticky top-0 z-50">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="flex items-center justify-between py-4">
            {/* Logo */}
            <div className="flex items-center gap-8">
              <Link to="/" className="flex items-center space-x-2">
                <motion.div
                  whileHover={{ rotate: 360 }}
                  transition={{ duration: 0.5 }}
                >
                  <FileText className="h-8 w-8 text-purple-400" />
                </motion.div>
                <span className="text-xl font-bold gradient-text-premium">
                  SonnetryAI
                </span>
              </Link>
              <nav className="hidden md:flex items-center gap-6">
                <Link to="/dashboard" className="text-gray-300 hover:text-white transition-colors">
                  {t('common.dashboard')}
                </Link>
              </nav>
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-4">
              <LanguageSelector />

              {/* Profile Dropdown */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    className="flex items-center gap-2 text-white hover:text-white hover:bg-white/10"
                  >
                    <div className="h-8 w-8 rounded-full bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center">
                      <User className="h-4 w-4 text-white" />
                    </div>
                    <ChevronDown className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-gray-900/95 backdrop-blur-lg border-gray-700 w-48">
                  <DropdownMenuLabel className="text-white">
                    {t('common.myAccount')}
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-gray-700" />
                  <DropdownMenuItem 
                    onClick={() => navigate('/settings')}
                    className="text-white hover:text-white hover:bg-white/10 cursor-pointer"
                  >
                    <Settings className="mr-2 h-4 w-4" />
                    {t('common.settings')}
                  </DropdownMenuItem>
                  <DropdownMenuItem 
                    onClick={() => navigate('/help')}
                    className="text-white hover:text-white hover:bg-white/10 cursor-pointer"
                  >
                    <Settings className="mr-2 h-4 w-4" />
                    {t('help.title')}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-gray-700" />
                  <DropdownMenuItem 
                    onClick={() => navigate('/login')}
                    className="text-red-400 hover:text-red-300 hover:bg-red-500/10"
                  >
                    <LogOut className="mr-2 h-4 w-4" />
                    {t('common.logout')}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-7xl px-6 lg:px-8 py-8">
        {/* Back Button */}
        <Button
          onClick={() => navigate('/dashboard')}
          variant="ghost"
          className="mb-8 text-gray-300 hover:text-white hover:bg-white/10"
        >
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t('profile.backToDashboard')}
        </Button>

        <div className="grid gap-8 lg:grid-cols-3">
          {/* Profile Info */}
          <div className="lg:col-span-1">
            <Card className="bg-white/[0.03] border-white/[0.08] p-6">
              <div className="text-center">
                {/* Avatar */}
                <div className="relative inline-block mb-4">
                  <div className="h-32 w-32 rounded-full bg-gradient-to-br from-purple-500 to-indigo-500 flex items-center justify-center">
                    <User className="h-16 w-16 text-white" />
                  </div>
                  {isEditing && (
                    <Button
                      size="sm"
                      className="absolute bottom-0 right-0 rounded-full h-10 w-10 p-0 bg-purple-500 hover:bg-purple-600"
                    >
                      <Camera className="h-4 w-4" />
                    </Button>
                  )}
                </div>

                {/* Name and Bio */}
                {isEditing ? (
                  <div className="space-y-4 text-left">
                    <div>
                      <Label htmlFor="displayName" className="text-gray-300">
                        {t('profile.displayName')}
                      </Label>
                      <Input
                        id="displayName"
                        value={editedProfile.displayName}
                        onChange={(e) => setEditedProfile({ ...editedProfile, displayName: e.target.value })}
                        className="mt-1 bg-white/[0.03] border-white/[0.08] text-white"
                      />
                    </div>
                    <div>
                      <Label htmlFor="bio" className="text-gray-300">
                        {t('profile.bio')}
                      </Label>
                      <Textarea
                        id="bio"
                        value={editedProfile.bio}
                        onChange={(e) => setEditedProfile({ ...editedProfile, bio: e.target.value })}
                        className="mt-1 bg-white/[0.03] border-white/[0.08] text-white"
                        rows={3}
                      />
                    </div>
                  </div>
                ) : (
                  <>
                    <h2 className="text-2xl font-bold text-white mb-2">
                      {profile.displayName}
                    </h2>
                    <p className="text-gray-400 mb-4">
                      {profile.bio}
                    </p>
                  </>
                )}

                {/* Profile Details */}
                <div className="space-y-3 text-left mt-6">
                  <div className="flex items-center gap-3 text-gray-300">
                    <Mail className="h-4 w-4 text-gray-500" />
                    <span className="text-sm">{profile.email}</span>
                  </div>
                  <div className="flex items-center gap-3 text-gray-300">
                    <Calendar className="h-4 w-4 text-gray-500" />
                    <span className="text-sm">
                      {t('profile.memberSince', { date: new Date(profile.memberSince).toLocaleDateString() })}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-gray-300">
                    <Award className="h-4 w-4 text-gray-500" />
                    <span className="text-sm">{t('profile.proPlan')}</span>
                  </div>
                </div>

                {/* Edit/Save Buttons */}
                <div className="mt-6">
                  {isEditing ? (
                    <div className="flex gap-2">
                      <Button
                        onClick={handleSave}
                        className="flex-1 btn-premium text-white"
                      >
                        {t('profile.saveChanges')}
                      </Button>
                      <Button
                        onClick={handleCancel}
                        variant="outline"
                        className="flex-1 border-gray-500 text-white hover:text-white hover:bg-white/10"
                      >
                        {t('common.cancel')}
                      </Button>
                    </div>
                  ) : (
                    <Button
                      onClick={() => setIsEditing(true)}
                      variant="outline"
                      className="w-full border-purple-500 text-purple-300 hover:bg-purple-500/10"
                    >
                      {t('profile.editProfile')}
                    </Button>
                  )}
                </div>
              </div>
            </Card>
          </div>

          {/* Stats and Achievements */}
          <div className="lg:col-span-2 space-y-8">
            {/* Writing Stats */}
            <div>
              <h3 className="text-xl font-semibold text-white mb-4">
                {t('profile.writingStats')}
              </h3>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <StatCard
                  icon={<PenTool className="h-6 w-6" />}
                  label={t('profile.stats.totalWords')}
                  value="234,567"
                  trend="12,345"
                />
                <StatCard
                  icon={<TrendingUp className="h-6 w-6" />}
                  label={t('profile.stats.dailyAverage')}
                  value="1,234"
                />
                <StatCard
                  icon={<Clock className="h-6 w-6" />}
                  label={t('profile.stats.writingStreak')}
                  value="15 days"
                />
                <StatCard
                  icon={<BookOpen className="h-6 w-6" />}
                  label={t('profile.stats.projects')}
                  value="8"
                />
              </div>
            </div>

            {/* Achievements */}
            <div>
              <h3 className="text-xl font-semibold text-white mb-4">
                {t('profile.achievements')}
              </h3>
              <div className="grid grid-cols-3 lg:grid-cols-4 gap-4">
                <AchievementBadge
                  icon="🏆"
                  title={t('profile.badges.novelist')}
                  description={t('profile.badges.novelistDesc')}
                />
                <AchievementBadge
                  icon="⚡"
                  title={t('profile.badges.speedWriter')}
                  description={t('profile.badges.speedWriterDesc')}
                />
                <AchievementBadge
                  icon="🔥"
                  title={t('profile.badges.onFire')}
                  description={t('profile.badges.onFireDesc')}
                />
                <AchievementBadge
                  icon="🌟"
                  title={t('profile.badges.earlyAdopter')}
                  description={t('profile.badges.earlyAdopterDesc')}
                />
                <AchievementBadge
                  icon="📚"
                  title={t('profile.badges.prolific')}
                  description={t('profile.badges.prolificDesc')}
                  unlocked={false}
                />
                <AchievementBadge
                  icon="🎯"
                  title={t('profile.badges.goalCrusher')}
                  description={t('profile.badges.goalCrusherDesc')}
                  unlocked={false}
                />
              </div>
            </div>

            {/* Export Options */}
            <Card className="bg-white/[0.03] border-white/[0.08]">
              <CardHeader>
                <CardTitle className="text-white">{t('profile.exportData')}</CardTitle>
                <CardDescription className="text-gray-400">
                  {t('profile.exportDataDesc')}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <Button
                    variant="outline"
                    className="w-full justify-start border-white/[0.08] text-white hover:text-white hover:bg-white/[0.05]"
                  >
                    <Download className="mr-2 h-4 w-4" />
                    {t('profile.exportProjects')}
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start border-white/[0.08] text-white hover:text-white hover:bg-white/[0.05]"
                  >
                    <Shield className="mr-2 h-4 w-4" />
                    {t('profile.exportAuthorship')}
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start border-white/[0.08] text-white hover:text-white hover:bg-white/[0.05]"
                  >
                    <Zap className="mr-2 h-4 w-4" />
                    {t('profile.exportStats')}
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}