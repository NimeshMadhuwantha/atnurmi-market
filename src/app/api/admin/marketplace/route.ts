import { FieldValue, Timestamp } from "firebase-admin/firestore";
import { NextResponse } from "next/server";
import { isAdminRequest, sameOrigin } from "@/lib/admin-session";
import { adminAuth, adminDb } from "@/lib/firebase-admin";

function clean(value: unknown): unknown {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).map(([key, item]) => [key, clean(item)]));
  }
  return value;
}

async function rows(collection: string) {
  const ref = adminDb.collection(collection);
  const snapshot = collection === "artworks"
    ? await ref.orderBy("createdAt", "desc").limit(250).get()
    : await ref.limit(250).get();
  return snapshot.docs.map((item) => ({ id: item.id, ...clean(item.data()) as object }));
}

async function recalculateArtistRating(uid: string) {
  if (!uid) return;
  const feedback = await adminDb.collection("feedback").where("artistId", "==", uid).where("status", "==", "approved").limit(500).get();
  const values = feedback.docs.map((item) => Number(item.data().average ?? 0)).filter((value) => value > 0);
  const rating = values.length ? Math.round(values.reduce((sum, value) => sum + value, 0) / values.length * 10) / 10 : 0;
  const artworks = await adminDb.collection("artworks").where("artistId", "==", uid).limit(200).get();
  const batch = adminDb.batch();
  batch.set(adminDb.collection("artists").doc(uid), { rating, reviewCount: values.length, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
  artworks.docs.forEach((item) => batch.update(item.ref, { rating, reviewCount: values.length, updatedAt: FieldValue.serverTimestamp() }));
  await batch.commit();
}

export async function GET() {
  if (!await isAdminRequest()) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  try {
    const [applications, artists, artworks, orders, feedback, settingsSnapshot] = await Promise.all([
      rows("artistApplications"), rows("artists"), rows("artworks"), rows("orders"), rows("feedback"),
      adminDb.collection("system").doc("marketplace").get(),
    ]);
    return NextResponse.json({
      applications, artists, artworks, orders, feedback,
      settings: {
        applicationsOpen: settingsSnapshot.data()?.applicationsOpen !== false,
        allowNewListings: settingsSnapshot.data()?.allowNewListings !== false,
        defaultArtworkLimit: Number(settingsSnapshot.data()?.defaultArtworkLimit ?? 10),
      },
    });
  } catch (error) {
    console.error("Admin marketplace read failed", error);
    return NextResponse.json({ error: "Firebase Admin is not configured or Firestore is unavailable." }, { status: 503 });
  }
}

type ActionBody = {
  action?: "approve-artist" | "decline-artist" | "block-artist" | "delete-artist" | "artist-limit" | "approve-feedback" | "edit-feedback" | "delete-feedback" | "delete-order" | "hide-artwork" | "enable-artwork" | "delete-artwork" | "system-setting";
  id?: string;
  value?: number | boolean | string;
};

export async function POST(request: Request) {
  if (!sameOrigin(request) || !await isAdminRequest()) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const body = await request.json().catch(() => null) as ActionBody | null;
  if (!body?.action || !body.id) return NextResponse.json({ error: "Invalid action." }, { status: 400 });

  try {
    if (body.action === "approve-artist" || body.action === "decline-artist") {
      const ref = adminDb.collection("artistApplications").doc(body.id);
      const snapshot = await ref.get();
      if (!snapshot.exists) return NextResponse.json({ error: "Application not found." }, { status: 404 });
      const application = snapshot.data()!;
      if (application.status !== "pending") return NextResponse.json({ error: "This application has already been processed." }, { status: 409 });
      const uid = String(application.uid ?? "");
      if (!uid) return NextResponse.json({ error: "Application has no Firebase user." }, { status: 400 });

      if (body.action === "approve-artist") {
        const user = await adminAuth.getUser(uid);
        const settings = await adminDb.collection("system").doc("marketplace").get();
        const defaultArtworkLimit = [10, 15, 20].includes(Number(settings.data()?.defaultArtworkLimit)) ? Number(settings.data()?.defaultArtworkLimit) : 10;
        const batch = adminDb.batch();
        batch.set(adminDb.collection("artists").doc(uid), {
          displayName: application.fullName,
          email: application.email,
          photoUrl: user.photoURL ?? "",
          whatsapp: application.whatsapp,
          location: application.location ?? "Sri Lanka",
          specialties: application.specialties ?? ["Original Art"],
          rating: 0, reviewCount: 0, artworkLimit: defaultArtworkLimit, blocked: false,
          status: "provisioning", createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
        }, { merge: true });
        batch.set(adminDb.collection("artistPrivate").doc(uid), {
          fullName: application.fullName, dateOfBirth: application.dateOfBirth,
          address: application.address, whatsapp: application.whatsapp, email: application.email,
          updatedAt: FieldValue.serverTimestamp(),
        }, { merge: true });
        await batch.commit();
        await adminAuth.setCustomUserClaims(uid, { ...user.customClaims, role: "artist" });
        const activation = adminDb.batch();
        activation.set(adminDb.collection("artists").doc(uid), { status: "active", updatedAt: FieldValue.serverTimestamp() }, { merge: true });
        activation.set(adminDb.collection("users").doc(uid), { role: "artist", whatsapp: application.whatsapp, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
        activation.update(ref, { status: "approved", approvedAt: FieldValue.serverTimestamp(), expiresAt: FieldValue.delete() });
        await activation.commit();
      } else {
        await ref.update({ status: "declined", declinedAt: FieldValue.serverTimestamp() });
      }
    } else if (body.action === "block-artist") {
      const blocked = Boolean(body.value);
      const artworks = await adminDb.collection("artworks").where("artistId", "==", body.id).limit(200).get();
      const batch = adminDb.batch();
      batch.update(adminDb.collection("artists").doc(body.id), { blocked, updatedAt: FieldValue.serverTimestamp() });
      artworks.docs.forEach((item) => batch.update(item.ref, { status: blocked ? "hidden" : "published", updatedAt: FieldValue.serverTimestamp() }));
      await batch.commit();
    } else if (body.action === "artist-limit") {
      const limit = Number(body.value);
      if (![10, 15, 20].includes(limit)) return NextResponse.json({ error: "Invalid artwork limit." }, { status: 400 });
      await adminDb.collection("artists").doc(body.id).update({ artworkLimit: limit, updatedAt: FieldValue.serverTimestamp() });
    } else if (body.action === "delete-artist") {
      const [artworks, applications] = await Promise.all([
        adminDb.collection("artworks").where("artistId", "==", body.id).limit(200).get(),
        adminDb.collection("artistApplications").where("uid", "==", body.id).limit(10).get(),
      ]);
      const batch = adminDb.batch();
      artworks.docs.forEach((item) => { batch.delete(item.ref); batch.delete(adminDb.collection("artworkImages").doc(item.id)); });
      applications.docs.forEach((item) => batch.delete(item.ref));
      batch.delete(adminDb.collection("artists").doc(body.id));
      batch.delete(adminDb.collection("artistPrivate").doc(body.id));
      batch.delete(adminDb.collection("users").doc(body.id));
      await batch.commit();
      await adminAuth.deleteUser(body.id).catch(() => undefined);
    } else if (body.action === "approve-feedback") {
      const ref = adminDb.collection("feedback").doc(body.id);
      const feedback = await ref.get();
      await ref.update({ status: "approved", approvedAt: FieldValue.serverTimestamp() });
      await recalculateArtistRating(String(feedback.data()?.artistId ?? ""));
    } else if (body.action === "edit-feedback") {
      const comment = String(body.value ?? "").trim().slice(0, 1000);
      if (!comment) return NextResponse.json({ error: "Feedback cannot be empty." }, { status: 400 });
      await adminDb.collection("feedback").doc(body.id).update({ comment, editedAt: FieldValue.serverTimestamp() });
    } else if (body.action === "delete-feedback") {
      const ref = adminDb.collection("feedback").doc(body.id);
      const feedback = await ref.get();
      await ref.delete();
      await recalculateArtistRating(String(feedback.data()?.artistId ?? ""));
    } else if (body.action === "delete-order") {
      await adminDb.collection("orders").doc(body.id).delete();
    } else if (body.action === "hide-artwork" || body.action === "enable-artwork") {
      const ref = adminDb.collection("artworks").doc(body.id);
      const artwork = await ref.get();
      if (!artwork.exists) return NextResponse.json({ error: "Artwork not found." }, { status: 404 });
      if (body.action === "enable-artwork") {
        const artist = await adminDb.collection("artists").doc(String(artwork.data()?.artistId ?? "")).get();
        if (!artist.exists || artist.data()?.blocked) return NextResponse.json({ error: "Unblock the artist before enabling this artwork." }, { status: 409 });
      }
      await ref.update({ status: body.action === "hide-artwork" ? "hidden" : "published", updatedAt: FieldValue.serverTimestamp() });
    } else if (body.action === "delete-artwork") {
      const batch = adminDb.batch();
      batch.delete(adminDb.collection("artworks").doc(body.id));
      batch.delete(adminDb.collection("artworkImages").doc(body.id));
      await batch.commit();
    } else if (body.action === "system-setting") {
      const allowed = ["applicationsOpen", "allowNewListings", "defaultArtworkLimit"];
      if (!allowed.includes(body.id)) return NextResponse.json({ error: "Unknown system setting." }, { status: 400 });
      if (body.id !== "defaultArtworkLimit" && typeof body.value !== "boolean") return NextResponse.json({ error: "Invalid system setting value." }, { status: 400 });
      const value = body.id === "defaultArtworkLimit" ? Number(body.value) : Boolean(body.value);
      if (body.id === "defaultArtworkLimit" && ![10, 15, 20].includes(Number(value))) return NextResponse.json({ error: "Invalid default artwork limit." }, { status: 400 });
      await adminDb.collection("system").doc("marketplace").set({ [body.id]: value, updatedAt: FieldValue.serverTimestamp() }, { merge: true });
    }
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("Admin marketplace action failed", error);
    return NextResponse.json({ error: "The Firebase operation failed." }, { status: 500 });
  }
}

