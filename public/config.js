window.FA_CONFIG = {
  supabaseUrl: "https://xyxariwpyqtarqdmqqbb.supabase.co",
  supabaseAnonKey: "sb_publishable_dRudFG07FLf-4FwiMrkRKQ_twJEW6Ww",
  loginDomain: "fauzan-academy.app",   // used to build logins for students (STU-001) and phone-only parents; never emailed
  vapidPublicKey: "",       // optional: enables push notifications (README step 8)
  turnstileSiteKey: "",     // optional: Cloudflare Turnstile bot check on sign-in (README security step)
  allowDemo: false,         // keep false on your real site; true only shows a sample-data demo when Supabase isn't connected
  appPath: "/app/",         // where the portal lives on your site
  selfHostedLibs: true     // set to true by tools/vendor_libs.py once the code libraries are served from this site
};
