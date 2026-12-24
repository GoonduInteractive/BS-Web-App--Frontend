"use client";

import { PanelTab } from "@/components/ui/PanelTab";
import { TabSlider } from "@/components/ui/TabSlider";
import { cn } from "@/lib/utils/cn";

export function PanelTabs<K extends string>({
  name,
  label,
  tabs,
  active,
  onChange,
  className,
}: {
  name: string;
  label: string;
  tabs: readonly { key: K; label: string; disabled?: boolean }[];
  active: K;
  onChange: (key: K) => void;
  className?: string;
}) {
  return (
    <div role="tablist" aria-label={label} className={cn("relative flex", className)}>
      {tabs.map((tab) => (
        <PanelTab
          key={tab.key}
          id={`${name}-tab-${tab.key}`}
          panelId={`${name}-panel-${tab.key}`}
          label={tab.label}
          active={active === tab.key}
          disabled={tab.disabled}
          onSelect={() => onChange(tab.key)}
          indicator={false}
        />
      ))}
      <TabSlider activeId={`${name}-tab-${active}`} />
    </div>
  );
}
