"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArtCard } from "./art-card";
import { FilterIcon, SearchIcon, XIcon } from "./icons";
import { ModernSelect } from "./modern-select";
import { categories } from "@/lib/data";
import { useArtworks } from "@/hooks/use-artworks";

export function ExploreClient() {
  const { artworks, source } = useArtworks();
  const params = useSearchParams();
  const [category, setCategory] = useState(params.get("category") ?? "All");
  const [queryText, setQueryText] = useState("");
  const [sort, setSort] = useState("featured");
  const [delivery, setDelivery] = useState("All delivery");
  const [size, setSize] = useState("All sizes");
  const [medium, setMedium] = useState("All media");
  const [filtersOpen, setFiltersOpen] = useState(false);

  const visible = useMemo(() => {
    let list = artworks.filter((art) =>
      (category === "All" || art.category === category)
      && `${art.name} ${art.artist} ${art.medium}`.toLowerCase().includes(queryText.toLowerCase())
      && (delivery === "All delivery" || art.delivery.toLowerCase().includes(delivery.toLowerCase()))
      && (size === "All sizes" || art.size.toLowerCase().includes(size.toLowerCase()))
      && (medium === "All media" || art.medium.toLowerCase().includes(medium.toLowerCase()))
    );
    if (sort === "low") list = [...list].sort((a, b) => a.price - b.price);
    if (sort === "high") list = [...list].sort((a, b) => b.price - a.price);
    if (sort === "rating") list = [...list].sort((a, b) => b.rating - a.rating);
    return list;
  }, [artworks, category, queryText, sort, delivery, size, medium]);

  const resetAll = () => {
    setCategory("All"); setQueryText(""); setSort("featured");
    setDelivery("All delivery"); setSize("All sizes"); setMedium("All media");
  };

  return <>
    <div className="category-tabs category-rail">{categories.map((item) => <button type="button" key={item} className={category === item ? "active" : ""} onClick={() => setCategory(item)}>{item}</button>)}</div>
    <div className="discovery-toolbar">
      <label className="discovery-search"><SearchIcon size={20}/><span className="sr-only">Search artworks</span><input value={queryText} onChange={(event) => setQueryText(event.target.value)} placeholder="Search art, artist or medium"/>{queryText && <button type="button" onClick={() => setQueryText("")} aria-label="Clear search"><XIcon size={16}/></button>}</label>
      <div className="discovery-actions">
        <ModernSelect className="sort-menu" label="Sort by" ariaLabel="Sort artwork" value={sort} onValueChange={setSort} options={[{ value: "featured", label: "Featured" }, { value: "low", label: "Price: low first" }, { value: "high", label: "Price: high first" }, { value: "rating", label: "Highest rated" }]}/>
        <button type="button" className={`filters-menu-button ${filtersOpen ? "active" : ""}`} onClick={() => setFiltersOpen(!filtersOpen)} aria-expanded={filtersOpen}><FilterIcon size={18}/> Filters</button>
        <button type="button" className="toolbar-clear" onClick={resetAll}>Reset</button>
      </div>
      {filtersOpen && <div className="filters-dropdown"><div className="filters-dropdown-grid">
        <ModernSelect label="Artwork size" value={size} onValueChange={setSize} options={[{ value: "All sizes", label: "All sizes" }, { value: "A3", label: "A3" }, { value: "60", label: "Medium" }, { value: "75", label: "Statement" }]}/>
        <ModernSelect label="Medium" value={medium} onValueChange={setMedium} options={[{ value: "All media", label: "All media" }, { value: "Graphite", label: "Graphite" }, { value: "Acrylic", label: "Acrylic" }, { value: "Watercolour", label: "Watercolour" }, { value: "Digital", label: "Digital" }]}/>
        <ModernSelect label="Delivery" value={delivery} onValueChange={setDelivery} options={[{ value: "All delivery", label: "All delivery" }, { value: "Free", label: "Free" }, { value: "Cash on delivery", label: "Cash on delivery" }, { value: "Global", label: "Global" }]}/>
      </div><div className="filters-dropdown-foot"><button type="button" onClick={resetAll}>Clear filters</button><button type="button" className="button primary" onClick={() => setFiltersOpen(false)}>Show {visible.length} works</button></div></div>}
    </div>
    <div className="results-line"><p><strong>{visible.length}</strong> original works</p><span>{source === "error" ? "Could not connect to Firebase" : source === "loading" ? "Loading live listings…" : "Live artist listings"}</span></div>
    {visible.length ? <div className="art-grid explore-grid">{visible.map((art) => <ArtCard art={art} key={art.id}/>)}</div> : <div className="empty-state"><SearchIcon size={40}/><h2>No artwork published yet.</h2><p>Approved artists&apos; live listings will appear here.</p></div>}
  </>;
}
