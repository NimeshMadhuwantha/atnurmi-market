import { FieldValue } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { requireFirebaseUser } from "@/lib/api-auth";
import { sameOrigin } from "@/lib/admin-session";
import { adminDb } from "@/lib/firebase-admin";

function cleanIds(value: unknown) {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.map(String).map((id) => id.trim()).filter((id) => id.length > 0 && id.length <= 160))].slice(0, 100);
}

export async function GET(request: Request) {
  try {
    const user = await requireFirebaseUser(request);
    const snapshot = await adminDb.collection("users").doc(user.uid).get();
    const saved = snapshot.data()?.savedItems as { cart?: unknown; wishlist?: unknown } | undefined;
    return NextResponse.json({ cart: cleanIds(saved?.cart), wishlist: cleanIds(saved?.wishlist) });
  } catch {
    return NextResponse.json({ error: "Unable to load saved items." }, { status: 401 });
  }
}

export async function PATCH(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Invalid request origin." }, { status: 403 });
  try {
    const user = await requireFirebaseUser(request);
    const body = await request.json() as { cart?: unknown; wishlist?: unknown };
    const savedItems = { cart: cleanIds(body.cart), wishlist: cleanIds(body.wishlist) };
    await adminDb.collection("users").doc(user.uid).set({ savedItems, savedItemsUpdatedAt: FieldValue.serverTimestamp() }, { merge: true });
    return NextResponse.json({ ok: true, ...savedItems });
  } catch {
    return NextResponse.json({ error: "Unable to save cart and wishlist." }, { status: 401 });
  }
}
