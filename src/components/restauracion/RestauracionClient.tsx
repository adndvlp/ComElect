"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import { GiSewingNeedle } from "react-icons/gi";
import { IoSparkles } from "react-icons/io5";
import { MdBrush } from "react-icons/md";
import { FaTools } from "react-icons/fa";
import { AiFillStar } from "react-icons/ai";
import { RiShieldCheckFill } from "react-icons/ri";
import { useAuth } from "@/src/hooks/useAuth";
import styles from "./RestauracionClient.module.css";

gsap.registerPlugin(ScrollTrigger);

interface Media {
  id: string;
  url: string;
  alt?: string;
}

interface TransformationItem {
  beforeImage: Media;
  afterImage: Media;
  title?: string;
  description?: string;
  id: string;
}

interface RestauracionData {
  transformationGallery?: TransformationItem[];
}

interface RestauracionClientProps {
  restauracionData: RestauracionData | null;
}

export default function RestauracionClient({
  restauracionData,
}: RestauracionClientProps) {
  const router = useRouter();
  const { user } = useAuth();
  const containerRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const processRef = useRef<HTMLDivElement>(null);
  const galleryRef = useRef<HTMLDivElement>(null);
  const formRef = useRef<HTMLDivElement>(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [formData, setFormData] = useState({
    name: user?.firstName || "",
    email: user?.email || "",
    phone: "",
    jerseyTeam: "",
    jerseyYear: "",
    condition: "",
    serviceType: "",
    description: "",
  });

  // Update form when user loads
  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        name: user.firstName || "",
        email: user.email || "",
      }));
    }
  }, [user]);

  // GSAP Animations
  useEffect(() => {
    const ctx = gsap.context(() => {
      // Hero Animation
      const heroTitle = heroRef.current?.querySelector(`.${styles.heroTitle}`);
      if (heroTitle) {
        gsap.from(heroTitle, {
          y: 100,
          opacity: 0,
          duration: 1,
          ease: "power4.out",
          clearProps: "all",
        });
      }

      const heroSubtitle = heroRef.current?.querySelector(
        `.${styles.heroSubtitle}`,
      );
      if (heroSubtitle) {
        gsap.from(heroSubtitle, {
          y: 80,
          opacity: 0,
          duration: 1,
          delay: 0.2,
          ease: "power4.out",
          clearProps: "all",
        });
      }

      const heroCTA = heroRef.current?.querySelector(`.${styles.heroCTA}`);
      if (heroCTA) {
        gsap.from(heroCTA, {
          y: 60,
          opacity: 0,
          duration: 1,
          delay: 0.4,
          ease: "power4.out",
          clearProps: "all",
        });
      }

      // Process Steps Animation
      const steps = processRef.current?.querySelectorAll(`.${styles.step}`);
      if (steps) {
        gsap.fromTo(
          steps,
          {
            y: 100,
            opacity: 0,
            scale: 0.8,
          },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.8,
            stagger: 0.2,
            ease: "power3.out",
            scrollTrigger: {
              trigger: processRef.current,
              start: "top 70%",
            },
            clearProps: "all",
          },
        );
      }

      // Gallery Items Animation - solo si hay items
      const galleryItems = galleryRef.current?.querySelectorAll(
        `.${styles.galleryItem}`,
      );
      if (galleryItems && galleryItems.length > 0) {
        gsap.fromTo(
          galleryItems,
          {
            scale: 0.8,
            opacity: 0,
          },
          {
            scale: 1,
            opacity: 1,
            duration: 0.8,
            stagger: 0.15,
            ease: "power3.out",
            scrollTrigger: {
              trigger: galleryRef.current,
              start: "top 70%",
            },
            clearProps: "all",
          },
        );
      }

      // Form Animation
      const formElement = formRef.current;
      if (formElement) {
        gsap.from(formElement, {
          y: 100,
          opacity: 0,
          duration: 1,
          ease: "power4.out",
          scrollTrigger: {
            trigger: formElement,
            start: "top 70%",
          },
          clearProps: "all",
        });
      }
    }, containerRef);

    return () => ctx.revert();
  }, [restauracionData?.transformationGallery]);

  const handleInputChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >,
  ) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/orders/restoration/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...formData,
          customerEmail: formData.email,
        }),
      });

      const data = await response.json();

      if (response.ok && data.success) {
        setShowSuccess(true);

        // Reset form
        setFormData({
          name: user?.firstName || "",
          email: user?.email || "",
          phone: "",
          jerseyTeam: "",
          jerseyYear: "",
          condition: "",
          serviceType: "",
          description: "",
        });

        // Redirect after 2 seconds
        setTimeout(() => {
          if (user) {
            router.push("/cuenta");
          } else {
            router.push("/rastrear-pedido");
          }
        }, 2000);
      } else {
        alert(data.message || "Error al enviar la solicitud");
      }
    } catch (error) {
      console.error("Error submitting restoration request:", error);
      alert("Error al enviar la solicitud. Por favor intenta nuevamente.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.container} ref={containerRef}>
      {/* Animated Background */}
      <div className={styles.backgroundOrb1}></div>
      <div className={styles.backgroundOrb2}></div>
      <div className={styles.backgroundOrb3}></div>

      {/* Hero Section */}
      <section className={styles.hero} ref={heroRef}>
        <h1 className={styles.heroTitle}>
          Restauramos Tu Pasión
          <br />
          <span className={styles.highlight}>Con Gloria</span>
        </h1>
        <p className={styles.heroSubtitle}>
          Dale nueva vida a tu jersey favorito con nuestro servicio profesional
          de restauración
        </p>
        <button
          className={styles.heroCTA}
          onClick={() => {
            formRef.current?.scrollIntoView({ behavior: "smooth" });
          }}
        >
          Solicitar Restauración
        </button>
      </section>

      {/* Process Section */}
      <section className={styles.process} ref={processRef}>
        <h2 className={styles.sectionTitle}>Nuestro Proceso</h2>
        <div className={styles.processGrid}>
          <div className={styles.step}>
            <div className={styles.stepNumber}>01</div>
            <div className={styles.stepIcon}>
              <svg
                width="48"
                height="48"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
              </svg>
            </div>
            <h3 className={styles.stepTitle}>Solicitud</h3>
            <p className={styles.stepDescription}>
              Llena el formulario con los detalles de tu jersey y el tipo de
              restauración que necesitas
            </p>
          </div>

          <div className={styles.step}>
            <div className={styles.stepNumber}>02</div>
            <div className={styles.stepIcon}>
              <svg
                width="48"
                height="48"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="12" cy="12" r="3" />
                <path d="M12 1v6M12 17v6M4.22 4.22l4.24 4.24M15.54 15.54l4.24 4.24M1 12h6M17 12h6M4.22 19.78l4.24-4.24M15.54 8.46l4.24-4.24" />
              </svg>
            </div>
            <h3 className={styles.stepTitle}>Evaluación</h3>
            <p className={styles.stepDescription}>
              Nuestros expertos evalúan el estado del jersey y te enviamos un
              presupuesto detallado
            </p>
          </div>

          <div className={styles.step}>
            <div className={styles.stepNumber}>03</div>
            <div className={styles.stepIcon}>
              <svg
                width="48"
                height="48"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M12 2v20M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
              </svg>
            </div>
            <h3 className={styles.stepTitle}>Restauración</h3>
            <p className={styles.stepDescription}>
              Comenzamos el proceso de restauración profesional con técnicas y
              materiales de alta calidad
            </p>
          </div>

          <div className={styles.step}>
            <div className={styles.stepNumber}>04</div>
            <div className={styles.stepIcon}>
              <svg
                width="48"
                height="48"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
                <circle cx="12" cy="7" r="4" />
              </svg>
            </div>
            <h3 className={styles.stepTitle}>Entrega</h3>
            <p className={styles.stepDescription}>
              Recibe tu jersey restaurado como nuevo, listo para lucirlo con
              orgullo
            </p>
          </div>
        </div>
      </section>

      {/* Gallery Section - Solo si hay datos del CMS */}
      {restauracionData?.transformationGallery &&
        restauracionData.transformationGallery.length > 0 && (
          <section className={styles.gallery} ref={galleryRef}>
            <h2 className={styles.sectionTitle}>Antes & Después</h2>
            <p className={styles.sectionSubtitle}>
              Mira la transformación que hacemos con cada jersey
            </p>
            <div className={styles.galleryGrid}>
              {restauracionData.transformationGallery.map((item) => (
                <div key={item.id} className={styles.galleryItem}>
                  <div className={styles.beforeAfter}>
                    <div className={styles.beforeLabel}>ANTES</div>
                    <div className={styles.afterLabel}>DESPUÉS</div>
                  </div>
                  <div className={styles.imageContainer}>
                    <Image
                      src={item.beforeImage.url}
                      alt={
                        item.beforeImage.alt || "Jersey antes de restauración"
                      }
                      fill
                      className={styles.beforeImage}
                      sizes="(max-width: 768px) 50vw, 33vw"
                    />
                    <Image
                      src={item.afterImage.url}
                      alt={
                        item.afterImage.alt || "Jersey después de restauración"
                      }
                      fill
                      className={styles.afterImage}
                      sizes="(max-width: 768px) 50vw, 33vw"
                    />
                  </div>
                  {item.title && (
                    <h3 className={styles.galleryItemTitle}>{item.title}</h3>
                  )}
                  {item.description && (
                    <p className={styles.galleryItemDescription}>
                      {item.description}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </section>
        )}

      {/* Services Section */}
      <section className={styles.services}>
        <h2 className={styles.sectionTitle}>Servicios de Restauración</h2>
        <div className={styles.servicesGrid}>
          <div className={styles.serviceCard}>
            <div className={styles.serviceIcon}>
              <GiSewingNeedle />
            </div>
            <h3 className={styles.serviceTitle}>Reparación de Costuras</h3>
            <p className={styles.serviceDescription}>
              Arreglamos y reforzamos costuras dañadas o desgastadas
            </p>
          </div>

          <div className={styles.serviceCard}>
            <div className={styles.serviceIcon}>
              <IoSparkles />
            </div>
            <h3 className={styles.serviceTitle}>Limpieza Profunda</h3>
            <p className={styles.serviceDescription}>
              Eliminamos manchas difíciles y restauramos el color original
            </p>
          </div>

          <div className={styles.serviceCard}>
            <div className={styles.serviceIcon}>
              <MdBrush />
            </div>
            <h3 className={styles.serviceTitle}>Reimpresión de Logos</h3>
            <p className={styles.serviceDescription}>
              Renovamos logos y números desgastados o despegados
            </p>
          </div>

          <div className={styles.serviceCard}>
            <div className={styles.serviceIcon}>
              <FaTools />
            </div>
            <h3 className={styles.serviceTitle}>Reparación de Telas</h3>
            <p className={styles.serviceDescription}>
              Parcheamos agujeros y reparamos rasgaduras en la tela
            </p>
          </div>

          <div className={styles.serviceCard}>
            <div className={styles.serviceIcon}>
              <AiFillStar />
            </div>
            <h3 className={styles.serviceTitle}>Restauración Completa</h3>
            <p className={styles.serviceDescription}>
              Servicio integral para dejar tu jersey como nuevo
            </p>
          </div>

          <div className={styles.serviceCard}>
            <div className={styles.serviceIcon}>
              <RiShieldCheckFill />
            </div>
            <h3 className={styles.serviceTitle}>Tratamiento Protector</h3>
            <p className={styles.serviceDescription}>
              Aplicamos protección para prolongar la vida útil del jersey
            </p>
          </div>
        </div>
      </section>

      {/* Form Section */}
      <section className={styles.formSection} ref={formRef}>
        <h2 className={styles.sectionTitle}>Solicita tu Restauración</h2>
        <p className={styles.sectionSubtitle}>
          Completa el formulario y te contactaremos en menos de 24 horas
        </p>

        {showSuccess && (
          <div className={styles.successMessage}>
            ✓ Solicitud enviada exitosamente! Te contactaremos pronto.
          </div>
        )}

        <form className={styles.form} onSubmit={handleSubmit}>
          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label htmlFor="name" className={styles.label}>
                Nombre Completo *
              </label>
              <input
                type="text"
                id="name"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                className={styles.input}
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="email" className={styles.label}>
                Email *
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className={styles.input}
                required
              />
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label htmlFor="phone" className={styles.label}>
                Teléfono *
              </label>
              <input
                type="tel"
                id="phone"
                name="phone"
                value={formData.phone}
                onChange={handleInputChange}
                className={styles.input}
                required
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="jerseyTeam" className={styles.label}>
                Equipo del Jersey *
              </label>
              <input
                type="text"
                id="jerseyTeam"
                name="jerseyTeam"
                value={formData.jerseyTeam}
                onChange={handleInputChange}
                className={styles.input}
                placeholder="Ej: Real Madrid, Barcelona"
                required
              />
            </div>
          </div>

          <div className={styles.formRow}>
            <div className={styles.formGroup}>
              <label htmlFor="jerseyYear" className={styles.label}>
                Año/Temporada
              </label>
              <input
                type="text"
                id="jerseyYear"
                name="jerseyYear"
                value={formData.jerseyYear}
                onChange={handleInputChange}
                className={styles.input}
                placeholder="Ej: 2010, 2015-16"
              />
            </div>

            <div className={styles.formGroup}>
              <label htmlFor="condition" className={styles.label}>
                Estado del Jersey *
              </label>
              <select
                id="condition"
                name="condition"
                value={formData.condition}
                onChange={handleInputChange}
                className={styles.select}
                required
              >
                <option value="">Selecciona...</option>
                <option value="excelente">Excelente</option>
                <option value="bueno">Bueno</option>
                <option value="regular">Regular</option>
                <option value="malo">Malo</option>
              </select>
            </div>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="serviceType" className={styles.label}>
              Tipo de Servicio *
            </label>
            <select
              id="serviceType"
              name="serviceType"
              value={formData.serviceType}
              onChange={handleInputChange}
              className={styles.select}
              required
            >
              <option value="">Selecciona...</option>
              <option value="costuras">Reparación de Costuras</option>
              <option value="limpieza">Limpieza Profunda</option>
              <option value="logos">Reimpresión de Logos</option>
              <option value="telas">Reparación de Telas</option>
              <option value="completa">Restauración Completa</option>
              <option value="protector">Tratamiento Protector</option>
            </select>
          </div>

          <div className={styles.formGroup}>
            <label htmlFor="description" className={styles.label}>
              Descripción del Problema *
            </label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              className={styles.textarea}
              rows={6}
              placeholder="Describe el estado actual de tu jersey y qué tipo de restauración necesitas..."
              required
            />
          </div>

          <button
            type="submit"
            className={styles.submitButton}
            disabled={isSubmitting}
          >
            {isSubmitting ? "Enviando..." : "Enviar Solicitud"}
          </button>
        </form>
      </section>
    </div>
  );
}
