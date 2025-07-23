import { useState } from 'react';
import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { 
  FileText,
  Users,
  MapPin,
  Clock,
  PenTool,
  Edit3,
  Trash2,
  Plus,
  ChevronLeft,
  ChevronRight,
  Lightbulb
} from 'lucide-react';
import { Button } from '~/components/ui/button';
import { Input } from '~/components/ui/input';
import { Badge } from '~/components/ui/badge';
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "~/components/ui/tabs";

interface ReviewTabsProps {
  analysisResult: any;
  onComplete: (editedData: any) => void;
  onBack: () => void;
}

export function ReviewTabs({ analysisResult, onComplete, onBack }: ReviewTabsProps) {
  const { t } = useTranslation();
  const [editedData, setEditedData] = useState(analysisResult);
  const [activeTab, setActiveTab] = useState('overview');
  const [editingItems, setEditingItems] = useState<Record<string, boolean>>({});

  const handleEdit = (category: string, index: number, field: string, value: any) => {
    setEditedData((prev: any) => ({
      ...prev,
      [category]: prev[category].map((item: any, i: number) => 
        i === index ? { ...item, [field]: value } : item
      )
    }));
  };

  const handleDelete = (category: string, index: number) => {
    setEditedData((prev: any) => ({
      ...prev,
      [category]: prev[category].filter((_: any, i: number) => i !== index)
    }));
  };

  const handleAdd = (category: string, newItem: any) => {
    setEditedData((prev: any) => ({
      ...prev,
      [category]: [...(prev[category] || []), newItem]
    }));
  };

  const toggleEdit = (itemId: string) => {
    setEditingItems(prev => ({
      ...prev,
      [itemId]: !prev[itemId]
    }));
  };

  const handleComplete = () => {
    onComplete(editedData);
  };

  const tabs = [
    { id: 'overview', label: t('import.review.tabs.overview'), icon: <FileText className="w-4 h-4" /> },
    { id: 'characters', label: t('import.review.tabs.characters'), icon: <Users className="w-4 h-4" /> },
    { id: 'locations', label: t('import.review.tabs.locations'), icon: <MapPin className="w-4 h-4" /> },
    { id: 'timeline', label: t('import.review.tabs.timeline'), icon: <Clock className="w-4 h-4" /> },
    { id: 'style', label: t('import.review.tabs.style'), icon: <PenTool className="w-4 h-4" /> },
  ];

  return (
    <div className="w-full max-w-4xl mx-auto">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-center mb-8"
      >
        <h3 className="text-2xl font-bold text-white mb-2">
          {t('import.review.title')}
        </h3>
        <p className="text-gray-400">
          {t('import.review.description')}
        </p>
      </motion.div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-5 bg-white/[0.03] border border-white/[0.08]">
          {tabs.map((tab) => (
            <TabsTrigger
              key={tab.id}
              value={tab.id}
              className="data-[state=active]:bg-white/[0.08] data-[state=active]:text-white"
            >
              <div className="flex items-center gap-2">
                {tab.icon}
                <span className="hidden md:inline">{tab.label}</span>
              </div>
            </TabsTrigger>
          ))}
        </TabsList>

        {/* Overview Tab */}
        <TabsContent value="overview" className="mt-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="bg-white/[0.03] rounded-lg border border-white/[0.08] p-6">
              <h4 className="text-lg font-semibold text-white mb-4">
                {t('import.review.overview.title')}
              </h4>
              
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">{t('import.review.overview.genre')}</span>
                  <div className="flex items-center gap-2">
                    <span className="text-white font-medium">
                      {editedData.genre === 'Fantasy' ? t('import.analysis.mockData.genre.fantasy') :
                       editedData.genre === 'Romance' ? t('import.analysis.mockData.genre.romance') :
                       editedData.genre === 'Mystery' ? t('import.analysis.mockData.genre.mystery') :
                       editedData.genre === 'Thriller' ? t('import.analysis.mockData.genre.thriller') :
                       editedData.genre === 'Sci-Fi' ? t('import.analysis.mockData.genre.scifi') :
                       editedData.genre}
                    </span>
                    <Button size="sm" variant="ghost" className="h-7 w-7 p-0">
                      <Edit3 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-400">{t('import.review.overview.pov')}</span>
                  <span className="text-white">
                    {editedData.pov === '3rd person omniscient' ? t('import.analysis.mockData.pov.thirdPersonOmniscient') :
                     editedData.pov === '3rd person limited' ? t('import.analysis.mockData.pov.thirdPersonLimited') :
                     editedData.pov === '1st person' ? t('import.analysis.mockData.pov.firstPerson') :
                     editedData.pov}
                  </span>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-gray-400">{t('import.review.overview.tense')}</span>
                  <span className="text-white">
                    {editedData.tense === 'Past' ? t('import.analysis.mockData.tense.past') :
                     editedData.tense === 'Present' ? t('import.analysis.mockData.tense.present') :
                     editedData.tense}
                  </span>
                </div>

                <div className="pt-4 border-t border-white/[0.08]">
                  <h5 className="text-white font-medium mb-2">{t('import.review.overview.structure')}</h5>
                  <div className="grid grid-cols-3 gap-4 text-sm">
                    <div>
                      <p className="text-gray-400">{t('import.review.overview.chapters')}</p>
                      <p className="text-white font-medium">{editedData.chapters}</p>
                    </div>
                    <div>
                      <p className="text-gray-400">{t('import.review.overview.words')}</p>
                      <p className="text-white font-medium">{editedData.words.toLocaleString()}</p>
                    </div>
                    <div>
                      <p className="text-gray-400">{t('import.review.overview.avgChapterLength')}</p>
                      <p className="text-white font-medium">{Math.round(editedData.words / editedData.chapters).toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* AI Insight */}
              <div className="mt-6 p-4 bg-purple-500/[0.05] rounded-lg border border-purple-500/[0.10]">
                <div className="flex items-start gap-3">
                  <Lightbulb className="w-5 h-5 text-purple-400 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm text-purple-100/90">
                      {t('import.review.overview.aiInsight')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        </TabsContent>

        {/* Characters Tab */}
        <TabsContent value="characters" className="mt-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {editedData.characters.map((character: any, index: number) => {
              const isEditing = editingItems[`char-${index}`];
              
              return (
                <div
                  key={index}
                  className="bg-white/[0.03] rounded-lg border border-white/[0.08] p-4"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      {isEditing ? (
                        <Input
                          value={character.name}
                          onChange={(e) => handleEdit('characters', index, 'name', e.target.value)}
                          className="mb-2 bg-white/[0.05] border-white/[0.12] text-white"
                        />
                      ) : (
                        <h5 className="text-lg font-semibold text-white mb-1">
                          {character.name}
                        </h5>
                      )}
                      
                      <div className="flex items-center gap-3 text-sm">
                        <Badge 
                          variant={character.type === 'main' ? 'default' : 'secondary'}
                          className={character.type === 'main' ? 'bg-purple-500/20 text-purple-300' : ''}
                        >
                          {character.type === 'main' ? t('import.review.characters.main') : t('import.review.characters.supporting')}
                        </Badge>
                        <span className="text-gray-400">
                          {t('import.review.characters.appearances', { count: character.appearances })}
                        </span>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => toggleEdit(`char-${index}`)}
                        className="h-8 w-8 p-0 text-gray-400 hover:text-white"
                      >
                        <Edit3 className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDelete('characters', index)}
                        className="h-8 w-8 p-0 text-gray-400 hover:text-red-400"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}

            <Button
              variant="outline"
              className="w-full border-dashed border-gray-500 text-white bg-gray-900 hover:text-white hover:bg-white/10 hover:border-gray-400"
              onClick={() => handleAdd('characters', { name: t('import.review.characters.newCharacter'), type: 'supporting', appearances: 0 })}
            >
              <Plus className="mr-2 h-4 w-4" />
              {t('import.review.characters.addCharacter')}
            </Button>
          </motion.div>
        </TabsContent>

        {/* Locations Tab */}
        <TabsContent value="locations" className="mt-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {editedData.locations.map((location: any, index: number) => (
              <div
                key={index}
                className="bg-white/[0.03] rounded-lg border border-white/[0.08] p-4"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <h5 className="text-lg font-semibold text-white mb-1">
                      {location.name}
                    </h5>
                    <Badge 
                      variant={location.type === 'primary' ? 'default' : 'secondary'}
                      className={location.type === 'primary' ? 'bg-blue-500/20 text-blue-300' : ''}
                    >
                      {location.type === 'primary' ? t('import.review.locations.primary') : t('import.review.locations.secondary')}
                    </Badge>
                  </div>
                  
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 w-8 p-0 text-gray-400 hover:text-white"
                    >
                      <Edit3 className="h-4 w-4" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => handleDelete('locations', index)}
                      className="h-8 w-8 p-0 text-gray-400 hover:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}

            <Button
              variant="outline"
              className="w-full border-dashed border-gray-500 text-white bg-gray-900 hover:text-white hover:bg-white/10 hover:border-gray-400"
              onClick={() => handleAdd('locations', { name: t('import.review.locations.newLocation'), type: 'secondary' })}
            >
              <Plus className="mr-2 h-4 w-4" />
              {t('import.review.locations.addLocation')}
            </Button>
          </motion.div>
        </TabsContent>

        {/* Timeline Tab */}
        <TabsContent value="timeline" className="mt-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/[0.03] rounded-lg border border-white/[0.08] p-6"
          >
            <h4 className="text-lg font-semibold text-white mb-4">
              {t('import.review.timeline.title')}
            </h4>
            <p className="text-gray-400 mb-4">
              {t('import.review.timeline.duration', { 
                duration: editedData.timeline === '3 months' ? t('import.analysis.mockData.duration.months', { count: 3 }) : editedData.timeline 
              })}
            </p>
            <p className="text-sm text-gray-500">
              {t('import.review.timeline.placeholder')}
            </p>
          </motion.div>
        </TabsContent>

        {/* Style Tab */}
        <TabsContent value="style" className="mt-6">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white/[0.03] rounded-lg border border-white/[0.08] p-6"
          >
            <h4 className="text-lg font-semibold text-white mb-4">
              {t('import.review.style.title')}
            </h4>
            <div className="space-y-4">
              <div>
                <h5 className="text-white font-medium mb-2">{t('import.review.style.writingStyle')}</h5>
                <p className="text-gray-400">{t('import.review.style.styleDescription')}</p>
              </div>
              <div className="grid grid-cols-2 gap-4 pt-4 border-t border-white/[0.08]">
                <div>
                  <p className="text-gray-400 text-sm">{t('import.review.style.avgSentenceLength')}</p>
                  <p className="text-white font-medium">{t('import.review.style.avgSentenceLengthValue', { value: 15.3 })}</p>
                </div>
                <div>
                  <p className="text-gray-400 text-sm">{t('import.review.style.readability')}</p>
                  <p className="text-white font-medium">{t('import.review.style.readabilityValue')}</p>
                </div>
              </div>
            </div>
          </motion.div>
        </TabsContent>
      </Tabs>

      {/* Navigation Buttons */}
      <div className="flex items-center justify-between mt-8">
        <Button
          variant="outline"
          onClick={onBack}
          className="border-gray-500 text-white hover:text-white bg-gray-900 hover:bg-white/10 hover:border-gray-400"
        >
          <ChevronLeft className="mr-2 h-4 w-4" />
          {t('import.review.back')}
        </Button>

        <Button
          onClick={handleComplete}
          className="btn-premium text-white"
        >
          {t('import.review.continue')}
          <ChevronRight className="ml-2 h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}