import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog";
import { Button } from "~/components/ui/button";
import { Input } from "~/components/ui/input";
import { Label } from "~/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select";

interface NewChapterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  parts: Array<{ id: string; title: string }>;
  onCreateChapter: (data: {
    title: string;
    partId: string;
  }) => void;
}

export function NewChapterDialog({
  open,
  onOpenChange,
  parts,
  onCreateChapter,
}: NewChapterDialogProps) {
  const { t } = useTranslation();
  const [title, setTitle] = useState("");
  const [selectedPartId, setSelectedPartId] = useState(parts[0]?.id || "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim() && selectedPartId) {
      onCreateChapter({
        title: title.trim(),
        partId: selectedPartId,
      });
      setTitle("");
      onOpenChange(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px] bg-gray-900 border-gray-800">
        <form onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle className="text-white">{t("editor.explorer.newChapter")}</DialogTitle>
            <DialogDescription className="text-gray-400">
              {t("editor.explorer.newChapterDescription")}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="chapter-title" className="text-right text-gray-300">
                {t("editor.explorer.chapterTitle")}
              </Label>
              <Input
                id="chapter-title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={t("editor.explorer.chapterTitlePlaceholder")}
                className="col-span-3 bg-gray-800 border-gray-700 text-white"
                autoFocus
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="part-select" className="text-right text-gray-300">
                {t("editor.explorer.selectPart")}
              </Label>
              <Select value={selectedPartId} onValueChange={setSelectedPartId}>
                <SelectTrigger className="col-span-3 bg-gray-800 border-gray-700 text-white">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-gray-800 border-gray-700">
                  {parts.map((part) => (
                    <SelectItem key={part.id} value={part.id} className="text-white">
                      {t("editor.explorer.part")} {part.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="ghost"
              onClick={() => onOpenChange(false)}
              className="text-gray-400 hover:text-white"
            >
              {t("common.cancel")}
            </Button>
            <Button
              type="submit"
              disabled={!title.trim() || !selectedPartId}
              className="btn-premium"
            >
              {t("common.create")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}