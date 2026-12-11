
// Connect StudySyn to Supabase

const SUPABASE_URL = "PASTE_YOUR_PROJECT_URL";

const SUPABASE_PUBLISHABLE_KEY =
    "PASTE_YOUR_PUBLISHABLE_KEY";

// Create Supabase client

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

console.log("StudySyn connected to Supabase!");
