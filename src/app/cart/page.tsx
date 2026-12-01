import type { Metadata } from "next";import { SavedItems } from "@/components/saved-items";
export const metadata:Metadata={title:"Your Cart",robots:{index:false,follow:false}};
export default function CartPage(){return <main className="page-main account-page"><header className="account-header saved-page-header"><p className="eyebrow">YOUR SELECTION</p><h1>Shopping cart</h1><p>Review your original artworks, remove anything you no longer need, and keep discovering.</p></header><section className="section saved-section"><SavedItems type="cart"/></section></main>}

