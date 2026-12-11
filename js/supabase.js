
// Connect StudySyn to Supabase

const SUPABASE_URL = "https://mldgbnwxhkqzfjqgckoe.supabase.co ";

const SUPABASE_PUBLISHABLE_KEY =
    "sb_publishable_IKQq5yJVyLy0ynirwmnnrA_LfEIN6AT
";

// Create Supabase client

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_PUBLISHABLE_KEY
);

console.log("StudySyn connected to Supabase!");
