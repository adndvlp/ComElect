"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import styles from "./Hero.module.css";

gsap.registerPlugin(ScrollTrigger);

export default function Hero() {
  const heroRef = useRef<HTMLElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // Animación de entrada
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      tl.from(titleRef.current, {
        y: 100,
        opacity: 0,
        duration: 1.2,
        delay: 0.3,
        clearProps: "all",
      })
        .from(
          subtitleRef.current,
          {
            y: 50,
            opacity: 0,
            duration: 1,
            clearProps: "all",
          },
          "-=0.6",
        )
        .from(
          ctaRef.current,
          {
            y: 30,
            opacity: 0,
            duration: 0.8,
            clearProps: "all",
          },
          "-=0.4",
        );

      // Parallax en scroll
      gsap.to(heroRef.current, {
        scrollTrigger: {
          trigger: heroRef.current,
          start: "top top",
          end: "bottom top",
          scrub: 1,
        },
        opacity: 0.3,
        y: 200,
      });
    }, heroRef);

    return () => ctx.revert();
  }, []);

  return (
    <section ref={heroRef} className={styles.hero}>
      <div className={styles.heroContent}>
        <h1 ref={titleRef} className={styles.title}>
          <span className={styles.titleLine}>RESTAURAMOS</span>
          <span className={styles.titleLine}>
            TU <span className={styles.highlight}>PASIÓN</span>
          </span>
          <span className={styles.titleLine}>CON GLORIA</span>
        </h1>

        <p ref={subtitleRef} className={styles.subtitle}>
          Expertos en restauración de jerseys de fútbol.
          <br />
          Devolvemos la vida a tus piezas más valiosas con autenticidad y
          calidad premium.
        </p>

        <div ref={ctaRef} className={styles.cta}>
          <Link
            href="/productos?restaurados=true"
            className={styles.primaryButton}
          >
            Ver Jerseys Restaurados
            <svg
              className={styles.arrow}
              width="20"
              height="20"
              viewBox="0 0 20 20"
              fill="none"
            >
              <path
                d="M7.5 15L12.5 10L7.5 5"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
              />
            </svg>
          </Link>
          <Link href="/restauracion" className={styles.secondaryButton}>
            Servicio de Restauración
          </Link>
        </div>
      </div>

      <div className={styles.heroBackground}>
        <div className={styles.gradientOrb}></div>
        <div className={styles.gridPattern}></div>
        <div className={styles.lightBeams}></div>
        <div className={styles.floatingShapes}></div>
      </div>

      <div className={styles.scrollIndicator}>
        <div className={styles.mouse}>
          <div className={styles.wheel}></div>
        </div>
        <span className={styles.scrollText}>Scroll</span>
      </div>
    </section>
  );
}
