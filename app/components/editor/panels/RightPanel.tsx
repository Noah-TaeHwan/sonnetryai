import { AIChat } from "../AIChat";
import { useUserSettings } from "~/hooks/useUserSettings";

interface RightPanelProps {
  projectId: string;
}

export function RightPanel({ projectId }: RightPanelProps) {
  const { aiSettings } = useUserSettings();
  
  return (
    <AIChat 
      projectId={projectId} 
      enabled={aiSettings.aiChatEnabled}
    />
  );
}