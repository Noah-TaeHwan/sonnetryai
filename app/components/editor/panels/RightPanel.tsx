import { AIChat } from "../AIChat";

interface RightPanelProps {
  projectId: string;
}

export function RightPanel({ projectId }: RightPanelProps) {
  return <AIChat projectId={projectId} />;
}