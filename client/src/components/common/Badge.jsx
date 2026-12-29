const CONDITION_STYLES = {
  'Brand New': 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  'Like New': 'bg-teal-100 text-teal-800 dark:bg-teal-950 dark:text-teal-300',
  Good: 'bg-sky-100 text-sky-800 dark:bg-sky-950 dark:text-sky-300',
  Fair: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  Used: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

const STATUS_STYLES = {
  available: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  draft: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  reserved: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  sold: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
  Pending: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  Accepted: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  'Ready for Pickup': 'bg-purple-100 text-purple-800 dark:bg-purple-950 dark:text-purple-300',
  Completed: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  Cancelled: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
  Countered: 'bg-orange-100 text-orange-800 dark:bg-orange-950 dark:text-orange-300',
  Rejected: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
  Withdrawn: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  Expired: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  approved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  pending: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  rejected: 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300',
  Resolved: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  Dismissed: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
};

export function ConditionBadge({ condition }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
        CONDITION_STYLES[condition] || CONDITION_STYLES.Good
      }`}
    >
      {condition}
    </span>
  );
}

export function StatusBadge({ status }) {
  const label =
    status === 'available'
      ? 'Available'
      : status === 'draft'
      ? 'Draft'
      : status === 'reserved'
      ? 'Reserved'
      : status === 'sold'
      ? 'Sold'
      : status === 'approved'
      ? 'Approved'
      : status === 'pending'
      ? 'Pending Review'
      : status === 'rejected'
      ? 'Rejected'
      : status;

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
        STATUS_STYLES[status] || 'bg-slate-100 text-slate-700'
      }`}
    >
      {label}
    </span>
  );
}
