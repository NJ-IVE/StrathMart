// Labels and badge styles shared by listing cards and pages.
export const CONDITION_LABELS = { new: 'New', used: 'Used', refurbished: 'Refurbished' };

// Condition is shown as a small sticker; each has its own fill so it never relies on colour alone (the word is always shown).
export const CONDITION_STYLES = {
  new: 'bg-mint text-ink',
  used: 'bg-paleyellow text-ink',
  refurbished: 'bg-card text-ink border-2 border-dashed border-ink/50',
};

export const STATUS_STYLES = {
  draft: 'bg-soft text-ink',
  active: 'bg-mint text-success',
  sold: 'bg-ink text-cream',
  removed: 'bg-danger-soft text-danger',
};
