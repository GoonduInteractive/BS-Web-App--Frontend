"use client";

import { useRef, type ElementType, type ReactNode } from "react";

import { useGsapScene } from "@/hooks/useGsapScene";
import { COMPETITION_SCENES, type CompetitionScene } from "@/lib/animation/competition-scenes";

export function Scene({
  scene,
  as: Tag = "div",
  className,
  children,
  ...rest
}: {
  scene: CompetitionScene;
  as?: ElementType;
  className?: string;
  children: ReactNode;
  id?: string;
  "aria-label"?: string;
}) {
  const root = useRef<HTMLElement>(null);
  useGsapScene(root, COMPETITION_SCENES[scene]);

  return (
    <Tag ref={root} className={className} {...rest}>
      {children}
    </Tag>
  );
}
