/* Orquestación de la interfaz: portada, música, deseos, regalo y animaciones. */
(function () {
  "use strict";

  var Content = window.BirthdayContent;
  var Templates = window.BirthdayTemplates;
  var Music = window.BirthdayMusic || {
    play: function () { return Promise.resolve(false); },
    pause: function () {},
    toggle: function () { return Promise.resolve(false); },
    getState: function () { return { playing: false, available: false }; },
    subscribe: function (listener) { listener({ playing: false, available: false }); return function () {}; }
  };
  var Confetti = window.BirthdayConfetti || { burst: function () {} };
  var reduceMotion = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };

  var state = {
    introOpened: false,
    wishBlown: false,
    giftOpened: false,
    menuOpen: false
  };

  var revealObserver = null;
  var revealStarted = false;

  function $(selector, root) {
    return (root || document).querySelector(selector);
  }

  function $$(selector, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(selector));
  }

  function renderContent() {
    var letterBody = $("#letterBody");
    var reasonsGrid = $("#reasonsGrid");

    var wishStatus = $("#wishStatus");
    var year = $("#year");
    if (letterBody) letterBody.innerHTML = Templates.renderLetter(Content.letter);
    if (reasonsGrid) reasonsGrid.innerHTML = Templates.renderReasons(Content.reasons);

    if (wishStatus) wishStatus.textContent = Content.wish.idle;
    if (year) year.textContent = String(new Date().getFullYear());
  }

  /* Aparición suave de secciones y tarjetas */
  function setupReveal() {
    var elements = $$("[data-reveal]");
    elements.forEach(function (element) {
      element.classList.add("reveal");
    });

    if (reduceMotion.matches || !("IntersectionObserver" in window)) {
      elements.forEach(function (element) {
        element.classList.add("is-visible");
      });
      return;
    }

    revealObserver = new IntersectionObserver(function (entries, observer) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
  }

  function startReveal() {
    if (revealStarted) return;
    revealStarted = true;

    var elements = $$("[data-reveal]");
    if (reduceMotion.matches || !revealObserver) {
      elements.forEach(function (element) {
        element.classList.add("is-visible");
      });
      return;
    }

    elements.forEach(function (element) {
      revealObserver.observe(element);
    });
  }

  /* Portada: abrir el sobre inicia la canción y revela el sitio */
  function setupIntro() {
    var intro = $("#intro");
    var openButton = $("#openLetter");
    var site = $("#site");

    if (!intro || !openButton) {
      if (site) site.removeAttribute("inert");
      startReveal();
      return;
    }

    document.body.classList.add("is-locked");

    openButton.addEventListener("click", function () {
      if (state.introOpened) return;
      state.introOpened = true;
      openButton.disabled = true;
      intro.classList.add("is-opening");

      /* Se llama dentro del clic para que el navegador permita reproducir audio. */
      Music.play();

      var openDelay = reduceMotion.matches ? 300 : 1900;
      var leaveDelay = reduceMotion.matches ? 40 : 650;

      window.setTimeout(function () {
        intro.classList.add("is-leaving");

        window.setTimeout(function () {
          intro.hidden = true;
          document.body.classList.remove("is-locked");
          if (site) site.removeAttribute("inert");
          window.scrollTo(0, 0);
          startReveal();

          var heroTitle = $("#heroTitle");
          if (heroTitle) {
            heroTitle.setAttribute("tabindex", "-1");
            heroTitle.focus({ preventScroll: true });
          }

          window.setTimeout(function () {
            Confetti.burst({
              x: window.innerWidth / 2,
              y: window.innerHeight * 0.26,
              count: 110,
              spread: 1.15,
              power: 1.05
            });
          }, reduceMotion.matches ? 0 : 180);
        }, leaveDelay);
      }, openDelay);
    });
  }

  /* Cabecera, menú móvil y enlace activo */
  function setupHeader() {
    var header = $("#siteHeader");
    var menuButton = $("#menuToggle");
    var nav = $("#primaryNav");

    if (!header) return;

    function onScroll() {
      header.classList.toggle("is-scrolled", window.scrollY > 24);
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (!menuButton || !nav) return;

    function setMenu(open) {
      state.menuOpen = open;
      header.classList.toggle("is-menu-open", open);
      menuButton.setAttribute("aria-expanded", String(open));
      menuButton.setAttribute("aria-label", open ? "Cerrar menú" : "Abrir menú");
      menuButton.innerHTML = Templates.icon(open ? "close" : "menu");
    }

    menuButton.addEventListener("click", function () {
      setMenu(!state.menuOpen);
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) setMenu(false);
    });

    document.addEventListener("click", function (event) {
      if (state.menuOpen && !header.contains(event.target)) setMenu(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && state.menuOpen) {
        setMenu(false);
        menuButton.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 900 && state.menuOpen) setMenu(false);
    });
  }

  function setupNavHighlight() {
    var links = $$(".nav__link");
    var sections = links.map(function (link) {
      return document.querySelector(link.getAttribute("href"));
    }).filter(Boolean);

    if (!sections.length || !("IntersectionObserver" in window)) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (link) {
          link.classList.toggle("is-active", link.getAttribute("href") === "#" + entry.target.id);
        });
      });
    }, { rootMargin: "-35% 0px -55% 0px", threshold: 0 });

    sections.forEach(function (section) {
      observer.observe(section);
    });
  }

  /* Control de música: píldora de la cabecera y botón del hero */
  function setupMusic() {
    var musicToggle = $("#musicToggle");
    var heroButton = $("#heroMusicBtn");
    var stateLabel = $("#musicState");
    var iconHolder = $("#musicIcon");

    function sync(snapshot) {
      var playing = snapshot.playing;
      var available = snapshot.available;

      document.body.classList.toggle("is-music-playing", playing);

      if (musicToggle) {
        musicToggle.setAttribute("aria-pressed", String(playing));
        musicToggle.setAttribute("aria-label", playing ? "Pausar la canción" : "Reproducir la canción");
      }

      if (stateLabel) {
        stateLabel.textContent = !available ? "No disponible" : playing ? "Reproduciendo" : "Toca para escuchar";
      }

      if (iconHolder) {
        iconHolder.innerHTML = Templates.icon(playing ? "pause" : "play");
      }

      if (heroButton) {
        heroButton.setAttribute("aria-pressed", String(playing));
        heroButton.setAttribute("aria-label", playing ? "Pausar la canción" : "Reproducir la canción");
        heroButton.innerHTML = Templates.icon(playing ? "pause" : "music") + " <span>" + (playing ? "Pausar canción" : "Escuchar canción") + "</span>";
      }
    }

    Music.subscribe(sync);

    [musicToggle, heroButton].forEach(function (button) {
      if (!button) return;
      button.addEventListener("click", function () {
        Music.toggle();
      });
    });
  }

  /* Soplar las velas */
  function setupWish() {
    var cake = $("#cake");
    var blowButton = $("#blowBtn");
    var resetButton = $("#resetWishBtn");
    var status = $("#wishStatus");
    var card = $("#cakeCard");

    if (!cake || !blowButton || !resetButton || !status) return;

    function setBlown(blown) {
      state.wishBlown = blown;
      cake.classList.toggle("is-blown", blown);
      blowButton.disabled = blown;
      resetButton.hidden = !blown;
      blowButton.innerHTML = Templates.icon(blown ? "check" : "sparkles") + " <span>" + (blown ? "Deseo pedido" : "Soplar las velas") + "</span>";
      status.textContent = blown ? Content.wish.granted : Content.wish.idle;
    }

    blowButton.addEventListener("click", function () {
      if (state.wishBlown) return;
      setBlown(true);

      if (card) {
        var rect = card.getBoundingClientRect();
        Confetti.burst({
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height * 0.32,
          count: 120,
          spread: 1.1,
          power: 1.05
        });
      }
    });

    resetButton.addEventListener("click", function () {
      setBlown(false);
      blowButton.focus();
    });
  }

  /* Abrir el regalo y mostrar la imagen en un modal */
  function setupGift() {
    var button = $("#giftBtn");
    var box = $("#giftBox");
    var panel = $("#giftPanel");
    var modal = $("#giftModal");
    var closeBtn = $("#giftModalClose");
    var backdrop = $("#giftModalBackdrop");

    if (!button || !modal) return;

    var lastFocus = null;

    function openModal() {
      lastFocus = document.activeElement;
      if (box) box.classList.add("is-open");
      if (panel) panel.classList.add("is-open");
      button.setAttribute("aria-expanded", "true");
      button.innerHTML = Templates.icon("gift") + " <span>Ver mi regalo</span>";

      modal.hidden = false;
      document.body.classList.add("is-modal-open");
      window.requestAnimationFrame(function () {
        modal.classList.add("is-visible");
      });

      if (box) {
        var rect = box.getBoundingClientRect();
        Confetti.burst({
          x: rect.left + rect.width / 2,
          y: rect.top + rect.height * 0.25,
          count: 100,
          spread: 1,
          power: 1
        });
      }

      window.setTimeout(function () {
        if (closeBtn) closeBtn.focus({ preventScroll: true });
      }, reduceMotion.matches ? 0 : 120);
    }

    function closeModal() {
      modal.classList.remove("is-visible");
      document.body.classList.remove("is-modal-open");
      button.setAttribute("aria-expanded", "false");
      var hide = function () {
        modal.hidden = true;
        modal.removeEventListener("transitionend", hide);
      };
      if (reduceMotion.matches) {
        hide();
      } else {
        modal.addEventListener("transitionend", hide);
        window.setTimeout(hide, 350);
      }
      if (lastFocus && typeof lastFocus.focus === "function") {
        lastFocus.focus({ preventScroll: true });
      }
    }

    button.addEventListener("click", openModal);
    if (closeBtn) closeBtn.addEventListener("click", closeModal);
    if (backdrop) backdrop.addEventListener("click", closeModal);

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && !modal.hidden) {
        closeModal();
      }
    });
  }

  function init() {
    renderContent();
    setupReveal();
    setupIntro();
    setupHeader();
    setupNavHighlight();
    setupMusic();
    setupWish();
    setupGift();
    document.body.classList.add("is-ready");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
