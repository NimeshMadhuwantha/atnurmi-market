"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowIcon } from "./icons";
import { ImagePlaceholder } from "./image-placeholder";

type ProductGalleryProps = { images: string[]; name: string; artist: string; tone: string };

export function ProductGallery({ images, name, artist, tone }: ProductGalleryProps) {
  const gallery = images.filter(Boolean).slice(0, 4);
  const [active, setActive] = useState(0);
  const current = gallery[active];
  const move = (direction: number) => setActive((index) => (index + direction + gallery.length) % gallery.length);

  return <div className="product-gallery">
    <div className="product-primary-image">
      {current ? <>
        <Image className="product-image-backdrop" src={current} alt="" aria-hidden="true" fill priority={active === 0} unoptimized={current.startsWith("data:")} sizes="(max-width: 900px) 100vw, 58vw"/>
        <Image key={current} className="product-image-main" src={current} alt={`${name} by ${artist}, view ${active + 1}`} fill priority={active === 0} unoptimized={current.startsWith("data:")} sizes="(max-width: 900px) 100vw, 58vw"/>
        {gallery.length > 1 && <div className="gallery-controls"><span>{active + 1} / {gallery.length}</span><button type="button" onClick={() => move(-1)} aria-label="Previous artwork image"><ArrowIcon size={17}/></button><button type="button" onClick={() => move(1)} aria-label="Next artwork image"><ArrowIcon size={17}/></button></div>}
      </> : <ImagePlaceholder label={name} tone={tone}/>} 
    </div>
    {gallery.length > 1 && <div className="product-thumbnails" aria-label="Artwork image choices">{gallery.map((image, index) => <button type="button" key={`${image}-${index}`} className={`product-thumb ${index === active ? "active" : ""}`} onClick={() => setActive(index)} aria-label={`Show artwork image ${index + 1}`} aria-pressed={index === active}><Image src={image} alt="" fill unoptimized={image.startsWith("data:")} sizes="180px"/><span>{String(index + 1).padStart(2, "0")}</span></button>)}</div>}
  </div>;
}
