import { Link } from 'react-router-dom';
import { GraduationCap, Leaf, ShieldCheck, Users } from 'lucide-react';
import MainLayout from '../layouts/MainLayout';
import Button from '../components/common/Button';

export default function AboutUsPage() {
  return (
    <MainLayout>
      <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3.5 py-1 text-xs font-bold text-brand-primary dark:bg-emerald-950">
            <GraduationCap className="h-4 w-4" />
            About CampusCart
          </span>
          <h1 className="mt-4 font-heading text-3xl font-extrabold text-brand-navy sm:text-4xl dark:text-white">
            Buy Smart. Sell Easy. Stay Connected.
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-base text-brand-muted dark:text-slate-300">
            CampusCart is a dedicated college student marketplace designed to make textbooks,
            calculators, laptops, bicycles, and hostel essentials affordable and reusable within the
            campus community.
          </p>
        </div>

        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            {
              icon: Users,
              title: 'Peer-to-Peer Campus Trust',
              desc: 'Trade directly with fellow students verified by college roll numbers, branches, and verified transaction ratings.',
            },
            {
              icon: ShieldCheck,
              title: 'Zero Commission, Offline Payment',
              desc: 'No shipping charges or middleman fees. Inspect products face-to-face at familiar campus spots before paying via Cash or UPI.',
            },
            {
              icon: Leaf,
              title: 'Sustainable Student Economy',
              desc: 'Extend the life of engineering textbooks, drafters, lab coats, and dorm furniture across graduating batches.',
            },
          ].map((card) => (
            <div key={card.title} className="cc-card p-6">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-brand-primary dark:bg-emerald-950">
                <card.icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 font-heading text-lg font-bold text-brand-navy dark:text-white">
                {card.title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-brand-muted dark:text-slate-400">
                {card.desc}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-10 cc-card flex flex-wrap items-center justify-between gap-4 p-6 sm:p-8">
          <div>
            <h3 className="font-heading text-xl font-bold text-brand-navy dark:text-white">
              Ready to explore campus deals?
            </h3>
            <p className="mt-1 text-sm text-brand-muted">
              Browse 15 categories or list items from your hostel room in under two minutes.
            </p>
          </div>
          <div className="flex gap-3">
            <Link to="/explore">
              <Button variant="primary">Start Shopping</Button>
            </Link>
            <Link to="/sell">
              <Button variant="accent">Sell an Item</Button>
            </Link>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
