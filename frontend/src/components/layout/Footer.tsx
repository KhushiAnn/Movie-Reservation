import { Link } from "react-router-dom";

export function Footer() {
  return (
    <footer className="border-t border-hairline bg-surface-container-lowest mt-20 relative z-10">
      <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-12 grid grid-cols-2 md:grid-cols-4 gap-8">
        <div className="col-span-2 md:col-span-1">
          <h4 className="font-display text-2xl tracking-wide text-primary mb-2">CineReserve</h4>
          <p className="text-sm text-on-secondary-container max-w-xs leading-relaxed">
            The premier gateway to high-stakes entertainment and cinematic excellence. Book premium seats in
            seconds.
          </p>
        </div>

        <div>
          <h5 className="text-xs font-semibold uppercase tracking-wider text-on-surface mb-3">Navigation</h5>
          <ul className="space-y-2 text-sm text-on-secondary-container">
            <li>
              <Link to="/" className="hover:text-primary transition-colors">
                Movies
              </Link>
            </li>
            <li>
              <Link to="/theatres" className="hover:text-primary transition-colors">
                Theatres
              </Link>
            </li>
            <li>
              <Link to="/favorites" className="hover:text-primary transition-colors">
                Favorites
              </Link>
            </li>
            <li>
              <Link to="/my-bookings" className="hover:text-primary transition-colors">
                My Bookings
              </Link>
            </li>
          </ul>
        </div>

        <div>
          <h5 className="text-xs font-semibold uppercase tracking-wider text-on-surface mb-3">Support</h5>
          <ul className="space-y-2 text-sm text-on-secondary-container">
            <li className="cursor-default opacity-70">Privacy Policy</li>
            <li className="cursor-default opacity-70">Terms of Service</li>
            <li className="cursor-default opacity-70">Help Center</li>
            <li className="cursor-default opacity-70">Contact Us</li>
          </ul>
          <p className="text-[10px] text-on-secondary-container/60 mt-2">(Learning project — not real links)</p>
        </div>

        <div>
          <h5 className="text-xs font-semibold uppercase tracking-wider text-on-surface mb-3">Built With</h5>
          <ul className="space-y-2 text-sm text-on-secondary-container">
            <li>Spring Boot</li>
            <li>PostgreSQL + Redis</li>
            <li>React + Tailwind</li>
            <li>Razorpay</li>
          </ul>
        </div>
      </div>

      <div className="border-t border-hairline">
        <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-5 flex flex-col sm:flex-row justify-between items-center gap-2">
          <p className="text-xs text-on-secondary-container">© 2026 CineReserve. A movie reservation learning project.</p>
          <p className="text-xs text-on-secondary-container/60">Built as a portfolio project — not a real business.</p>
        </div>
      </div>
    </footer>
  );
}
