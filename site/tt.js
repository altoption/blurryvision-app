(function () {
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
