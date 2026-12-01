import type { Artwork } from "./data";
import { firebaseConfig, isFirebaseConfigured } from "./firebase-config";

type FirestoreValue = { stringValue?: string; integerValue?: string; doubleValue?: number; booleanValue?: boolean; timestampValue?: string; arrayValue?: { values?: FirestoreValue[] }; mapValue?: { fields?: Record<string, FirestoreValue> } };
type FirestoreDocument = { name: string; fields?: Record<string, FirestoreValue> };

export type ArtworkReview = { id: string; rating: number; comment: string; createdAt?: string };

function decode(value?: FirestoreValue): unknown {
  if (!value) return undefined;
  if (value.stringValue !== undefined) return value.stringValue;
  if (value.integerValue !== undefined) return Number(value.integerValue);
  if (value.doubleValue !== undefined) return value.doubleValue;
  if (value.booleanValue !== undefined) return value.booleanValue;
  if (value.timestampValue !== undefined) return value.timestampValue;
  if (value.arrayValue) return (value.arrayValue.values ?? []).map(decode);
  if (value.mapValue) return Object.fromEntries(Object.entries(value.mapValue.fields ?? {}).map(([key, item]) => [key, decode(item)]));
}

export function artworkFromDocument(document: FirestoreDocument): Artwork {
  const fields = Object.fromEntries(Object.entries(document.fields ?? {}).map(([key, value]) => [key, decode(value)]));
  const thumbnail = String(fields.thumbnailDataUrl ?? "");
  return {
    id: document.name.split("/").at(-1) ?? crypto.randomUUID(), name: String(fields.name ?? "Untitled artwork"),
    artist: String(fields.artistName ?? "Atnurmi Artist"), artistId: String(fields.artistId ?? ""),
    category: String(fields.category ?? "Original Art"), price: Number(fields.price ?? 0), size: String(fields.size ?? "Size on request"),
    medium: String(fields.medium ?? "Mixed media"), materials: String(fields.materials ?? "Artist materials"),
    rating: Number(fields.rating ?? 0), reviews: Number(fields.reviewCount ?? 0), delivery: String(fields.deliveryLabel ?? "Delivery available"),
    deliveryCharge: Number(fields.deliveryCharge ?? 0),
    description: String(fields.description ?? ""), tone: "ocean", note: fields.note ? String(fields.note) : undefined,
    imageUrls: thumbnail ? [thumbnail] : [],
  };
}

const baseUrl = () => `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents`;

export async function listPublishedArtworks(): Promise<Artwork[]> {
  if (!isFirebaseConfigured) return [];
  const response = await fetch(`${baseUrl()}:runQuery`, { method: "POST", headers: { "Content-Type": "application/json" }, next: { revalidate: 300 }, body: JSON.stringify({ structuredQuery: {
    from: [{ collectionId: "artworks" }], where: { fieldFilter: { field: { fieldPath: "status" }, op: "EQUAL", value: { stringValue: "published" } } },
    orderBy: [{ field: { fieldPath: "createdAt" }, direction: "DESCENDING" }], limit: 20,
  } }) });
  if (!response.ok) throw new Error(`Firestore artwork query failed (${response.status}).`);
  const rows = await response.json() as { document?: FirestoreDocument }[];
  return rows.flatMap((row) => row.document ? [artworkFromDocument(row.document)] : []);
}

export async function getPublishedArtwork(id: string): Promise<Artwork | null> {
  if (!isFirebaseConfigured) return null;
  const response = await fetch(`${baseUrl()}/artworks/${encodeURIComponent(id)}`, { next: { revalidate: 300 } });
  if (response.status === 404 || response.status === 403) return null;
  if (!response.ok) throw new Error(`Firestore artwork request failed (${response.status}).`);
  const document = await response.json() as FirestoreDocument;
  if (document.fields?.status?.stringValue !== "published") return null;
  return artworkFromDocument(document);
}

export async function getArtworkImages(id: string, fallback: string[] = []): Promise<string[]> {
  if (!isFirebaseConfigured) return fallback;
  const response = await fetch(`${baseUrl()}/artworkImages/${encodeURIComponent(id)}`, { next: { revalidate: 300 } });
  if (!response.ok) return fallback;
  const document = await response.json() as FirestoreDocument;
  const images = decode(document.fields?.images);
  return Array.isArray(images) && images.length ? images.map(String) : fallback;
}

export async function listApprovedArtistReviews(artistId: string): Promise<ArtworkReview[]> {
  if (!isFirebaseConfigured || !artistId) return [];
  const response = await fetch(`${baseUrl()}:runQuery`, { method: "POST", headers: { "Content-Type": "application/json" }, next: { revalidate: 300 }, body: JSON.stringify({ structuredQuery: {
    from: [{ collectionId: "feedback" }],
    where: { compositeFilter: { op: "AND", filters: [
      { fieldFilter: { field: { fieldPath: "artistId" }, op: "EQUAL", value: { stringValue: artistId } } },
      { fieldFilter: { field: { fieldPath: "status" }, op: "EQUAL", value: { stringValue: "approved" } } },
    ] } },
    limit: 6,
  } }) });
  if (!response.ok) return [];
  const rows = await response.json() as { document?: FirestoreDocument }[];
  return rows.flatMap((row) => {
    if (!row.document) return [];
    const fields = Object.fromEntries(Object.entries(row.document.fields ?? {}).map(([key, value]) => [key, decode(value)]));
    return [{ id: row.document.name.split("/").at(-1) ?? "review", rating: Number(fields.average ?? 0), comment: String(fields.comment ?? ""), createdAt: fields.createdAt ? String(fields.createdAt) : undefined }];
  });
}
