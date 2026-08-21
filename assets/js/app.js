(function () {
    "use strict";
  
    var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  
    /* ---------- mobile tab menu ---------- */
    var menuToggle = document.querySelector(".menu-toggle");
    var tabs = document.querySelector(".tabs");
  
    if (menuToggle && tabs) {
      menuToggle.addEventListener("click", function () {
        tabs.classList.toggle("is-open");
      });
      tabs.querySelectorAll(".tab-link").forEach(function (link) {
        link.addEventListener("click", function () {
          tabs.classList.remove("is-open");
        });
      });
    }
  
    /* ---------- scroll-spy active tab ---------- */
    var sections = Array.prototype.slice.call(document.querySelectorAll("section[id]"));
    var navLinks = Array.prototype.slice.call(document.querySelectorAll(".tab-link"));
  
    function setActiveTab() {
      var scrollPos = window.scrollY + 120;
      var current = sections[0];
      sections.forEach(function (sec) {
        if (sec.offsetTop <= scrollPos) current = sec;
      });
      navLinks.forEach(function (link) {
        link.classList.toggle("active", link.getAttribute("href") === "#" + current.id);
      });
    }
    if (sections.length) {
      window.addEventListener("scroll", setActiveTab, { passive: true });
      setActiveTab();
    }
  
    /* ---------- scroll reveal ---------- */
    var revealEls = document.querySelectorAll(".reveal, .reveal-stagger");
    if ("IntersectionObserver" in window && !reduceMotion) {
      var io = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (entry.isIntersecting) {
              entry.target.classList.add("is-visible");
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.15, rootMargin: "0px 0px -40px 0px" }
      );
      revealEls.forEach(function (el) { io.observe(el); });
    } else {
      revealEls.forEach(function (el) { el.classList.add("is-visible"); });
    }
  
    /* ---------- terminal typing effect ---------- */
    var typeTarget = document.querySelector("[data-type]");
    if (typeTarget) {
      if (reduceMotion) {
        typeTarget.textContent = typeTarget.getAttribute("data-type");
      } else {
        var fullText = typeTarget.getAttribute("data-type");
        var i = 0;
        typeTarget.textContent = "";
        (function typeChar() {
          if (i <= fullText.length) {
            typeTarget.textContent = fullText.slice(0, i);
            i++;
            setTimeout(typeChar, 32);
          }
        })();
      }
    }
  
    /* ---------- footer year ---------- */
    var yearEl = document.querySelector("[data-year]");
    if (yearEl) yearEl.textContent = new Date().getFullYear();
  })();