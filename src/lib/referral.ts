// Referral storage key shared between /join (captures ref) and
// /auth/complete-profile (reads ref to set referred_by).
// Lives in /lib so it can be imported into Next.js page files
// without violating the page-export contract.

export const REFERRAL_STORAGE_KEY = "plusone.referral_code";
