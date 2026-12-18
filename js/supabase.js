// Connect StudySyn to Supabase

const SUPABASE_URL =
    "https://mldgbnwxhkqzfjqgckoe.supabase.co";

const SUPABASE_PUBLISHABLE_KEY =
    "YOUR_EXISTING_PUBLISHABLE_KEY";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

console.log("StudySyn connected to Supabase!");
