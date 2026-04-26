"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Image from "next/image";
import { useRouter } from "next/navigation";
import type { Product } from "@/payload-types";
import { useCart } from "@/src/hooks/useCart";
import playersData from "@/src/data/players.json";
import styles from "./ProductDetail.module.css";

let pluginRegistered = false;

interface ProductDetailProps {
  product: Product;
}

export default function ProductDetail({ product }: ProductDetailProps) {
  const [selectedSize, setSelectedSize] = useState<string>("");
  const [quantity, setQuantity] = useState(1);
  const [selectedImage, setSelectedImage] = useState(0);
  const [showSuccess, setShowSuccess] = useState(false);
  const [personalization, setPersonalization] = useState({
    enabled: false,
    type: "standard" as "standard" | "official",
    name: "",
    number: "",
  });
  const [showPlayerList, setShowPlayerList] = useState(false);
  const [playerSearchInput, setPlayerSearchInput] = useState("");
  const { addItem } = useCart();
  const router = useRouter();

  const imageRef = useRef<HTMLDivElement>(null);
  const infoRef = useRef<HTMLDivElement>(null);
  const priceRef = useRef<HTMLDivElement>(null);
  const descriptionRef = useRef<HTMLDivElement>(null);

  // Procesar imágenes correctamente
  const images =
    product.images && Array.isArray(product.images)
      ? product.images
          .map((item) => {
            if (typeof item === "object" && "image" in item) {
              return typeof item.image === "object" ? item.image : null;
            }
            return null;
          })
          .filter(Boolean)
      : [];

  // Procesar tallas correctamente
  const sizes =
    product.sizes && Array.isArray(product.sizes)
      ? product.sizes
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .map((item: any) =>
            typeof item === "object" && "size" in item ? item.size : null,
          )
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .filter((size: any): size is string => typeof size === "string")
      : [];

  // Extraer texto de la descripción richText de Payload
  const getDescriptionText = (): string => {
    if (!product.description || typeof product.description !== "object") {
      return "Jersey de fútbol restaurado profesionalmente. Cada pieza ha sido cuidadosamente tratada para mantener su autenticidad mientras se mejora su condición.";
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const desc: any = product.description;
    if (desc.root && desc.root.children && Array.isArray(desc.root.children)) {
      return (
        desc.root.children
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          .map((child: any) => {
            if (child.children && Array.isArray(child.children)) {
              return (
                child.children
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  .map((textNode: any) => textNode.text || "")
                  .join("")
              );
            }
            return "";
          })
          .join("\n")
      );
    }

    return "Jersey de fútbol restaurado profesionalmente. Cada pieza ha sido cuidadosamente tratada para mantener su autenticidad mientras se mejora su condición.";
  };

  useEffect(() => {
    if (!pluginRegistered) {
      gsap.registerPlugin(ScrollTrigger);
      pluginRegistered = true;
    }
    const ctx = gsap.context(() => {
      // Animacion de entrada de la imagen
      gsap.from(imageRef.current, {
        opacity: 0,
        scale: 0.95,
        duration: 1,
        ease: "power3.out",
        clearProps: "all",
      });

      // Animación de entrada de la info
      gsap.from(infoRef.current, {
        opacity: 0,
        x: 50,
        duration: 1,
        delay: 0.2,
        ease: "power3.out",
        clearProps: "all",
      });

      // Animación del precio
      gsap.from(priceRef.current, {
        scale: 0.8,
        opacity: 0,
        duration: 0.6,
        delay: 0.4,
        ease: "back.out(1.7)",
        clearProps: "all",
      });

      // Animación de la descripción
      gsap.from(descriptionRef.current, {
        opacity: 0,
        y: 30,
        duration: 0.8,
        delay: 0.5,
        ease: "power2.out",
        clearProps: "all",
      });
    });

    return () => ctx.revert();
  }, []);

  // Cerrar autocomplete al hacer clic fuera
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest(`.${styles.autocompleteWrapper}`)) {
        setShowPlayerList(false);
      }
    };

    if (showPlayerList) {
      document.addEventListener("click", handleClickOutside);
      return () => document.removeEventListener("click", handleClickOutside);
    }
  }, [showPlayerList]);

  const handleAddToCart = async () => {
    // Get first image URL
    const imageUrl = images[0]?.url || "/api/media/file/front.jpeg";

    // Objeto de personalización si está habilitada
    let personalizationData = undefined;

    if (
      personalization.enabled &&
      personalization.name.trim() !== "" &&
      personalization.number.trim() !== ""
    ) {
      const personalizationPrice =
        personalization.type === "standard"
          ? product.personalizationStandardPrice || 0
          : product.personalizationOfficialPrice || 0;

      personalizationData = {
        type: personalization.type,
        name: personalization.name,
        number: personalization.number,
        price: personalizationPrice,
      };
    }

    await addItem(
      {
        id: String(product.id),
        title: product.title,
        price: product.price,
        image:
          typeof imageUrl === "string"
            ? imageUrl
            : "/api/media/file/front.jpeg",
        slug: product.slug,
        stock: product.stock,
        personalization: personalizationData,
      },
      quantity,
    );

    // Show success message
    setShowSuccess(true);
    setTimeout(() => setShowSuccess(false), 3000);

    // Animate success
    if (infoRef.current) {
      gsap.to(infoRef.current, {
        scale: 1.02,
        duration: 0.2,
        yoyo: true,
        repeat: 1,
        ease: "power2.inOut",
      });
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.productGrid}>
        {/* Galería de imágenes */}
        <div className={styles.imageSection} ref={imageRef}>
          <div className={styles.mainImage}>
            {images[selectedImage] && (
              <Image
                src={
                  typeof images[selectedImage].url === "string"
                    ? images[selectedImage].url!
                    : ""
                }
                alt={product.title}
                fill
                className={styles.image}
                priority
              />
            )}
            <div className={styles.imageGlow}></div>
          </div>

          {images.length > 1 && (
            <div className={styles.thumbnails}>
              {images.map((img, index) => (
                <button
                  key={index}
                  className={`${styles.thumbnail} ${selectedImage === index ? styles.activeThumbnail : ""}`}
                  onClick={() => setSelectedImage(index)}
                >
                  {img && (
                    <Image
                      src={typeof img.url === "string" ? img.url : ""}
                      alt={`${product.title} - imagen ${index + 1}`}
                      fill
                      className={styles.thumbnailImage}
                    />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Información del producto */}
        <div className={styles.infoSection} ref={infoRef}>
          <div className={styles.header}>
            <div className={styles.breadcrumb}>
              <span>Inicio</span>
              <span className={styles.separator}>/</span>
              <span>Productos</span>
              <span className={styles.separator}>/</span>
              <span className={styles.current}>{product.title}</span>
            </div>

            {product.isRestored && (
              <span className={styles.badge}>
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M8 0L10 6L16 8L10 10L8 16L6 10L0 8L6 6L8 0Z"
                    fill="currentColor"
                  />
                </svg>
                Restaurado
              </span>
            )}
          </div>

          <h1 className={styles.title}>{product.title}</h1>

          {product.team && <p className={styles.team}>{product.team}</p>}

          <div className={styles.priceSection} ref={priceRef}>
            <div className={styles.price}>
              ${product.price?.toLocaleString()}
            </div>
            {product.compareAtPrice &&
              product.compareAtPrice > product.price && (
                <div className={styles.comparePrice}>
                  ${product.compareAtPrice.toLocaleString()}
                </div>
              )}
          </div>

          {/* Selector de talla */}
          {sizes.length > 0 && (
            <div className={styles.sizeSelector}>
              <label className={styles.selectorLabel}>Talla</label>
              <div className={styles.sizes}>
                {sizes.map((size: string) => (
                  <button
                    key={size}
                    className={`${styles.sizeButton} ${selectedSize === size ? styles.selectedSize : ""}`}
                    onClick={() => setSelectedSize(size)}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>
          )}
          {/* Personalización */}
          {product.allowsPersonalization && (
            <div className={styles.personalizationSection}>
              <div className={styles.personalizationHeader}>
                <label className={styles.selectorLabel}>
                  Personalización
                  {personalization.enabled && (
                    <span className={styles.personalizationPrice}>
                      +$
                      {(personalization.type === "standard"
                        ? product.personalizationStandardPrice || 0
                        : product.personalizationOfficialPrice || 0
                      ).toLocaleString()}
                    </span>
                  )}
                </label>
                <label className={styles.checkboxLabel}>
                  <input
                    type="checkbox"
                    checked={personalization.enabled}
                    onChange={(e) =>
                      setPersonalization({
                        ...personalization,
                        enabled: e.target.checked,
                      })
                    }
                    className={styles.checkbox}
                  />
                  <span>Añadir personalización</span>
                </label>
              </div>

              {personalization.enabled && (
                <div className={styles.personalizationFields}>
                  {/* Selector de tipo - SIEMPRE visible */}
                  <div className={styles.typeSelector}>
                    <label className={styles.selectorLabel}>
                      Tipo de Personalización
                    </label>
                    <div className={styles.typeButtons}>
                      <button
                        type="button"
                        className={`${styles.typeButton} ${personalization.type === "standard" ? styles.selectedType : ""}`}
                        onClick={() => {
                          setPersonalization({
                            ...personalization,
                            type: "standard",
                            name: "",
                            number: "",
                          });
                        }}
                      >
                        <div className={styles.typeButtonContent}>
                          <span className={styles.typeButtonLabel}>
                            Estándar
                          </span>
                          <span className={styles.typeButtonPrice}>
                            +$
                            {(
                              product.personalizationStandardPrice || 0
                            ).toLocaleString()}
                          </span>
                        </div>
                        <span className={styles.typeButtonDesc}>
                          Nombre y número personalizado
                        </span>
                      </button>
                      <button
                        type="button"
                        className={`${styles.typeButton} ${personalization.type === "official" ? styles.selectedType : ""}`}
                        onClick={() =>
                          setPersonalization({
                            ...personalization,
                            type: "official",
                            name: "",
                            number: "",
                          })
                        }
                      >
                        <div className={styles.typeButtonContent}>
                          <span className={styles.typeButtonLabel}>
                            Oficial
                          </span>
                          <span className={styles.typeButtonPrice}>
                            +$
                            {(
                              product.personalizationOfficialPrice || 0
                            ).toLocaleString()}
                          </span>
                        </div>
                        <span className={styles.typeButtonDesc}>
                          Jugador real (ej: Messi 10)
                        </span>
                      </button>
                    </div>
                  </div>

                  {/* Personalización OFICIAL - Select de jugadores */}
                  {personalization.type === "official" && (
                    <>
                      <p className={styles.personalizationHint}>
                        Escribe o selecciona un jugador oficial
                      </p>

                      <div className={styles.inputGroup}>
                        <label
                          htmlFor="officialPlayer"
                          className={styles.inputLabel}
                        >
                          Jugador
                        </label>
                        <div className={styles.autocompleteWrapper}>
                          <input
                            id="officialPlayer"
                            type="text"
                            value={playerSearchInput}
                            onChange={(e) => {
                              setPlayerSearchInput(
                                e.target.value.toUpperCase(),
                              );
                              setShowPlayerList(true);
                            }}
                            onFocus={() => setShowPlayerList(true)}
                            placeholder="Escribe para buscar (ej: MESSI)"
                            className={styles.input}
                          />
                          {showPlayerList && (
                            <div className={styles.autocompleteList}>
                              {playersData
                                .filter(
                                  (player) =>
                                    playerSearchInput === "" ||
                                    player.name.includes(playerSearchInput),
                                )
                                .slice(0, 10)
                                .map((player) => (
                                  <div
                                    key={`${player.name}-${player.number}`}
                                    className={styles.autocompleteItem}
                                    onClick={() => {
                                      setPersonalization({
                                        ...personalization,
                                        name: player.name,
                                        number: player.number,
                                      });
                                      setPlayerSearchInput(
                                        `${player.name} - #${player.number}`,
                                      );
                                      setShowPlayerList(false);
                                    }}
                                  >
                                    {player.name} - #{player.number}
                                  </div>
                                ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </>
                  )}

                  {/* Personalización ESTÁNDAR - Input libre */}
                  {personalization.type === "standard" && (
                    <>
                      <p className={styles.personalizationHint}>
                        Escribe el nombre y número que deseas
                      </p>

                      <div className={styles.inputGroup}>
                        <label
                          htmlFor="playerName"
                          className={styles.inputLabel}
                        >
                          Nombre del jugador
                        </label>
                        <input
                          id="playerName"
                          type="text"
                          value={personalization.name}
                          onChange={(e) =>
                            setPersonalization({
                              ...personalization,
                              name: e.target.value.toUpperCase(),
                            })
                          }
                          placeholder="Ej: TU NOMBRE"
                          className={styles.input}
                          maxLength={20}
                        />
                      </div>

                      <div className={styles.inputGroup}>
                        <label
                          htmlFor="playerNumber"
                          className={styles.inputLabel}
                        >
                          Número
                        </label>
                        <input
                          id="playerNumber"
                          type="text"
                          value={personalization.number}
                          onChange={(e) => {
                            // Solo permitir números
                            const value = e.target.value.replace(/[^0-9]/g, "");
                            if (value.length <= 2) {
                              setPersonalization({
                                ...personalization,
                                number: value,
                              });
                            }
                          }}
                          placeholder="Ej: 10"
                          className={styles.input}
                          maxLength={2}
                        />
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}
          {/* Cantidad */}
          <div className={styles.quantitySection}>
            <label className={styles.selectorLabel}>Cantidad</label>
            <div className={styles.quantityControl}>
              <button
                className={styles.quantityButton}
                onClick={() => setQuantity(Math.max(1, quantity - 1))}
              >
                −
              </button>
              <span className={styles.quantity}>{quantity}</span>
              <button
                className={styles.quantityButton}
                onClick={() => setQuantity(quantity + 1)}
              >
                +
              </button>
            </div>
          </div>
          {showSuccess && (
            <div className={styles.successMessage}>
              ✓ Producto agregado al carrito
            </div>
          )}

          {/* Botón de compra */}
          <button
            className={styles.addToCartButton}
            onClick={handleAddToCart}
            disabled={sizes.length > 0 && !selectedSize}
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
              <path
                d="M3 3H5L5.4 5M7 13H15L19 5H5.4M7 13L5.4 5M7 13L4.70711 15.2929C4.07714 15.9229 4.52331 17 5.41421 17H15M15 17C13.8954 17 13 17.8954 13 19C13 20.1046 13.8954 21 15 21C16.1046 21 17 20.1046 17 19C17 17.8954 16.1046 17 15 17ZM7 19C7 20.1046 6.10457 21 5 21C3.89543 21 3 20.1046 3 19C3 17.8954 3.89543 17 5 17C6.10457 17 7 17.8954 7 19Z"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Agregar al Carrito
          </button>

          {/* Características */}
          <div className={styles.features}>
            <div className={styles.feature}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M9 12L11 14L15 10M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>100% Auténtico</span>
            </div>
            <div className={styles.feature}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M12 8V12L15 15M21 12C21 16.9706 16.9706 21 12 21C7.02944 21 3 16.9706 3 12C3 7.02944 7.02944 3 12 3C16.9706 3 21 7.02944 21 12Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>Envío 24-48h</span>
            </div>
            <div className={styles.feature}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                <path
                  d="M4 4V20C4 20.5304 4.21071 21.0391 4.58579 21.4142C4.96086 21.7893 5.46957 22 6 22H18C18.5304 22 19.0391 21.7893 19.4142 21.4142C19.7893 21.0391 20 20.5304 20 20V8.342C20 8.07556 19.9467 7.81181 19.8433 7.56624C19.7399 7.32068 19.5885 7.09824 19.398 6.912L14.958 2.57C14.5844 2.20466 14.0826 2.00007 13.56 2H6C5.46957 2 4.96086 2.21071 4.58579 2.58579C4.21071 2.96086 4 3.46957 4 4Z"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span>Garantía de calidad</span>
            </div>
          </div>

          {/* Descripción */}
          <div className={styles.description} ref={descriptionRef}>
            <h3 className={styles.descriptionTitle}>Descripción</h3>
            <div className={styles.descriptionContent}>
              {getDescriptionText()}
            </div>
          </div>
        </div>
      </div>

      {/* Background decorativo */}
      <div className={styles.backgroundDecor}>
        <div className={styles.decorOrb1}></div>
        <div className={styles.decorOrb2}></div>
        <div className={styles.decorGrid}></div>
      </div>
    </div>
  );
}
