"use client";

import type { Artwork } from "@/lib/data";
import { CartIcon, HeartIcon } from "./icons";
import { useApp } from "./app-provider";

export function ProductActions({ art }: { art: Artwork }) {
  const { cart, wishlist, addToCart, removeFromCart, toggleWishlist } = useApp();
  const inCart = cart.includes(art.id);
  const saved = wishlist.includes(art.id);
  return <div className="product-actions">
    <button type="button" className="button primary product-cart" onClick={() => inCart ? removeFromCart(art) : addToCart(art)}><CartIcon size={18}/>{inCart ? "Remove from cart" : "Add to cart"}</button>
    <button type="button" className={`button product-wish ${saved ? "saved" : ""}`} onClick={() => toggleWishlist(art)}><HeartIcon size={18}/>{saved ? "Saved to wishlist" : "Save for later"}</button>
  </div>;
}
