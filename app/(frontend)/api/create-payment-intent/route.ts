export function POST() {
  return Response.json({ error: "Usa el checkout de la tienda." }, { status: 410, headers: { "Cache-Control": "no-store" } });
}
