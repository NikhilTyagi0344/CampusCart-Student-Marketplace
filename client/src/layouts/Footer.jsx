import { Link } from 'react-router-dom';
import BrandLogo from '../components/brand/BrandLogo';

export default function Footer() {
  return (
    <footer className="border-t border-brand-border bg-white pb-20 pt-12 md:pb-12 dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-4">
          <div>
            <BrandLogo showTagline />
            <p className="mt-4 text-sm leading-relaxed text-brand-muted dark:text-slate-400">
              A trusted peer-to-peer student marketplace built for buying and selling textbooks,
              calculators, laptops, cycles, and hostel essentials safely inside your college campus.
            </p>
          </div>

          <div>
            <h4 className="font-heading text-sm font-bold uppercase tracking-wider text-brand-navy dark:text-white">
              Marketplace
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-brand-muted dark:text-slate-400">
              <li>
                <Link to="/explore" className="hover:text-brand-primary">
                  Explore All Products
                </Link>
              </li>
              <li>
                <Link to="/categories/academic-books" className="hover:text-brand-primary">
                  Academic & Engineering Books
                </Link>
              </li>
              <li>
                <Link to="/categories/laptops" className="hover:text-brand-primary">
                  Laptops & Smartphones
                </Link>
              </li>
              <li>
                <Link to="/categories/scientific-calculators" className="hover:text-brand-primary">
                  Scientific Calculators
                </Link>
              </li>
              <li>
                <Link to="/sell" className="hover:text-brand-primary">
                  Sell an Item
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading text-sm font-bold uppercase tracking-wider text-brand-navy dark:text-white">
              Student Resources
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-brand-muted dark:text-slate-400">
              <li>
                <Link to="/about" className="hover:text-brand-primary">
                  About CampusCart
                </Link>
              </li>
              <li>
                <Link to="/help" className="hover:text-brand-primary">
                  Help & FAQ
                </Link>
              </li>
              <li>
                <Link to="/safety" className="hover:text-brand-primary">
                  Campus Safety Guidelines
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="hover:text-brand-primary">
                  Student Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-heading text-sm font-bold uppercase tracking-wider text-brand-navy dark:text-white">
              Portals
            </h4>
            <ul className="mt-3 space-y-2 text-sm text-brand-muted dark:text-slate-400">
              <li>
                <Link to="/login" className="hover:text-brand-primary">
                  Student Login
                </Link>
              </li>
              <li>
                <Link to="/register" className="hover:text-brand-primary">
                  Student Registration
                </Link>
              </li>
              <li>
                <Link to="/admin/login" className="hover:text-brand-primary">
                  Administrator Login
                </Link>
              </li>
              <li className="pt-1 text-xs">
                Offline Campus Pickup • Cash / UPI on Meet
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-slate-100 pt-6 text-xs text-brand-muted sm:flex-row dark:border-slate-800 dark:text-slate-400">
          <p>© {new Date().getFullYear()} CampusCart – Student Marketplace. Developed by Nikhil Tyagi.</p>
          <p>Buy Smart. Sell Easy. Stay Connected.</p>
        </div>
      </div>
    </footer>
  );
}
