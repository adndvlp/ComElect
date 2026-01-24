"use client";

import { useRef, type ReactNode } from "react";
import { gsap, useGSAP } from "@/src/lib/gsap";

interface FadeInSectionProps {
  children: ReactNode;
  delay?: number;
}

export function FadeInSection({ children, delay = 0 }: FadeInSectionProps) {
  const sectionRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    if (!sectionRef.current) return;

    gsap.fromTo(
      sectionRef.current,
      {
        opacity: 0,
        y: 50,
      },
      {
        opacity: 1,
        y: 0,
        duration: 0.8,
        delay,
        ease: "power2.out",
        clearProps: "all",
      },
    );
  }, [delay]);

  return <div ref={sectionRef}>{children}</div>;
}
