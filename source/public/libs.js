/* Where the app's code libraries come from.
   After running tools/vendor_libs.py they are served from this site's own /vendor folder (checked against npm's
   published fingerprints when downloaded); until then the pinned versions are loaded from their public CDNs. */
(function () {
  var own = (window.FA_CONFIG || {}).selfHostedLibs === true, up = /\/app\//.test(location.pathname) ? "../" : "";
  window.FA_LIB = own
    ? { supabase: up + "vendor/supabase.js", jspdf: up + "vendor/jspdf.umd.min.js", xlsx: up + "vendor/xlsx.full.min.js" }
    : { supabase: "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.js",
        jspdf: "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js",
        xlsx: "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js" };
  // the portal needs the database library before its own scripts run
  if (document.currentScript && document.currentScript.dataset.db === "1") document.write('<script src="' + window.FA_LIB.supabase + '"><\/script>');
})();
