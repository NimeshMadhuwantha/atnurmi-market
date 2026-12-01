"use client";

import { useEffect, useState } from "react";
import { collection, getDocs, limit, orderBy, query, where } from "firebase/firestore/lite";
import type { Artwork } from "@/lib/data";
import { firestore } from "@/lib/firebase-client";

let artworkCache: Artwork[] | null = null;
let artworkRequest: Promise<Artwork[]> | null = null;

function loadArtworks() {
  if (!firestore) return Promise.reject(new Error("Firebase is not configured."));
  if (artworkCache) return Promise.resolve(artworkCache);
  if (artworkRequest) return artworkRequest;
  artworkRequest = getDocs(query(
    collection(firestore, "artworks"),
    where("status", "==", "published"),
    orderBy("createdAt", "desc"),
    limit(20),
  )).then((snapshot) => {
    artworkCache = snapshot.docs.map((item) => {
      const fields = item.data();
      const thumbnail = String(fields.thumbnailDataUrl ?? "");
      return {
        id: item.id, name: String(fields.name ?? "Untitled artwork"), artist: String(fields.artistName ?? "Atnurmi Artist"), artistId: String(fields.artistId ?? ""),
        category: String(fields.category ?? "Original Art"), price: Number(fields.price ?? 0), size: String(fields.size ?? "Size on request"), medium: String(fields.medium ?? "Mixed media"),
        materials: String(fields.materials ?? "Artist materials"), rating: Number(fields.rating ?? 0), reviews: Number(fields.reviewCount ?? 0), delivery: String(fields.deliveryLabel ?? "Delivery available"),
        deliveryCharge: Number(fields.deliveryCharge ?? 0), description: String(fields.description ?? ""), tone: "ocean", note: fields.note ? String(fields.note) : undefined, imageUrls: thumbnail ? [thumbnail] : [],
      };
    });
    return artworkCache;
  }).finally(() => { artworkRequest = null; });
  return artworkRequest;
}

export function useArtworks() {
  const [artworks, setArtworks] = useState<Artwork[]>(() => artworkCache ?? []);
  const [source, setSource] = useState<"loading" | "firebase" | "error">(() => artworkCache ? "firebase" : firestore ? "loading" : "error");

  useEffect(() => {
    let active = true;
    if (!firestore) return;

    loadArtworks().then((nextArtworks) => {
      if (!active) return;
      setArtworks(nextArtworks);
      setSource("firebase");
    }).catch((error) => {
      console.error("Published artwork query failed", error);
      if (!active) return;
      setArtworks([]);
      setSource("error");
    });

    return () => { active = false; };
  }, []);

  return { artworks, source };
}
