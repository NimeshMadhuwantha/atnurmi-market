import type { Metadata } from "next";
import { ArtManager } from "@/components/art-manager";
export const metadata: Metadata = { title: "My Art", robots: { index:false,follow:false } };
export default function MyArtsPage(){return <main className="page-main account-page studio-page"><header className="account-header studio-page-header"><div className="studio-page-heading"><p className="eyebrow">ARTIST STUDIO</p><h1>My artwork</h1><p>Create, edit, and monitor every original available in your marketplace collection.</p></div><span className="studio-live-badge"><i/> Collection live</span></header><section className="section studio-manager-section"><ArtManager/></section></main>}

