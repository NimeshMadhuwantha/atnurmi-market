import Link from "next/link";
import { FacebookIcon, GlobeIcon, LinkedInIcon, MailIcon, WhatsAppIcon } from "./icons";
import { BrandMark } from "./brand-mark";

const socialLinks = [
  { label: "WhatsApp", href: "https://wa.me/94769963432", Icon: WhatsAppIcon },
  { label: "Facebook", href: "https://www.facebook.com/atnurmi", Icon: FacebookIcon },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/atnurmi", Icon: LinkedInIcon },
  { label: "Atnurmi website", href: "https://www.atnurmi.com", Icon: GlobeIcon },
];

export function Footer() {
  return <footer className="site-footer">
    <div className="footer-main">
      <div className="footer-intro"><Link href="/" className="brand footer-brand"><BrandMark size={38}/><span>ATNURMI</span><small>MARKETPLACE</small></Link><p>Original artwork and direct connections with independent artists.</p><div className="footer-socials">{socialLinks.map(({ label, href, Icon }) => <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} title={label}><Icon size={18}/></a>)}</div></div>
      <nav className="footer-links" aria-label="Marketplace links"><h2>Marketplace</h2><Link href="/explore">Explore art</Link><Link href="/artist-gigs">Meet artists</Link><Link href="/wishlist">Wishlist</Link><Link href="/cart">Cart</Link></nav>
      <nav className="footer-links" aria-label="Atnurmi links"><h2>Atnurmi</h2><Link href="/about">About us</Link><Link href="/orders">Track orders</Link><Link href="/about#join">Join as an artist</Link><a href="https://www.atnurmi.com" target="_blank" rel="noreferrer">Main website</a></nav>
      <div className="footer-contact"><p className="eyebrow">CONTACT US</p><h2>Let&apos;s talk about art.</h2><p>Questions about a piece, artist, or delivery? Send us an email and our team will help.</p><a className="button footer-email" href="https://mail.google.com/mail/?view=cm&fs=1&to=atnurmi.info@gmail.com" target="_blank" rel="noreferrer"><MailIcon size={17}/> Email atnurmi.info@gmail.com</a></div>
    </div>
    <div className="footer-bottom"><span>© 2026 Atnurmi Marketplace. All rights reserved.</span><span>Made in Sri Lanka · Created for art everywhere.</span></div>
  </footer>;
}
