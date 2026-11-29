/**
 * Script para sincronizar productos de Payload CMS con Stripe
 *
 * Uso: npm run sync:stripe
 */

import { getPayload } from "payload";
import configPromise from "../payload.config.js";
import Stripe from "stripe";

if (!process.env.STRIPE_SECRET_KEY) {
  console.error("❌ Error: STRIPE_SECRET_KEY no está configurada");
  process.exit(1);
}

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
  apiVersion: "2025-12-15.clover",
});

type TextNode = { type?: string; text?: string; children?: TextNode[] };
type RichText = string | { root?: { children?: TextNode[] } } | null | undefined;

// Función para extraer texto plano de richText de Lexical
const extractPlainText = (richText: RichText): string | undefined => {
  if (!richText) return undefined;

  // Si ya es un string, retornarlo
  if (typeof richText === "string") return richText;

  // Si es un objeto Lexical, extraer el texto
  try {
    if (richText.root && richText.root.children) {
      let text = "";

      const extractFromChildren = (children: TextNode[]): void => {
        children.forEach((child) => {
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

async function syncProducts() {
  try {
    console.log("🚀 Iniciando sincronización de productos con Stripe...\n");

    // Inicializar Payload
    const payload = await getPayload({ config: configPromise });

    // Obtener todos los productos de Payload
    const { docs: products } = await payload.find({
      collection: "products",
      limit: 100,
    });

    console.log(`📦 Productos encontrados en Payload: ${products.length}\n`);

    for (const product of products) {
      try {
        console.log(`\n📝 Procesando: ${product.title}`);

        // Verificar si el producto ya existe en Stripe
        let stripeProduct;
        if (product.stripeProductId) {
          try {
            stripeProduct = await stripe.products.retrieve(
              product.stripeProductId,
            );
            console.log(
              `  ✓ Producto encontrado en Stripe (${stripeProduct.id})`,
            );
          } catch (error) {
            console.log(
              `  ⚠ Producto no encontrado en Stripe, creando uno nuevo...`,
            );
            stripeProduct = null;
          }
        }

        // Crear o actualizar producto en Stripe
        if (!stripeProduct) {
          stripeProduct = await stripe.products.create({
            name: product.title,
            description: extractPlainText(product.description),
            metadata: {
              payloadId: product.id,
              slug: product.slug,
            },
          });
          console.log(`  ✓ Producto creado en Stripe (${stripeProduct.id})`);

          // Actualizar el producto en Payload con el ID de Stripe
          await payload.update({
            collection: "products",
            id: product.id,
            data: {
              stripeProductId: stripeProduct.id,
            },
          });
          console.log(
            `  ✓ Producto actualizado en Payload con stripeProductId`,
          );
        } else {
          // Actualizar producto existente
          await stripe.products.update(stripeProduct.id, {
            name: product.title,
            description: extractPlainText(product.description),
            metadata: {
              payloadId: product.id,
              slug: product.slug,
            },
          });
          console.log(`  ✓ Producto actualizado en Stripe`);
        }

        // Crear o actualizar precio
        const priceAmount = Math.round(product.price * 100); // Convertir a centavos

        // Buscar precio existente
        const existingPrices = await stripe.prices.list({
          product: stripeProduct.id,
          active: true,
        });

        let stripePrice;
        const matchingPrice = existingPrices.data.find(
          (price) => price.unit_amount === priceAmount,
        );

        if (matchingPrice) {
          stripePrice = matchingPrice;
          console.log(
            `  ✓ Precio existente encontrado (${stripePrice.id}): $${product.price}`,
          );
        } else {
          // Desactivar precios antiguos
          for (const oldPrice of existingPrices.data) {
            await stripe.prices.update(oldPrice.id, { active: false });
          }

          // Crear nuevo precio
          stripePrice = await stripe.prices.create({
            product: stripeProduct.id,
            unit_amount: priceAmount,
            currency: "mxn",
            metadata: {
              payloadId: product.id,
            },
          });
          console.log(
            `  ✓ Nuevo precio creado (${stripePrice.id}): $${product.price} MXN`,
          );
        }

        // Actualizar producto con el precio de Stripe
        await payload.update({
          collection: "products",
          id: product.id,
          data: {
            stripeProductId: stripeProduct.id,
            stripePriceId: stripePrice.id,
          },
        });

        console.log(`  ✅ ${product.title} sincronizado correctamente`);
      } catch (error) {
        console.error(
          `  ❌ Error procesando ${product.title}:`,
          error instanceof Error ? error.message : error,
        );
      }
    }

    console.log("\n\n✅ Sincronización completada!\n");
    process.exit(0);
  } catch (error) {
    console.error("\n❌ Error en la sincronización:", error);
    process.exit(1);
  }
}

syncProducts();
