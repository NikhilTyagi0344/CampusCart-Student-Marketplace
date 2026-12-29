import { AlertTriangle, CheckCircle2, MapPin, ShieldCheck } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import { CAMPUS_PICKUP_LOCATIONS } from '../utils/categoryIcons';

export default function SafetyGuidelinesPage() {
  return (
    <MainLayout>
      <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-brand-primary dark:bg-emerald-950">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <h1 className="mt-4 font-heading text-3xl font-extrabold text-brand-navy dark:text-white">
            Campus Safety Guidelines
          </h1>
          <p className="mt-2 text-sm text-brand-muted">
            Follow these best practices to ensure safe, transparent campus handoffs.
          </p>
        </div>

        <div className="mt-8 grid gap-6 md:grid-cols-2">
          <div className="cc-card p-6">
            <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-brand-navy dark:text-white">
              <CheckCircle2 className="h-5 w-5 text-brand-primary" />
              Buyer Meetup Checklist
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-brand-muted dark:text-slate-300">
              <li>• Always meet at daytime public campus spots with CCTV/foot traffic.</li>
              <li>• Power on laptops, calculators, or headphones and test keys/audio before paying.</li>
              <li>• Never pay advances or scan unknown QR links prior to seeing the product.</li>
              <li>• Keep all price negotiations inside CampusCart chat for record clarity.</li>
            </ul>
          </div>

          <div className="cc-card p-6">
            <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-brand-navy dark:text-white">
              <AlertTriangle className="h-5 w-5 text-brand-accent" />
              Prohibited & Restricted Items
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-brand-muted dark:text-slate-300">
              <li>• Hazardous lab chemicals, restricted equipment, or sharp weapons.</li>
              <li>• Counterfeit textbooks, stolen college property, or pirated software keys.</li>
              <li>• Prescription medicines, tobacco, alcohol, or banned hostel appliances.</li>
              <li>• Use the &ldquo;Report Listing&rdquo; button immediately to alert moderators.</li>
            </ul>
          </div>
        </div>

        <div className="mt-6 cc-card p-6">
          <h2 className="flex items-center gap-2 font-heading text-lg font-bold text-brand-navy dark:text-white">
            <MapPin className="h-5 w-5 text-brand-primary" />
            Recommended Verified Campus Pickup Zones
          </h2>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {CAMPUS_PICKUP_LOCATIONS.map((spot) => (
              <div
                key={spot}
                className="flex items-center gap-2 rounded-xl bg-emerald-50/70 px-3.5 py-2.5 text-sm font-medium text-brand-dark dark:bg-emerald-950/40 dark:text-emerald-300"
              >
                <MapPin className="h-4 w-4 shrink-0 text-brand-primary" />
                {spot}
              </div>
            ))}
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
