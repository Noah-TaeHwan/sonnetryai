import { HeroSection } from "./HeroSection";
import { ValuePropositions } from "./ValuePropositions";
import { DemoAnimation } from "./DemoAnimation";

export function MarketingContent() {
  return (
    <div className="flex flex-col gap-8 md:gap-12">
      <HeroSection />
      <ValuePropositions />
      <DemoAnimation />
    </div>
  );
}