"use client";
import Link from "next/link";
import { useApp } from "./app-provider";
import { ArtCard } from "./art-card";
import { formatPrice } from "@/lib/data";
import { useArtworks } from "@/hooks/use-artworks";
import { BagIcon, HeartIcon } from "./icons";
export function SavedItems({ type }: { type: "cart" | "wishlist" }) {
  const { cart, wishlist } = useApp(); const { artworks } = useArtworks(); const ids = type === "cart" ? cart : wishlist; const items = artworks.filter((item) => ids.includes(item.id)); const total = items.reduce((sum, item) => sum + item.price, 0);
  if (!items.length) return <div className="empty-state saved-empty">{type === "cart" ? <BagIcon size={44}/> : <HeartIcon size={44}/>}<h2>Your {type} is waiting.</h2><p>{type === "cart" ? "Add an original and it will be kept here for checkout." : "Save artwork you love and return whenever you are ready."}</p><Link href="/explore" className="button primary">Explore art</Link></div>;
  return <div className={`saved-layout ${type}-layout`}><div className="saved-collection"><div className="saved-collection-head"><div><p className="eyebrow">{items.length} {items.length === 1 ? "ARTWORK" : "ARTWORKS"}</p><h2>{type === "cart" ? "Ready when you are." : "Your personal collection."}</h2></div><Link href="/explore" className="button outline">Keep exploring</Link></div><div className="art-grid saved-grid">{items.map((item) => <ArtCard art={item} key={item.id} savedView={type}/>)}</div></div>{type === "cart" && <aside className="cart-summary"><p className="eyebrow">ORDER SUMMARY</p><div><span>Artwork subtotal</span><strong>{formatPrice(total)}</strong></div><div><span>Delivery</span><strong>By artwork</strong></div><hr/><div className="total"><span>Estimated total</span><strong>{formatPrice(total)}</strong></div><button className="button primary wide" disabled>Checkout coming soon</button><p>Secure checkout is being prepared. Your cart is safely saved on this device.</p></aside>}</div>;
}
