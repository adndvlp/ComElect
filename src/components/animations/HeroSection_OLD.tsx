"use client";

import { useRef } from "react";
import Link from "next/link";
import { useGSAP } from "@gsap/react";
import gsap from "gsap";
import { ShoppingBag, Sparkles, ArrowDown, ArrowRight } from "lucide-react";

export function HeroSection() {
  const heroRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);
  const subtitleRef = useRef<HTMLParagraphElement>(null);
  const ctaRef = useRef<HTMLDivElement>(null);
  const backgroundRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const floatingRef = useRef<HTMLDivElement>(null);

  useGSAP(() => {
    const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

    // Animate background - more subtle
    tl.from(backgroundRef.current, {
      scale: 1.05,
      opacity: 0,
      duration: 2,
      ease: "power2.out",
    });

    // Animate title - word by word instead of char by char
    tl.from(
      titleRef.current?.querySelectorAll(".word") || [],
      {
        y: 60,
        opacity: 0,
        rotationX: -15,
        transformOrigin: "50% 100%",
        stagger: 0.1,
        duration: 1.4,
        ease: "power4.out",
      },
      "-=1.6",
    );

    // Animate subtitle
    tl.from(
      subtitleRef.current,
      {
        y: 30,
        opacity: 0,
        duration: 1.2,
      },
      "-=0.8",
    );
    tl.from(
      ctaRef.current,
      {
        y: 30,
        opacity: 0,
        duration: 0.6,
      },
      "-=0.4",
    );

    // Continuous floating animation for background elements
    gsap.to(".floating-element", {
      y: -20,
      duration: 2,
      ease: "sine.inOut",
      stagger: 0.2,
      repeat: -1,
      yoyo: true,
    });
  }, []);

  const title = "LOS MEJORES JERSEYS DEL MUNDO";
  const titleChars = title.split("").map((char, i) => (
    <span key={i} className="char inline-block">
      {char === " " ? "\u00A0" : char}
    </span>
  ));

  return (
    <div
      ref={heroRef}
      className="relative min-h-screen flex items-center justify-center overflow-hidden"
    >
      {/* Animated Background */}
      <div
        ref={backgroundRef}
        className="absolute inset-0 bg-gradient-to-br from-brand-red-dark/20 via-brand-black to-brand-black-soft"
      >
        {/* Floating Elements */}
        <div className="floating-element absolute top-20 left-10 w-64 h-64 bg-brand-red-vibrant/10 rounded-full blur-3xl" />
        <div className="floating-element absolute bottom-20 right-10 w-96 h-96 bg-brand-red-vibrant/5 rounded-full blur-3xl" />
        <div className="floating-element absolute top-1/2 left-1/2 w-80 h-80 bg-brand-red-vibrant/10 rounded-full blur-3xl -translate-x-1/2 -translate-y-1/2" />
      </div>

      {/* Grid Pattern Overlay */}
      <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" />

      {/* Content */}
      <div className="relative z-10 container mx-auto px-4 lg:px-8 text-center">
        <div className="max-w-5xl mx-auto">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-brand-red-vibrant/10 border border-brand-red-vibrant/20 rounded-full px-4 py-2 mb-8">
            <Sparkles className="w-4 h-4 text-brand-red-vibrant" />
            <span className="text-brand-red-vibrant text-sm font-medium">
              Nuevos productos cada semana
            </span>
          </div>

          {/* Title */}
          <h1
            ref={titleRef}
            className="text-5xl md:text-7xl lg:text-8xl font-black text-white mb-6 leading-tight"
            style={{ perspective: "1000px" }}
          >
            {titleChars}
          </h1>

          {/* Subtitle */}
          <p
            ref={subtitleRef}
            className="text-xl md:text-2xl text-gray-medium mb-12 max-w-2xl mx-auto"
          >
            Camisetas de fútbol{" "}
            <span className="text-brand-red-vibrant font-semibold">
              premium
            </span>
            , ediciones limitadas y retro. Autenticidad garantizada.
          </p>

          {/* CTAs */}
          <div
            ref={ctaRef}
            className="flex flex-col sm:flex-row gap-4 justify-center"
          >
            <Link
              href="/productos"
              className="group relative inline-flex items-center justify-center gap-2 bg-brand-red-vibrant hover:bg-brand-red-dark text-white font-bold px-8 py-4 rounded-lg transition-all hover:scale-105 shadow-lg shadow-brand-red-vibrant/20"
            >
              <span>Ver Catálogo</span>
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>

            <Link
              href="/categorias"
              className="inline-flex items-center justify-center gap-2 bg-transparent border-2 border-white hover:bg-white hover:text-brand-black text-white font-bold px-8 py-4 rounded-lg transition-all"
            >
              <span>Explorar Categorías</span>
            </Link>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-8 mt-20 pt-12 border-t border-gray-dark max-w-3xl mx-auto">
            <div>
              <div className="text-3xl md:text-4xl font-bold text-brand-red-vibrant mb-2">
                500+
              </div>
              <div className="text-gray-medium text-sm md:text-base">
                Productos
              </div>
            </div>
            <div>
              <div className="text-3xl md:text-4xl font-bold text-brand-red-vibrant mb-2">
                50+
              </div>
              <div className="text-gray-medium text-sm md:text-base">
                Equipos
              </div>
            </div>
            <div>
              <div className="text-3xl md:text-4xl font-bold text-brand-red-vibrant mb-2">
                100%
              </div>
              <div className="text-gray-medium text-sm md:text-base">
                Auténtico
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Scroll Indicator */}
      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 animate-bounce">
        <div className="w-6 h-10 border-2 border-white/30 rounded-full p-1">
          <div className="w-1 h-3 bg-brand-red-vibrant rounded-full mx-auto animate-pulse" />
        </div>
      </div>
    </div>
  );
}
