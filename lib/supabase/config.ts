// Both values are public by design: they reach every visitor's browser, and the
// database's access rules decide what each user can see. Never put a secret key here.
export const SUPABASE_URL = process.env.SUPABASE_URL || "https://mzftbhubcqwylngdvube.supabase.co";
export const SUPABASE_KEY = process.env.SUPABASE_PUBLISHABLE_KEY || "sb_publishable_CQBC0ba5J4JEnxrcvyyS9g_VPA9A74a";
