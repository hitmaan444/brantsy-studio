// BRANTSY site settings.
// Fill in the two Supabase values from: Supabase dashboard -> Project Settings -> API.
// The anon key is meant to be public; the database rules (supabase/schema.sql) keep private data safe.
// NEVER put the service_role key here.
window.BRANTSY_CONFIG = {
  supabaseUrl: 'https://burlkeilfcabyxidouom.supabase.co',
  supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImJ1cmxrZWlsZmNhYnl4aWRvdW9tIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc4MDQwODksImV4cCI6MjExMzM4MDA4OX0.EFKbxqsPzZgkn7s4eu8NrjQyxm-PToanS7dDccg26cw',
  facebook: 'https://www.facebook.com/profile.php?id=61597614671197', // BRANTSY Studio Facebook Page (this address opens without a Facebook login; facebook.com/1531522076707051 asks for one)
  messenger: 'https://m.me/1531522076707051', // opens a Messenger chat with the Page
  telegram: 'https://t.me/Brantsy4', // floating chat button on both sites
  metaPixel: '3665775123582522', // Meta Pixel 'BRANTSY websites'; loads only after Accept on the cookie card
  capiUrl: 'https://events.brantsy.com/e' // server copy of the same events (Meta Conversions API), also only after Accept
};
