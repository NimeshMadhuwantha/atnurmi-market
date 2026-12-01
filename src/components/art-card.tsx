"use client";

import Link from "next/link";
import Image from "next/image";
import type { Artwork } from "@/lib/data";
import { formatPrice } from "@/lib/data";
import { CartIcon, HeartIcon, ShareIcon, StarIcon, TrashIcon } from "./icons";
import { ImagePlaceholder } from "./image-placeholder";
import { useApp } from "./app-provider";

type ArtCardProps = {
  art: Artwork;
  compact?: boolean;
  variant?: "customer" | "artist";
  savedView?: "cart" | "wishlist";
};

export function ArtCard({ art, compact = false, variant = "customer", savedView }: ArtCardProps) {
  const { cart, wishlist, addToCart, removeFromCart, toggleWishlist } = useApp();
  const saved = wishlist.includes(art.id);
  const inCart = cart.includes(art.id);
  const isArtist = variant === "artist";

  const share = async () => {
    const url = `${location.origin}/artworks/${art.id}`;
    if (navigator.share) await navigator.share({ title: art.name, text: `Discover ${art.name} by ${art.artist}`, url });
    else await navigator.clipboard.writeText(url);
  };

  return (
    <article className={`art-card ${compact ? "compact " : ""}${isArtist ? "artist-art-card" : "customer-art-card"}`}>
      <div className="art-image-wrap">
        <Link href={`/artworks/${art.id}`} aria-label={`View ${art.name}`} className="art-image-link">
          {art.imageUrls?.[0]
            ? <Image className="art-photo" src={art.imageUrls[0]} alt={`${art.name} by ${art.artist}`} fill unoptimized={art.imageUrls[0].startsWith("data:")} sizes="(max-width: 760px) 50vw, (max-width: 1080px) 33vw, 280px" />
            : <ImagePlaceholder label={`${art.name} artwork`} tone={art.tone} />}
        </Link>
        <span className="delivery-label">{art.delivery}</span>
        {!isArtist && <button type="button" className={`floating-action heart ${saved ? "saved" : ""}`} onClick={() => toggleWishlist(art)} aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}><HeartIcon size={18} /></button>}
      </div>
      <div className="art-card-body">
        <div className="card-meta"><span>{art.category}</span><span>{art.size}</span></div>
        <h3><Link href={`/artworks/${art.id}`}>{art.name}</Link></h3>
        <p className="artist-line"><span>by {art.artist}</span><span><StarIcon size={13} /> {art.rating ? art.rating.toFixed(1) : "New"}</span></p>
        <div className="art-price-row"><strong className="price">{formatPrice(art.price)}</strong><small>{art.deliveryCharge && art.deliveryCharge > 0 ? `+ ${formatPrice(art.deliveryCharge)} delivery` : "Delivery arranged with artist"}</small></div>
        <div className="card-actions">
          <Link href={`/artworks/${art.id}`} className="button card-detail">View details</Link>
          {!isArtist && savedView === "cart" && <button type="button" className="button card-remove" onClick={() => removeFromCart(art)} aria-label={`Remove ${art.name} from cart`}><TrashIcon size={15}/><span>Remove</span></button>}
          {!isArtist && savedView !== "cart" && <button type="button" className="button primary card-cart" onClick={() => addToCart(art)} disabled={inCart}><CartIcon size={15}/><span>{inCart ? "In cart" : "Add"}</span></button>}
          {!isArtist && savedView === "wishlist" && <button type="button" className="icon-button card-trash" onClick={() => toggleWishlist(art)} aria-label={`Remove ${art.name} from wishlist`}><TrashIcon size={16}/></button>}
          {!isArtist && !savedView && <button type="button" className="icon-button" onClick={share} aria-label="Share artwork"><ShareIcon size={16} /></button>}
        </div>
      </div>
    </article>
  );
}
