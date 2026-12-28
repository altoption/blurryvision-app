(function () {
  if (window.location.hostname === "altoption.github.io") {
    var p = window.location.pathname.replace(/^\/blurryvision-app(?=\/|$)/, "") || "/";
    if (p === "/index.html") p = "/";
    window.location.replace("https://blurryvision.app" + p + window.location.search + window.location.hash);
    return;
  }
  if (!window.trustedTypes || !window.trustedTypes.createPolicy) return;
  try {
    window.trustedTypes.createPolicy("default", {
      createScriptURL: function (url) {
        var s = String(url);
        if (s.indexOf("/cdn-cgi/zaraz/") === 0 || s.indexOf(window.location.origin + "/cdn-cgi/zaraz/") === 0) {
          return s;
        }
        throw new TypeError("Blocked untrusted script URL: " + s);
      },
      createHTML: function (html) { return html; },
      createScript: function (script) { return script; }
    });
  } catch (_e) {
    // Policy already defined
  }
})();
