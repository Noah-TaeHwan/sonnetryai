import { useState } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { motion } from "framer-motion";
import { 
  Edit3, 
  Copy, 
  Trash2,
  BookOpen,
  Calendar,
  TrendingUp
} from "lucide-react";
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from "~/components/ui/table";
import { Button } from "~/components/ui/button";
import { Badge } from "~/components/ui/badge";
import { Progress } from "~/components/ui/progress";

interface Project {
  id: string;
  title: string;
  project_type: string;
  genre: string;
  current_word_count: number;
  target_word_count: number;
  status?: string;
  updated_at: string;
}

interface ProjectTableProps {
  projects: Project[];
  onEdit: (project: Project) => void;
  onDuplicate: (project: Project) => void;
  onDelete: (project: Project) => void;
}

type SortField = 'title' | 'project_type' | 'genre' | 'current_word_count' | 'updated_at';
type SortDirection = 'asc' | 'desc';

export function ProjectTable({ projects, onEdit, onDuplicate, onDelete }: ProjectTableProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  
  const [sortField, setSortField] = useState<SortField>('updated_at');
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc');

  const formatRelativeTime = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(hours / 24);
    
    if (days > 0) {
      return t('common.daysAgo', { count: days });
    } else if (hours > 0) {
      return t('common.hoursAgo', { count: hours });
    } else {
      return t('common.justNow');
    }
  };

  const getProjectTypeDisplayName = (type: string) => {
    const typeMap: Record<string, string> = {
      'novel': t('projectTypes.novel'),
      'short_story': t('projectTypes.shortStory'),
      'serial': t('projectTypes.serialNovel'),
      'screenplay': t('projectTypes.screenplay'),
      'poetry': t('projectTypes.poetry')
    };
    return typeMap[type] || type;
  };

  const getGenreDisplayName = (genre: string) => {
    const genreMap: Record<string, string> = {
      'fantasy': t('genres.fantasy'),
      'romance': t('genres.romance'),
      'action': t('genres.action'),
      'adventure': t('genres.adventure'),
      'mystery': t('genres.mystery'),
      'thriller': t('genres.thriller'),
      'sci_fi': t('genres.scifi'),
      'horror': t('genres.horror'),
      'comedy': t('genres.comedy'),
      'drama': t('genres.drama'),
      'slice_of_life': t('genres.sliceOfLife'),
      'historical': t('genres.historical'),
      'contemporary': t('genres.contemporary'),
      'young_adult': t('genres.youngAdult'),
      'literary': t('genres.literary'),
      'other': t('genres.other')
    };
    return genreMap[genre] || genre;
  };

  const getStatusBadge = (project: Project) => {
    const progressPercentage = project.target_word_count 
      ? (project.current_word_count / project.target_word_count) * 100 
      : 0;

    if (progressPercentage >= 100) {
      return <Badge variant="outline" className="bg-green-500/15 text-green-400 border-green-500/30">{t('dashboard.table.status.completed')}</Badge>;
    } else if (progressPercentage >= 50) {
      return <Badge variant="outline" className="bg-blue-500/15 text-blue-400 border-blue-500/30">{t('dashboard.table.status.inProgress')}</Badge>;
    } else {
      return <Badge variant="outline" className="bg-gray-500/15 text-gray-400 border-gray-500/30">{t('dashboard.table.status.draft')}</Badge>;
    }
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const sortedProjects = [...projects].sort((a, b) => {
    let aValue: any = a[sortField];
    let bValue: any = b[sortField];

    if (sortField === 'updated_at') {
      aValue = new Date(aValue).getTime();
      bValue = new Date(bValue).getTime();
    }

    if (typeof aValue === 'string') {
      aValue = aValue.toLowerCase();
      bValue = bValue.toLowerCase();
    }

    if (sortDirection === 'asc') {
      return aValue > bValue ? 1 : -1;
    } else {
      return aValue < bValue ? 1 : -1;
    }
  });

  const getSortedIcon = (field: SortField) => {
    if (sortField !== field) return false;
    return sortDirection;
  };

  return (
    <div className="bg-white/[0.02] backdrop-blur-xl rounded-xl border border-white/[0.08] overflow-hidden">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead 
              sortable 
              sorted={getSortedIcon('title')}
              onSort={() => handleSort('title')}
              className="w-[33%]"
            >
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-purple-400" />
                {t('dashboard.table.headers.title')}
              </div>
            </TableHead>
            <TableHead 
              sortable 
              sorted={getSortedIcon('project_type')}
              onSort={() => handleSort('project_type')}
              className="w-[12%]"
            >
              {t('dashboard.table.headers.type')}
            </TableHead>
            <TableHead 
              sortable 
              sorted={getSortedIcon('genre')}
              onSort={() => handleSort('genre')}
              className="w-[10%]"
            >
              {t('dashboard.table.headers.genre')}
            </TableHead>
            <TableHead className="w-[10%]">
              {t('dashboard.table.headers.status')}
            </TableHead>
            <TableHead 
              sortable 
              sorted={getSortedIcon('current_word_count')}
              onSort={() => handleSort('current_word_count')}
              className="w-[18%]"
            >
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-purple-400" />
                {t('dashboard.table.headers.progress')}
              </div>
            </TableHead>
            <TableHead 
              sortable 
              sorted={getSortedIcon('updated_at')}
              onSort={() => handleSort('updated_at')}
              className="w-[14%]"
            >
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-purple-400" />
                {t('dashboard.table.headers.lastModified')}
              </div>
            </TableHead>
            <TableHead className="w-[3%]">{t('dashboard.table.headers.actions')}</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedProjects.map((project) => {
            const progressPercentage = project.target_word_count 
              ? Math.min((project.current_word_count / project.target_word_count) * 100, 100)
              : 0;

            return (
              <motion.tr
                key={project.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="cursor-pointer group"
                onClick={() => navigate(`/editor/${project.id}`)}
              >
                <TableCell className="font-medium">
                  <div className="max-w-[300px] truncate" title={project.title}>
                    {project.title}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="secondary" className="bg-purple-500/15 text-purple-300 border-purple-500/30">
                    {getProjectTypeDisplayName(project.project_type)}
                  </Badge>
                </TableCell>
                <TableCell>
                  <span className="text-gray-300">
                    {getGenreDisplayName(project.genre)}
                  </span>
                </TableCell>
                <TableCell>
                  {getStatusBadge(project)}
                </TableCell>
                <TableCell>
                  <div className="space-y-1">
                    <div className="font-medium text-gray-200">
                      {(project.current_word_count || 0).toLocaleString()}{t('dashboard.table.progress.characters')}
                    </div>
                    <div className="text-sm text-gray-400">
                      {t('dashboard.table.progress.approximately')} {Math.ceil((project.current_word_count || 0) / 900)}{t('dashboard.table.progress.pages')}
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <span className="text-gray-400">
                    {formatRelativeTime(new Date(project.updated_at))}
                  </span>
                </TableCell>
                <TableCell>
                  <div
                    className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <Button
                      variant="ghost"
                      size="sm"
                      title={t('common.edit')}
                      className="h-7 w-7 p-0 text-gray-400 hover:text-blue-400 hover:bg-blue-500/10"
                      onClick={(e) => {
                        e.stopPropagation();
                        onEdit(project);
                      }}
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      title={t('common.duplicate')}
                      className="h-7 w-7 p-0 text-gray-400 hover:text-green-400 hover:bg-green-500/10"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDuplicate(project);
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      title={t('common.delete')}
                      className="h-7 w-7 p-0 text-gray-400 hover:text-red-400 hover:bg-red-500/10"
                      onClick={(e) => {
                        e.stopPropagation();
                        onDelete(project);
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </TableCell>
              </motion.tr>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}