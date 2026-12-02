// Shared by every page: demo accounts and login.
// Accounts live in this browser's localStorage only (no server). Passwords are
// stored as a salted SHA-256 hash, never as plain text. This is fine for a class
// demo, but it is NOT real security; a real site needs a backend (Step 2).
var ACMAuth = (function () {
  var ACCOUNTS_KEY = "acmAccounts";            // localStorage: all registered members
  var SESSION_KEY = "acmCurrentUser";          // sessionStorage: who is logged in (this tab)
  var PENDING_KEY = "acmPendingApplication";   // sessionStorage: application awaiting confirmation

  function load(storage, key, fallback) {
    try {
      var raw = storage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
      return fallback;
    }
  }

  function save(storage, key, value) {
    storage.setItem(key, JSON.stringify(value));
  }

  function normalize(username) {
    return String(username || "").trim().toLowerCase();
  }

  function has(object, key) {
    return Object.prototype.hasOwnProperty.call(object, key);
  }

  function toHex(bytes) {
    return Array.prototype.map.call(new Uint8Array(bytes), function (b) {
      return ("0" + b.toString(16)).slice(-2);
    }).join("");
  }

  function newSalt() {
    var bytes = new Uint8Array(16);
    window.crypto.getRandomValues(bytes);
    return toHex(bytes);
  }

  function hashPassword(password, salt) {
    if (!window.crypto || !window.crypto.subtle) {
      return Promise.reject(new Error(
        "Open the site with Live Server (http://127.0.0.1...) so passwords can be protected."));
    }
    var data = new TextEncoder().encode(salt + ":" + password);
    return window.crypto.subtle.digest("SHA-256", data).then(toHex);
  }

  function userExists(username) {
    return has(load(localStorage, ACCOUNTS_KEY, {}), normalize(username));
  }

  // Register page: keep the application (and a hash of the password) until it is confirmed.
  function savePending(profile, password) {
    return Promise.resolve().then(function () {
      var salt = newSalt();
      return hashPassword(password, salt).then(function (hash) {
        save(sessionStorage, PENDING_KEY, { profile: profile, salt: salt, hash: hash });
      });
    });
  }

  function getPending() {
    return load(sessionStorage, PENDING_KEY, null);
  }

  // Confirm page: turn the pending application into a real account and log it in.
  // Returns "" on success, or an error message.
  function finishRegistration() {
    try {
      var pending = getPending();
      if (!pending) {
        return "We couldn't find your application. Please fill out the form again.";
      }
      var key = normalize(pending.profile.username);
      var accounts = load(localStorage, ACCOUNTS_KEY, {});
      if (has(accounts, key)) {
        return "That username was just taken. Please edit your application and choose another.";
      }
      accounts[key] = {
        username: pending.profile.username,
        salt: pending.salt,
        hash: pending.hash,
        profile: pending.profile,
        created: new Date().toISOString()
      };
      save(localStorage, ACCOUNTS_KEY, accounts);
      sessionStorage.setItem(SESSION_KEY, key);
      sessionStorage.removeItem(PENDING_KEY);
      return "";
    } catch (error) {
      return "We couldn't save your account: " + error.message;
    }
  }

  // Landing page: resolves to true (logged in) or false (wrong username or password).
  function login(username, password) {
    var key = normalize(username);
    var accounts = load(localStorage, ACCOUNTS_KEY, {});
    if (!has(accounts, key)) { return Promise.resolve(false); }
    var account = accounts[key];
    return hashPassword(password, account.salt).then(function (hash) {
      if (hash !== account.hash) { return false; }
      sessionStorage.setItem(SESSION_KEY, key);
      return true;
    });
  }

  // Name of the logged-in member, or null.
  function currentUser() {
    try {
      var key = sessionStorage.getItem(SESSION_KEY);
      var accounts = load(localStorage, ACCOUNTS_KEY, {});
      return key && has(accounts, key) ? accounts[key].username : null;
    } catch (error) {
      return null;
    }
  }

  // Members-only pages call this first.
  function requireLogin() {
    if (!currentUser()) { window.location.replace("index.html"); }
  }

  function logout() {
    try { sessionStorage.removeItem(SESSION_KEY); } catch (error) { /* ignore */ }
  }

  return {
    userExists: userExists,
    savePending: savePending,
    getPending: getPending,
    finishRegistration: finishRegistration,
    login: login,
    currentUser: currentUser,
    requireLogin: requireLogin,
    logout: logout
  };
})();
