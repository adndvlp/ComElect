import Stripe from "stripe";
import { CollectionAfterChangeHook } from "payload";

// Lazy initialization to avoid build-time errors
let stripe: Stripe | null = null;
const getStripe = () => {
  if (!stripe && process.env.STRIPE_SECRET_KEY) {
    stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2025-12-15.clover",
    });
  }
  return stripe;
};

// Función para extraer texto plano de richText de Lexical
const extractPlainText = (richText: any): string | undefined => {
  if (!richText) return undefined;

  // Si ya es un string, retornarlo
  if (typeof richText === "string") return richText;

  // Si es un objeto Lexical, extraer el texto
  try {
    if (richText.root && richText.root.children) {
      let text = "";

      const extractFromChildren = (children: any[]): void => {
        children.forEach((child: any) => {
          if (child.type === "text" && child.text) {
            text += child.text + " ";
          } else if (child.children) {
            extractFromChildren(child.children);
          }
        });
      };

      extractFromChildren(richText.root.children);
      return text.trim() || undefined;
    }
  } catch (error) {
    console.warn("  ⚠ No se pudo extraer texto de description");
  }

  return undefined;
};

export const syncStripeProduct: CollectionAfterChangeHook = async ({
  doc,
  operation,
  req,
}) => {
  // Solo sincronizar si Stripe está configurado
  const stripeClient = getStripe();
  if (!stripeClient) {
    console.warn(
      "⚠️ STRIPE_SECRET_KEY no configurada. Saltando sincronización.",
    );
    return doc;
  }

  try {
    // Solo sincronizar en create y update
    if (operation === "create" || operation === "update") {
      console.log(`🔄 Sincronizando producto con Stripe: ${doc.title}`);

      let stripeProduct;

      // Si ya tiene un stripeProductId, actualizar el producto existente
      if (doc.stripeProductId) {
        try {
          stripeProduct = await stripeClient.products.retrieve(
            doc.stripeProductId,
          );

          // Actualizar producto
          stripeProduct = await stripeClient.products.update(
            doc.stripeProductId,
            {
              name: doc.title,
              description: extractPlainText(doc.description),
              active: doc.isActive || true,
              metadata: {
                payloadId: doc.id,
                slug: doc.slug,
              },
            },
          );
          console.log(
            `  ✓ Producto actualizado en Stripe (${stripeProduct.id})`,
          );
        } catch (error) {
          console.log(
            `  ⚠ Producto no encontrado en Stripe, creando uno nuevo...`,
          );
          stripeProduct = null;
        }
      }

      // Si no existe, crear nuevo producto
      if (!stripeProduct) {
        stripeProduct = await stripeClient.products.create({
          name: doc.title,
          description: extractPlainText(doc.description),
          active: doc.isActive || true,
          metadata: {
            payloadId: doc.id,
            slug: doc.slug,
          },
        });
        console.log(`  ✓ Producto creado en Stripe (${stripeProduct.id})`);
      }

      // Gestionar precio
      const priceAmount = Math.round(doc.price * 100); // Convertir a centavos

      // Buscar precio existente
      const existingPrices = await stripeClient.prices.list({
        product: stripeProduct.id,
        active: true,
      });

      let stripePrice;
      const matchingPrice = existingPrices.data.find(
        (price) => price.unit_amount === priceAmount,
      );

      if (matchingPrice) {
        stripePrice = matchingPrice;
        console.log(`  ✓ Precio existente: $${doc.price}`);
      } else {
        // Desactivar precios antiguos
        for (const oldPrice of existingPrices.data) {
          await stripeClient.prices.update(oldPrice.id, { active: false });
        }

        // Crear nuevo precio
        stripePrice = await stripeClient.prices.create({
          product: stripeProduct.id,
          unit_amount: priceAmount,
          currency: "mxn",
          metadata: {
            payloadId: doc.id,
          },
        });
        console.log(`  ✓ Nuevo precio creado: $${doc.price} MXN`);
      }

      // Actualizar el documento con los IDs de Stripe (sin triggear otro afterChange)
      if (
        doc.stripeProductId !== stripeProduct.id ||
        doc.stripePriceId !== stripePrice.id
      ) {
        await req.payload.update({
          collection: "products",
          id: doc.id,
          data: {
            stripeProductId: stripeProduct.id,
            stripePriceId: stripePrice.id,
          },
          // Evitar loops infinitos
          depth: 0,
          overrideAccess: true,
        });

        // Actualizar el doc actual para reflejar los cambios
        doc.stripeProductId = stripeProduct.id;
        doc.stripePriceId = stripePrice.id;
      }

      console.log(`  ✅ ${doc.title} sincronizado exitosamente con Stripe`);
    }
  } catch (error) {
    console.error(`  ❌ Error sincronizando con Stripe:`, error);
    // No lanzar el error para que no falle la creación del producto
  }

  return doc;
};
