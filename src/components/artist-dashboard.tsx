"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArtCard } from "./art-card";
import { EditIcon, GridIcon, OrdersIcon, PackageIcon, StarIcon } from "./icons";
import { useApp } from "./app-provider";
import type { Artwork } from "@/lib/data";
import { formatPrice } from "@/lib/data";

type Order = { id: string; status: string; total: number; artworkName: string };

export function ArtistDashboard() {
  const { user, accountRole } = useApp();
  const [artworks, setArtworks] = useState<Artwork[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [profile, setProfile] = useState<Record<string, unknown>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user || accountRole !== "artist") return;
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const response = await fetch("/api/artist/dashboard", { cache: "no-store", headers: { Authorization: `Bearer ${await user!.getIdToken()}` } });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error ?? "Unable to load the artist dashboard.");
        if (!active) return;
        setArtworks((result.artworks ?? []).map((item: Artwork) => ({ ...item, tone: "ocean" })));
        setOrders(result.orders ?? []);
        setProfile(result.profile ?? {});
      } catch (cause) {
        if (active) setError(cause instanceof Error ? cause.message : "Unable to load the artist dashboard.");
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => { active = false; };
  }, [user, accountRole]);

  if (!user || accountRole !== "artist") return <main className="page-main"><div className="empty-state"><h1>Artist access required</h1><p>Use the About Us page to request artist access.</p><Link className="button primary" href="/about#join">Request access</Link></div></main>;
  if (loading) return <main className="page-main"><div className="empty-state"><h1>Loading artist dashboard…</h1></div></main>;
  if (error) return <main className="page-main"><div className="empty-state"><h1>Dashboard unavailable</h1><p>{error}</p><button className="button primary" onClick={() => window.location.reload()}>Try again</button></div></main>;

  const active = orders.filter((item) => !["received", "cancelled"].includes(item.status));
  const earnings = orders.filter((item) => ["delivered", "received"].includes(item.status)).reduce((sum, item) => sum + item.total, 0);
  const artLimit = Number(profile.artworkLimit ?? 10);

  return <main className="page-main dashboard-page">
    <header className="dashboard-header studio-dashboard-header"><div><p className="eyebrow">ARTIST STUDIO</p><h1>Welcome, {String(profile.displayName ?? user.displayName ?? "Artist")}.</h1><p>Your live marketplace activity, orders, and studio capacity in one place.</p></div><span className="studio-live-badge"><i/> Studio online</span></header>
    <section className="stat-grid studio-stat-grid"><div><span>ARTWORKS</span><strong>{artworks.length} <small>/ {artLimit}</small></strong><p>{Math.max(0, artLimit - artworks.length)} listing spaces available</p><GridIcon/></div><div><span>ACTIVE ORDERS</span><strong>{active.length}</strong><p>Orders requiring progress</p><OrdersIcon/></div><div><span>COMPLETED SALES</span><strong>{formatPrice(earnings)}</strong><p>Delivered and received orders</p><PackageIcon/></div><div><span>AVERAGE RATING</span><strong>{Number(profile.rating ?? 0).toFixed(1)}</strong><p>{Number(profile.reviewCount ?? 0)} approved reviews</p><StarIcon/></div></section>
    <section className="dashboard-split studio-dashboard-split"><div className="dashboard-panel studio-orders-panel"><div className="panel-heading"><div><p className="eyebrow">ACTION NEEDED</p><h2>Current orders</h2></div><Link href="/seller/orders">View all orders</Link></div>{active.length ? active.slice(0, 4).map((order) => <div className="order-row" key={order.id}><span>#{order.id.slice(0, 8)}</span><strong>{order.artworkName}</strong><i>{order.status}</i><small>{formatPrice(order.total)}</small></div>) : <div className="studio-panel-empty"><span><OrdersIcon size={22}/></span><div><strong>Your order queue is clear</strong><p>New collector orders will appear here.</p></div></div>}</div><div className="dashboard-panel quick-panel studio-quick-panel"><div className="quick-panel-title"><span><GridIcon size={20}/></span><div><p className="eyebrow">QUICK ACTIONS</p><h2>Keep the studio moving.</h2></div></div><div className="studio-quick-actions"><Link href="/my-arts" className="studio-quick-action primary"><span><GridIcon size={20}/></span><div><strong>Add new artwork</strong><small>Create a marketplace listing</small></div></Link><Link href="/my-arts" className="studio-quick-action"><span><EditIcon size={20}/></span><div><strong>Manage listings</strong><small>Edit or remove published work</small></div></Link></div><div className="limit-meter studio-limit-meter"><div><span>Studio capacity</span><strong>{artworks.length} / {artLimit}</strong></div><span><i style={{ width: `${Math.min(100, artworks.length / artLimit * 100)}%` }}/></span><p>{Math.max(0, artLimit - artworks.length)} artwork spaces still available</p></div></div></section>
    <section className="section dashboard-art"><div className="panel-heading"><div><p className="eyebrow">YOUR LISTINGS</p><h2>Recently active</h2></div><Link href="/my-arts">Manage all listings</Link></div>{artworks.length ? <div className="art-grid">{artworks.slice(0, 3).map((art) => <ArtCard art={art} key={art.id} compact variant="artist"/>)}</div> : <div className="studio-panel-empty"><span><GridIcon size={22}/></span><div><strong>No artwork published yet</strong><p>Add your first original to begin your collection.</p></div></div>}</section>
  </main>;
}
