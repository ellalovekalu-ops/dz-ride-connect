import { Link } from "@tanstack/react-router";
import { Logo } from "./Logo";

export function SiteFooter() {
  return (
    <footer className="bg-navy-deep text-navy-foreground">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div className="md:col-span-2">
          <Logo tone="light" />
          <p className="mt-4 max-w-sm text-sm text-navy-foreground/65">
            Cars, keke and motorcycles on demand — in all 36 states and the FCT.
          </p>
        </div>
        <div>
          <h4 className="text-sm font-bold uppercase tracking-widest text-orange">Ride</h4>
          <ul className="mt-4 space-y-2 text-sm text-navy-foreground/75">
            <li><Link to="/book" className="hover:text-navy-foreground">Book a ride</Link></li>
            <li><Link to="/customer" className="hover:text-navy-foreground">Rider dashboard</Link></li>
          </ul>
        </div>
        <div>
          <h4 className="text-sm font-bold uppercase tracking-widest text-orange">Earn</h4>
          <ul className="mt-4 space-y-2 text-sm text-navy-foreground/75">
            <li><Link to="/driver" className="hover:text-navy-foreground">Drive with DZ</Link></li>
            <li><Link to="/owner" className="hover:text-navy-foreground">List your vehicles</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-navy-foreground/10 py-6 text-center text-xs text-navy-foreground/50">
        © {new Date().getFullYear()} DZ Transportations. Made in Nigeria.
      </div>
    </footer>
  );
}
