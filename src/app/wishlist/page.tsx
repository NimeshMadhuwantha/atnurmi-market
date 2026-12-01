import type { Metadata } from "next";import { SavedItems } from "@/components/saved-items";
export const metadata:Metadata={title:"Wishlist",robots:{index:false,follow:false}};
export default function WishlistPage(){return <main className="page-main account-page"><header className="account-header saved-page-header"><p className="eyebrow">SAVED FOR LATER</p><h1>Your wishlist</h1><p>A considered collection of artworks you love, ready whenever inspiration becomes a decision.</p></header><section className="section saved-section"><SavedItems type="wishlist"/></section></main>}

