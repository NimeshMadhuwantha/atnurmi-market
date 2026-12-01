import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArtCard } from "@/components/art-card";
import { ImagePlaceholder } from "@/components/image-placeholder";
import { ProductActions } from "@/components/product-actions";
import { ArrowIcon, CheckIcon, PackageIcon, StarIcon } from "@/components/icons";
import { formatPrice } from "@/lib/data";
import { getArtworkImages, getPublishedArtwork, listApprovedArtistReviews, listPublishedArtworks } from "@/lib/firestore-rest";

export async function generateMetadata({ params }: PageProps<"/artworks/[id]">): Promise<Metadata> {
  const { id } = await params;
  const art = await getPublishedArtwork(id);
  if (!art) return { title: "Artwork not found" };
  const description = art.description || `Discover ${art.name}, an original ${art.medium} artwork by ${art.artist}.`;
  return {
    title: art.name,
    description,
    alternates: { canonical: `/artworks/${art.id}` },
    openGraph: { title: `${art.name} by ${art.artist}`, description, type: "website", images: art.imageUrls?.[0] ? [art.imageUrls[0]] : undefined },
  };
}

export default async function ArtworkPage({ params }: PageProps<"/artworks/[id]">) {
  const { id } = await params;
  const art = await getPublishedArtwork(id);
  if (!art) notFound();

  const [images, reviews, allArtworks] = await Promise.all([
    getArtworkImages(art.id, art.imageUrls ?? []),
    listApprovedArtistReviews(art.artistId),
    listPublishedArtworks(),
  ]);
  const related = allArtworks.filter((item) => item.id !== art.id && (item.category === art.category || item.artistId === art.artistId)).slice(0, 4);
  const productJsonLd = { "@context": "https://schema.org", "@type": "Product", name: art.name, description: art.description, image: images, category: art.category, brand: { "@type": "Brand", name: art.artist }, offers: { "@type": "Offer", priceCurrency: "LKR", price: art.price, availability: "https://schema.org/InStock", url: `https://market.atnurmi.com/artworks/${art.id}` }, ...(art.reviews > 0 && art.rating > 0 ? { aggregateRating: { "@type": "AggregateRating", ratingValue: art.rating, reviewCount: art.reviews } } : {}) };

  return <main className="product-page">
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd).replace(/</g, "\\u003c") }}/>
    <nav className="product-breadcrumb" aria-label="Breadcrumb"><Link href="/explore">Explore</Link><ArrowIcon size={14}/><span>{art.category}</span></nav>
    <section className="product-hero">
      <div className="product-gallery">
        <div className="product-primary-image">{images[0] ? <Image src={images[0]} alt={`${art.name} by ${art.artist}`} fill priority unoptimized={images[0].startsWith("data:")} sizes="(max-width: 900px) 100vw, 58vw"/> : <ImagePlaceholder label={art.name} tone={art.tone}/>}</div>
        {images.length > 1 && <div className="product-thumbnails">{images.slice(1, 4).map((image, index) => <div key={image} className="product-thumb"><Image src={image} alt={`${art.name}, additional view ${index + 2}`} fill unoptimized={image.startsWith("data:")} sizes="180px"/></div>)}</div>}
      </div>
      <div className="product-info">
        <p className="eyebrow">{art.category} · ORIGINAL WORK</p>
        <h1>{art.name}</h1>
        <p className="product-artist">Created by <strong>{art.artist}</strong></p>
        <div className="product-rating"><StarIcon size={17}/><strong>{art.rating ? art.rating.toFixed(1) : "New artist"}</strong><a href="#reviews">{art.reviews ? `${art.reviews} approved reviews` : "Be the first collector"}</a></div>
        <div className="product-price"><strong>{formatPrice(art.price)}</strong><span>{art.deliveryCharge && art.deliveryCharge > 0 ? `Delivery ${formatPrice(art.deliveryCharge)}` : "Delivery arranged directly with the artist"}</span></div>
        <ProductActions art={art}/>
        <div className="product-assurances"><span><CheckIcon size={17}/> Original, artist-listed work</span><span><PackageIcon size={17}/> Careful delivery coordination</span></div>
        <dl className="product-specs"><div><dt>Medium</dt><dd>{art.medium}</dd></div><div><dt>Size</dt><dd>{art.size}</dd></div><div><dt>Materials</dt><dd>{art.materials}</dd></div><div><dt>Delivery</dt><dd>{art.delivery}</dd></div></dl>
      </div>
    </section>
    <section className="product-story"><div><p className="eyebrow">ABOUT THE ARTWORK</p><h2>A closer look.</h2></div><div><p>{art.description || "This original artwork is listed directly by the artist. Contact Atnurmi for more details about its story and creation."}</p>{art.note && <aside><strong>Artist&apos;s note</strong><p>{art.note}</p></aside>}</div></section>
    <section className="review-section" id="reviews"><div className="review-heading"><div><p className="eyebrow">COLLECTOR FEEDBACK</p><h2>Ratings &amp; reviews</h2></div><div className="rating-summary"><StarIcon size={24}/><strong>{art.rating ? art.rating.toFixed(1) : "New"}</strong><span>{art.reviews ? `from ${art.reviews} approved reviews` : "No reviews yet"}</span></div></div>{reviews.length ? <div className="review-grid">{reviews.map((review) => <article key={review.id}><div><span className="review-stars" aria-label={`${review.rating} out of 5 stars`}>{"★".repeat(Math.round(review.rating))}{"☆".repeat(5 - Math.round(review.rating))}</span><strong>{review.rating.toFixed(1)}</strong></div><p>“{review.comment}”</p><small>Verified Atnurmi collector</small></article>)}</div> : <div className="review-empty"><StarIcon size={28}/><h3>This artist is building their story.</h3><p>Approved collector feedback will appear here after completed orders.</p></div>}</section>
    {related.length > 0 && <section className="related-section"><div className="section-heading split"><div><p className="eyebrow">YOU MAY ALSO LIKE</p><h2>Related originals.</h2></div><Link href="/explore" className="button outline">Explore all art</Link></div><div className="art-grid related-grid">{related.map((item) => <ArtCard art={item} key={item.id}/>)}</div></section>}
  </main>;
}
