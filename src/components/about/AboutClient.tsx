"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import styles from "./AboutClient.module.css";

let pluginRegistered = false;

export interface AboutData {
  hero: {
    title: string;
    subtitle: string;
    backgroundImage?: any;
  };
  story: {
    title: string;
    content: any;
    image?: any;
  };
  mission: {
    title: string;
    description: string;
    icon: string;
  };
  vision: {
    title: string;
    description: string;
    icon: string;
  };
  values: Array<{
    title: string;
    description: string;
    icon: string;
  }>;
  team?: Array<{
    name: string;
    role: string;
    bio?: string;
    image?: any;
    social?: {
      instagram?: string;
      linkedin?: string;
      twitter?: string;
    };
  }>;
  stats: Array<{
    number: string;
    label: string;
  }>;
  gallery?: Array<{
    image: any;
    caption?: string;
  }>;
  cta: {
    title: string;
    description: string;
    buttonText: string;
    buttonLink: string;
  };
}

interface AboutClientProps {
  data?: AboutData | null;
}

const iconMap: { [key: string]: React.ReactNode } = {
  heart: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z" />
    </svg>
  ),
  eye: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  ),
  shield: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
    </svg>
  ),
  check: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  ),
  fire: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M8.5 14.5A2.5 2.5 0 0011 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 11-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 002.5 2.5z" />
    </svg>
  ),
  users: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" />
      <circle cx="9" cy="7" r="4" />
      <path d="M23 21v-2a4 4 0 00-3-3.87M16 3.13a4 4 0 010 7.75" />
    </svg>
  ),
  tool: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d="M14.7 6.3a1 1 0 000 1.4l1.6 1.6a1 1 0 001.4 0l3.77-3.77a6 6 0 01-7.94 7.94l-6.91 6.91a2.12 2.12 0 01-3-3l6.91-6.91a6 6 0 017.94-7.94l-3.76 3.76z" />
    </svg>
  ),
  award: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="8" r="7" />
      <polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88" />
    </svg>
  ),
};

export default function AboutClient({ data: initialData }: AboutClientProps) {
  const [data, setData] = useState<AboutData | null>(initialData ?? null);
  const heroRef = useRef<HTMLDivElement>(null);
  const storyRef = useRef<HTMLDivElement>(null);
  const valuesRef = useRef<HTMLDivElement>(null);
  const statsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (data) return;
    fetch("/api/globals/about-page?depth=1")
      .then((r) => r.json())
      .then((d) => setData(d))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!pluginRegistered) {
      gsap.registerPlugin(ScrollTrigger);
      pluginRegistered = true;
    }
    const ctx = gsap.context(() => {
      // Hero Animation
      const heroTl = gsap.timeline();
      heroTl
        .from(`.${styles.heroTitle}`, {
          y: 100,
          opacity: 0,
          duration: 1.2,
          ease: "power4.out",
          clearProps: "all",
        })
        .from(
          `.${styles.heroSubtitle}`,
          {
            y: 50,
            opacity: 0,
            duration: 1,
            ease: "power3.out",
            clearProps: "all",
          },
          "-=0.8",
        );

      // Story Section
      ScrollTrigger.create({
        trigger: storyRef.current,
        start: "top 80%",
        onEnter: () => {
          const tl = gsap.timeline();
          tl.from(`.${styles.storyContent}`, {
            x: -100,
            opacity: 0,
            duration: 1,
            ease: "power3.out",
            clearProps: "all",
          });
          tl.from(
            `.${styles.storyImage}`,
            {
              x: 100,
              opacity: 0,
              duration: 1,
              ease: "power3.out",
              clearProps: "all",
            },
            "-=0.8",
          );
        },
      });

      // Values Cards Stagger
      ScrollTrigger.create({
        trigger: valuesRef.current,
        start: "top 70%",
        onEnter: () => {
          gsap.from(`.${styles.valueCard}`, {
            y: 80,
            opacity: 0,
            duration: 0.8,
            stagger: 0.15,
            ease: "back.out(1.7)",
            clearProps: "all",
          });
        },
      });

      // Stats Counter Animation
      ScrollTrigger.create({
        trigger: statsRef.current,
        start: "top 75%",
        onEnter: () => {
          gsap.from(`.${styles.statCard}`, {
            scale: 0.8,
            opacity: 0,
            duration: 0.6,
            stagger: 0.1,
            ease: "back.out(1.7)",
            clearProps: "all",
          });
        },
      });

      // Mission & Vision Parallax (no clearProps en scrub animations)
      gsap.to(`.${styles.missionCard}`, {
        scrollTrigger: {
          trigger: `.${styles.missionVisionSection}`,
          start: "top bottom",
          end: "bottom top",
          scrub: 1,
        },
        y: -50,
      });

      gsap.to(`.${styles.visionCard}`, {
        scrollTrigger: {
          trigger: `.${styles.missionVisionSection}`,
          start: "top bottom",
          end: "bottom top",
          scrub: 1,
        },
        y: 50,
      });
    });

    return () => ctx.revert();
  }, [data]);

  // Parse Lexical content to plain text
  const getTextFromLexical = (content: any): string => {
    if (!content?.root?.children) return "";
    return content.root.children
      .map(
        (node: any) =>
          node.children?.map((child: any) => child.text || "").join("") || "",
      )
      .join("\n");
  };

  return (
    <div className={styles.container}>
      {!data ? (
        <div
          style={{
            minHeight: "60vh",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <p style={{ color: "#aaa", fontSize: "1.2rem" }}>Cargando...</p>
        </div>
      ) : (
        <>
          {/* Hero Section */}
          <section ref={heroRef} className={styles.hero}>
            <div className={styles.heroBackground}>
              {data.hero.backgroundImage?.url && (
                <Image
                  src={data.hero.backgroundImage.url}
                  alt="Hero background"
                  fill
                  className={styles.heroBackgroundImage}
                  priority
                />
              )}
              <div className={styles.heroOverlay}></div>
            </div>
            <div className={styles.heroContent}>
              <h1 className={styles.heroTitle}>{data.hero.title}</h1>
              <p className={styles.heroSubtitle}>{data.hero.subtitle}</p>
            </div>
            <div className={styles.scrollIndicator}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                <polyline points="7 13 12 18 17 13" />
                <polyline points="7 6 12 11 17 6" />
              </svg>
            </div>
          </section>

          {/* Story Section */}
          <section ref={storyRef} className={styles.storySection}>
            <div className={styles.container}>
              <div className={styles.storyGrid}>
                <div className={styles.storyContent}>
                  <h2 className={styles.sectionTitle}>{data.story.title}</h2>
                  <div className={styles.storyText}>
                    {getTextFromLexical(data.story.content)}
                  </div>
                </div>
                {data.story.image?.url && (
                  <div className={styles.storyImage}>
                    <div className={styles.imageWrapper}>
                      <Image
                        src={data.story.image.url}
                        alt="Our story"
                        fill
                        className={styles.image}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Mission & Vision */}
          <section className={styles.missionVisionSection}>
            <div className={styles.containerWide}>
              <div className={styles.missionVisionGrid}>
                <div className={`${styles.card} ${styles.missionCard}`}>
                  <div className={styles.cardIcon}>
                    {iconMap[data.mission.icon] || iconMap.heart}
                  </div>
                  <h3 className={styles.cardTitle}>{data.mission.title}</h3>
                  <p className={styles.cardDescription}>
                    {data.mission.description}
                  </p>
                </div>

                <div className={`${styles.card} ${styles.visionCard}`}>
                  <div className={styles.cardIcon}>
                    {iconMap[data.vision.icon] || iconMap.eye}
                  </div>
                  <h3 className={styles.cardTitle}>{data.vision.title}</h3>
                  <p className={styles.cardDescription}>
                    {data.vision.description}
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Values */}
          <section ref={valuesRef} className={styles.valuesSection}>
            <div className={styles.containerWide}>
              <h2 className={styles.sectionTitleCenter}>Nuestros Valores</h2>
              <div className={styles.valuesGrid}>
                {data.values.map((value, index) => (
                  <div key={index} className={styles.valueCard}>
                    <div className={styles.valueIcon}>
                      {iconMap[value.icon] || iconMap.shield}
                    </div>
                    <h3 className={styles.valueTitle}>{value.title}</h3>
                    <p className={styles.valueDescription}>
                      {value.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Stats */}
          <section ref={statsRef} className={styles.statsSection}>
            <div className={styles.containerWide}>
              <div className={styles.statsGrid}>
                {data.stats.map((stat, index) => (
                  <div key={index} className={styles.statCard}>
                    <div className={styles.statNumber}>{stat.number}</div>
                    <div className={styles.statLabel}>{stat.label}</div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Team Section */}
          {data.team && data.team.length > 0 && (
            <section className={styles.teamSection}>
              <div className={styles.containerWide}>
                <h2 className={styles.sectionTitleCenter}>Nuestro Equipo</h2>
                <div className={styles.teamGrid}>
                  {data.team.map((member, index) => (
                    <div key={index} className={styles.teamCard}>
                      {member.image?.url && (
                        <div className={styles.teamImage}>
                          <Image
                            src={member.image.url}
                            alt={member.name}
                            fill
                            className={styles.image}
                          />
                        </div>
                      )}
                      <div className={styles.teamInfo}>
                        <h3 className={styles.teamName}>{member.name}</h3>
                        <p className={styles.teamRole}>{member.role}</p>
                        {member.bio && (
                          <p className={styles.teamBio}>{member.bio}</p>
                        )}
                        {member.social && (
                          <div className={styles.teamSocial}>
                            {member.social.instagram && (
                              <a
                                href={member.social.instagram}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.socialLink}
                              >
                                <svg
                                  viewBox="0 0 24 24"
                                  fill="currentColor"
                                  width="20"
                                  height="20"
                                >
                                  <rect
                                    x="2"
                                    y="2"
                                    width="20"
                                    height="20"
                                    rx="5"
                                    ry="5"
                                  />
                                  <path d="M16 11.37A4 4 0 1112.63 8 4 4 0 0116 11.37z" />
                                  <line
                                    x1="17.5"
                                    y1="6.5"
                                    x2="17.51"
                                    y2="6.5"
                                  />
                                </svg>
                              </a>
                            )}
                            {member.social.linkedin && (
                              <a
                                href={member.social.linkedin}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.socialLink}
                              >
                                <svg
                                  viewBox="0 0 24 24"
                                  fill="currentColor"
                                  width="20"
                                  height="20"
                                >
                                  <path d="M16 8a6 6 0 016 6v7h-4v-7a2 2 0 00-2-2 2 2 0 00-2 2v7h-4v-7a6 6 0 016-6zM2 9h4v12H2z" />
                                  <circle cx="4" cy="4" r="2" />
                                </svg>
                              </a>
                            )}
                            {member.social.twitter && (
                              <a
                                href={member.social.twitter}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={styles.socialLink}
                              >
                                <svg
                                  viewBox="0 0 24 24"
                                  fill="currentColor"
                                  width="20"
                                  height="20"
                                >
                                  <path d="M23 3a10.9 10.9 0 01-3.14 1.53 4.48 4.48 0 00-7.86 3v1A10.66 10.66 0 013 4s-4 9 5 13a11.64 11.64 0 01-7 2c9 5 20 0 20-11.5a4.5 4.5 0 00-.08-.83A7.72 7.72 0 0023 3z" />
                                </svg>
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Gallery */}
          {data.gallery && data.gallery.length > 0 && (
            <section className={styles.gallerySection}>
              <div className={styles.containerWide}>
                <h2 className={styles.sectionTitleCenter}>Galería</h2>
                <div className={styles.galleryGrid}>
                  {data.gallery.map((item, index) => (
                    <div key={index} className={styles.galleryItem}>
                      <Image
                        src={item.image.url}
                        alt={item.caption || `Gallery image ${index + 1}`}
                        fill
                        className={styles.galleryImage}
                      />
                      {item.caption && (
                        <div className={styles.galleryCaption}>
                          {item.caption}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* CTA Section */}
          <section className={styles.ctaSection}>
            <div className={styles.ctaContent}>
              <h2 className={styles.ctaTitle}>{data.cta.title}</h2>
              <p className={styles.ctaDescription}>{data.cta.description}</p>
              <Link href={data.cta.buttonLink} className={styles.ctaButton}>
                {data.cta.buttonText}
              </Link>
            </div>
          </section>

          {/* Animated Background Orbs */}
          <div className={styles.orb1}></div>
          <div className={styles.orb2}></div>
          <div className={styles.orb3}></div>
        </>
      )}
    </div>
  );
}
