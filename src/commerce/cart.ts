import { sql } from "@payloadcms/db-postgres";
import type { Payload } from "payload";
import { z } from "zod";
import { withCommerceTransaction } from "./database";
import { cartLineInput } from "./inputs";

const cartItem = cartLineInput.omit({ productId: true }).extend({
  id: z.string().regex(/^[0-9a-f-]+$/i).max(64).optional(),
  product: cartLineInput.shape.productId,
  personalization: cartLineInput.shape.personalization.unwrap().extend({
    price: z.number().min(0).max(999999).optional(),
  }).optional(),
});
export const cartInput = z.object({ items: z.array(cartItem).max(50) });
type CartItem = z.infer<typeof cartItem>;

export async function updateBuyerCart(payload: Payload, userId: number, items: CartItem[], settle = false) {
  return withCommerceTransaction(payload, async (db, req) => {
    await db.execute(sql`SELECT pg_advisory_xact_lock(62532, ${userId}::integer)`);
    const { docs: [cart] } = await payload.find({
      collection: "cart", overrideAccess: true, req, depth: 0, limit: 1, where: { user: { equals: userId } },
    });
    if (settle && !cart) return { items: [] };
    const remaining = settle ? cart?.items?.filter((line) => !items.some((purchased) => {
      const a = line.personalization;
      const b = purchased.personalization;
      return line.id === purchased.id && line.product === purchased.product && line.quantity === purchased.quantity
        && (line.size || undefined) === purchased.size && (a?.type || undefined) === b?.type
        && (a?.name ?? "") === (b?.name ?? "") && (a?.number ?? "") === (b?.number ?? "");
    })) : items;
    const data = { items: remaining ?? [] };
    if (cart) {
      return payload.update({ collection: "cart", overrideAccess: true, req, depth: 0, id: cart.id, data });
    }
    return payload.create({ collection: "cart", overrideAccess: true, req, depth: 0, data: { user: userId, ...data } });
  });
}
