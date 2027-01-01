/**
 * Egygram Pixel JS Event SDK v1.0
 * Production Attribution, Consent Management & Event Deduplication Engine
 *
 * Usage:
 *   <script async src="https://egygram.com/pixel.js"></script>
 *   <script>
 *     window.egygramPixel = window.egygramPixel || function(){ (window.egygramPixel.q = window.egygramPixel.q || []).push(arguments); };
 *     egygramPixel('consent', 'grant'); // or 'revoke'
 *     egygramPixel('init', 'EGY-PX-XXXXXXXX');
 *     egygramPixel('track', 'PageView');
 *     egygramPixel('track', 'Purchase', { value: 450.00, currency: 'EGP', event_id: 'ord_10042' });
 *   </script>
 */
(function (win, doc) {
  "use strict";

  var DEFAULT_ENDPOINT = "https://sfuqwgaholbywnbhfggv.supabase.co/functions/v1/pixel-ingest";
  var CLID_STORAGE_KEY = "_eg_clid";
  var CLID_EXP_KEY = "_eg_clid_exp";
  var CONSENT_STORAGE_KEY = "_eg_px_consent";
  var UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  var STANDARD_EVENTS = {
    PageView: true,
    ViewContent: true,
    Lead: true,
    AddToCart: true,
    Purchase: true,
    CompleteRegistration: true,
    Subscribe: true,
  };

  var state = {
    pixelCode: "",
    endpoint: DEFAULT_ENDPOINT,
    consentGranted: true,
    initialized: false,
    sentKeys: {},
  };

  function safeStorageGet(key) {
    try {
      return win.localStorage ? win.localStorage.getItem(key) : null;
    } catch (_e) {
      return null;
    }
  }

  function safeStorageSet(key, val) {
    try {
      if (win.localStorage) win.localStorage.setItem(key, val);
    } catch (_e) {
      // Ignore Safari private mode / storage quota exceptions
    }
  }

  function safeStorageRemove(key) {
    try {
      if (win.localStorage) win.localStorage.removeItem(key);
    } catch (_e) {
      // Ignore
    }
  }

  function captureEgclidFromUrl() {
    if (!state.consentGranted) return null;
    try {
      var params = new URLSearchParams(win.location.search || "");
      var clid = (params.get("egclid") || "").trim();
      if (UUID_RE.test(clid)) {
        var exp = String(Date.now() + 7 * 24 * 60 * 60 * 1000);
        safeStorageSet(CLID_STORAGE_KEY, clid);
        safeStorageSet(CLID_EXP_KEY, exp);
        return clid;
      }
      var stored = safeStorageGet(CLID_STORAGE_KEY);
      var storedExp = Number(safeStorageGet(CLID_EXP_KEY) || "0");
      if (stored && UUID_RE.test(stored) && storedExp > Date.now()) {
        return stored;
      }
      if (storedExp && storedExp <= Date.now()) {
        safeStorageRemove(CLID_STORAGE_KEY);
        safeStorageRemove(CLID_EXP_KEY);
      }
    } catch (_e) {
      return null;
    }
    return null;
  }

  function generateEventId() {
    var rnd = "";
    if (win.crypto && win.crypto.getRandomValues) {
      var arr = new Uint32Array(2);
      win.crypto.getRandomValues(arr);
      rnd = arr[0].toString(36) + arr[1].toString(36);
    } else {
      rnd = Math.random().toString(36).slice(2, 12);
    }
    return "eg_ev_" + Date.now().toString(36) + "_" + rnd;
  }

  function dispatchEvent(eventName, rawParams, isCustom) {
    if (!state.initialized || !state.pixelCode) return;
    if (!state.consentGranted) return;

    var cleanName = String(eventName || "").trim();
    if (!cleanName || !/^[A-Za-z][A-Za-z0-9_]{1,48}$/.test(cleanName)) return;
    if (!isCustom && !STANDARD_EVENTS[cleanName]) {
      // Allow custom events via trackCustom or standard track cleanly
    }

    var params = rawParams && typeof rawParams === "object" ? rawParams : {};
    var eventId = String(params.event_id || params.eventId || generateEventId()).trim();
    var dedupKey = state.pixelCode + ":" + cleanName + ":" + eventId;
    if (state.sentKeys[dedupKey]) return;
    state.sentKeys[dedupKey] = true;

    var valueMajor = Number(params.value || 0);
    var valueCents =
      typeof params.value_cents === "number"
        ? Math.max(0, Math.round(params.value_cents))
        : Number.isFinite(valueMajor) && valueMajor > 0
          ? Math.round(valueMajor * 100)
          : 0;

    var currency = String(params.currency || "EGP").trim().toUpperCase();
    var egclid = captureEgclidFromUrl();

    var metadata = {};
    var keys = Object.keys(params);
    for (var i = 0; i < keys.length && i < 12; i += 1) {
      var k = keys[i];
      if (k === "value" || k === "value_cents" || k === "currency" || k === "event_id" || k === "eventId") {
        continue;
      }
      var v = params[k];
      if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
        metadata[k] = v;
      }
    }

    var payload = JSON.stringify({
      pixelCode: state.pixelCode,
      eventName: cleanName,
      eventId: eventId,
      egclid: egclid,
      valueCents: valueCents,
      currency: currency,
      pageUrl: win.location ? win.location.href : "",
      consentGranted: state.consentGranted,
      source: "browser",
      metadata: metadata,
    });

    try {
      win.fetch(state.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
        mode: "cors",
      }).catch(function () {});
    } catch (_e) {
      // Fail silently on older user agents so host page is never disrupted
    }
  }

  function handleCommand(cmd, arg1, arg2) {
    var action = String(cmd || "").trim();
    if (action === "consent") {
      var granted = String(arg1 || "").toLowerCase() !== "revoke" && arg1 !== false;
      state.consentGranted = granted;
      safeStorageSet(CONSENT_STORAGE_KEY, granted ? "1" : "0");
      if (!granted) {
        safeStorageRemove(CLID_STORAGE_KEY);
        safeStorageRemove(CLID_EXP_KEY);
      } else {
        captureEgclidFromUrl();
      }
      return;
    }

    if (action === "init") {
      state.pixelCode = String(arg1 || "").trim().toUpperCase();
      var opts = arg2 && typeof arg2 === "object" ? arg2 : {};
      if (opts.endpoint && typeof opts.endpoint === "string") {
        state.endpoint = opts.endpoint;
      }
      var savedConsent = safeStorageGet(CONSENT_STORAGE_KEY);
      if (savedConsent === "0") {
        state.consentGranted = false;
      } else if (opts.defaultConsent === false && savedConsent !== "1") {
        state.consentGranted = false;
      }
      state.initialized = Boolean(state.pixelCode);
      captureEgclidFromUrl();
      return;
    }

    if (action === "track") {
      dispatchEvent(arg1, arg2, false);
      return;
    }

    if (action === "trackCustom") {
      dispatchEvent(arg1, arg2, true);
    }
  }

  var existing = win.egygramPixel;
  var queue = existing && Array.isArray(existing.q) ? existing.q.slice() : [];

  var api = function () {
    handleCommand(arguments[0], arguments[1], arguments[2]);
  };
  api.version = "1.0.0";
  api.loaded = true;
  win.egygramPixel = api;

  for (var i = 0; i < queue.length; i += 1) {
    var item = queue[i];
    if (item && item.length) {
      handleCommand(item[0], item[1], item[2]);
    }
  }
})(window, document);
