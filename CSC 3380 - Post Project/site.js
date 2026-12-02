// Shared by every page: mobile menu toggle.
document.documentElement.classList.add("js");

document.addEventListener("DOMContentLoaded", function () {
  var button = document.querySelector(".menuToggle");
  var nav = document.getElementById("siteNav");
  if (!button || !nav) { return; }

  function setOpen(open) {
    nav.classList.toggle("open", open);
    button.setAttribute("aria-expanded", String(open));
  }

  button.addEventListener("click", function () {
    setOpen(!nav.classList.contains("open"));
  });

  // Close the menu after choosing a link (phones)
  nav.addEventListener("click", function (event) {
    if (event.target.tagName === "A") { setOpen(false); }
  });

  // Underline the link for the section you chose.
  // Only links to sections on this same page are managed here.
  var sectionLinks = Array.prototype.filter.call(nav.querySelectorAll("a"), function (a) {
    return a.hash &&
           a.pathname === window.location.pathname &&
           document.getElementById(a.hash.slice(1));
  });

  function markCurrent(hash) {
    var found = sectionLinks.some(function (a) { return a.hash === hash; });
    if (!found) { return; }
    sectionLinks.forEach(function (a) {
      if (a.hash === hash) { a.setAttribute("aria-current", "location"); }
      else { a.removeAttribute("aria-current"); }
    });
  }

  nav.addEventListener("click", function (event) {
    var link = event.target.closest("a");
    if (link && sectionLinks.indexOf(link) !== -1) { markCurrent(link.hash); }
  });

  // Also covers the page's own buttons ("See what we do"), the back button,
  // and opening the page with an address like index.html#faq
  window.addEventListener("hashchange", function () { markCurrent(window.location.hash); });
  markCurrent(window.location.hash);
});
