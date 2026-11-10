(() => {
  // Resolve paths from this script so root and project GitHub Pages both work.
  const SITE_ROOT = new URL("../", document.currentScript.src).pathname;

  const prefersReduced =
    typeof window.matchMedia === "function"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false;

  function forEachNode(list, cb) {
    if (!list || !cb) return;
    Array.prototype.forEach.call(list, cb);
  }

  let currentIframe = null;

  const ytWatchUrl = (id, start = 0) =>
    `https://www.youtube.com/watch?v=${id}${start ? `&t=${start}s` : ""}`;

  const ytEmbedUrl = (id, start = 0) => {
    const p = new URLSearchParams({
      autoplay: "1",
      rel: "0",
      controls: "1",
      modestbranding: "1",
      playsinline: "1",
      start: String(start),
      enablejsapi: "1",
    });

    return `https://www.youtube-nocookie.com/embed/${id}?${p.toString()}`;
  };

  function postToYT(iframe, func) {
    if (!iframe || !iframe.contentWindow) return;

    iframe.contentWindow.postMessage(
      JSON.stringify({
        event: "command",
        func,
      }),
      "*"
    );
  }

  function playYT(iframe) {
    postToYT(iframe, "playVideo");
  }

  function pauseYT(iframe) {
    postToYT(iframe, "pauseVideo");
  }

  function pauseAllVideos(scope) {
    scope = scope || document;

    forEachNode(scope.querySelectorAll("iframe"), (ifr) => pauseYT(ifr));

    forEachNode(
      scope.querySelectorAll("iframe[data-playing='true']"),
      (ifr) => {
        ifr.dataset.playing = "false";
      }
    );

    if (currentIframe && !document.body.contains(currentIframe)) {
      currentIframe = null;
    }
  }

  (function () {
    const isTouch =
      "ontouchstart" in window || navigator.maxTouchPoints > 0;

    if (!isTouch) {
      document.documentElement.classList.add("no-touch");
    }
  })();

  const setMouseVars = (e) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();

    el.style.setProperty("--mx", e.clientX - r.left + "px");
    el.style.setProperty("--my", e.clientY - r.top + "px");
  };

  function bindHover() {
    const list = document.querySelectorAll(
      ".hover-white, .hover-white-s, .social, .nav-tabs .nav-link, .btn-bottom, .portfolio-tab-btn, .youtube-embed"
    );

    forEachNode(list, (b) =>
      b.addEventListener("mousemove", setMouseVars)
    );
  }

  function normalizeLang(lang) {
    if (!lang) return null;

    lang = String(lang).toLowerCase();

    if (lang.startsWith("ru")) return "ru";
    if (lang.startsWith("en")) return "en";

    return null;
  }

  function normalizePathWithSlash(p) {
    if (!p) return "/";
    return p.endsWith("/") ? p : p + "/";
  }

  const STORAGE_KEY = "site_lang";
  const BASE = SITE_ROOT + "Alena/";
  const EN_PATH = SITE_ROOT + "Alena/en/";

  function inAlenaScope() {
    const p = location.pathname || "/";

    return p === BASE.slice(0, -1) || p.startsWith(BASE);
  }

  function getCurrentLangByPath() {
    const p = normalizePathWithSlash(location.pathname || "/");

    return p.startsWith(EN_PATH) ? "en" : "ru";
  }

  function getBrowserLang() {
    return (
      normalizeLang(navigator.language) ||
      normalizeLang(
        navigator.languages && navigator.languages[0]
      ) ||
      null
    );
  }

  function safeGetSavedLang() {
    try {
      return normalizeLang(
        localStorage.getItem(STORAGE_KEY)
      );
    } catch (e) {
      return null;
    }
  }

  function safeSetSavedLang(lang) {
    try {
      localStorage.setItem(STORAGE_KEY, lang);
    } catch (e) {}
  }

  function initLangAutoRedirect() {
    if (!inAlenaScope()) return;

    const current = getCurrentLangByPath();
    const saved = safeGetSavedLang();
    const browser = getBrowserLang();
    const preferred = saved || browser || "ru";

    if (preferred === current) return;

    const p = normalizePathWithSlash(
      location.pathname || "/"
    );

    const isExplicitEn = p.startsWith(EN_PATH);
    const isExplicitRu =
      p === BASE || p === BASE.slice(0, -1);

    if (!saved) {
      if (isExplicitEn) return;
      if (!isExplicitRu) return;
    }

    if (preferred === "en") {
      location.replace(EN_PATH);
    } else {
      location.replace(BASE);
    }
  }

  function initLangSwitch() {
    if (!inAlenaScope()) return;

    const current = getCurrentLangByPath();

    document
      .querySelectorAll(".lang-btn[data-lang]")
      .forEach((btn) => {
        const lang = normalizeLang(
          btn.dataset.lang
        );

        if (!lang) return;

        btn.setAttribute(
          "aria-pressed",
          lang === current ? "true" : "false"
        );

        btn.addEventListener("click", (e) => {
          e.preventDefault();

          safeSetSavedLang(lang);

          if (lang === "en") {
            location.href = EN_PATH;
          } else {
            location.href = BASE;
          }
        });
      });
  }

  const secMain =
    document.getElementById("main");

  const secPortfolio =
    document.getElementById("portfolio");

  function switchSection(target) {
    const from =
      target === "portfolio"
        ? secMain
        : secPortfolio;

    const to =
      target === "portfolio"
        ? secPortfolio
        : secMain;

    if (!from || !to || to === from) return;

    pauseAllVideos();

    document.body.classList.toggle(
      "is-portfolio",
      target === "portfolio"
    );

    from.classList.remove(
      "active",
      "animate-in"
    );

    from.classList.add("animate-out");

    to.classList.add("active");

    void to.offsetWidth;

    to.classList.add("animate-in");

    const cleanup = () => {
      from.classList.remove("animate-out");
      to.classList.remove("animate-in");

      from.removeEventListener(
        "transitionend",
        cleanup
      );
    };

    from.addEventListener(
      "transitionend",
      cleanup,
      { once: true }
    );

    if (prefersReduced) {
      from.classList.remove("animate-out");
      to.classList.remove("animate-in");
    }
  }

  function bindOpeners() {
    const list =
      document.querySelectorAll("[data-open]");

    forEachNode(list, (el) => {
      el.addEventListener("click", (e) => {
        const target =
          el.getAttribute("data-open");

        if (
          target === "portfolio" ||
          target === "main"
        ) {
          e.preventDefault();

          try {
            switchSection(target);
          } catch (err) {
            if (target === "portfolio") {
              location.hash = "#portfolio";
            } else if (target === "main") {
              location.hash = "#main";
            }
          }

          const nav =
            document.getElementById("navMain");

          if (
            nav &&
            nav.classList.contains("show") &&
            window.bootstrap
          ) {
            (
              bootstrap.Collapse.getInstance(nav) ||
              new bootstrap.Collapse(nav, {
                toggle: false,
              })
            ).hide();
          }
        }
      });
    });
  }

  const PARTICLES_CONFIG = {
    particles: {
      number: {
        value: 80,
        density: {
          enable: true,
          value_area: 800,
        },
      },

      color: {
        value: "#ffffff",
      },

      shape: {
        type: "circle",
        stroke: {
          width: 0,
          color: "#000000",
        },
      },

      opacity: {
        value: 0.5,
        random: false,
      },

      size: {
        value: 3,
        random: true,
      },

      line_linked: {
        enable: true,
        distance: 150,
        color: "#ffffff",
        opacity: 0.4,
        width: 1,
      },

      move: {
        enable: true,
        speed: 3,
        direction: "none",
        random: false,
        straight: false,
        out_mode: "out",
        bounce: false,
      },
    },

    interactivity: {
      detect_on: "window",

      events: {
        onhover: {
          enable: true,
          mode: "repulse",
        },

        onclick: {
          enable: true,
          mode: "push",
        },

        resize: true,
      },

      modes: {
        repulse: {
          distance: 100,
          duration: 0.4,
        },

        push: {
          particles_nb: 4,
        },

        grab: {
          distance: 400,
          line_linked: {
            opacity: 1,
          },
        },

        bubble: {
          distance: 400,
          size: 40,
          duration: 2,
          opacity: 8,
          speed: 3,
        },
      },
    },

    retina_detect: true,
  };

  function initParticlesById(id) {
    const host =
      document.getElementById(id);

    if (!window.particlesJS || !host) return;

    particlesJS(
      id,
      JSON.parse(
        JSON.stringify(PARTICLES_CONFIG)
      )
    );

    requestAnimationFrame(() => {
      const cvs = host.querySelector(
        "canvas.particles-js-canvas-el"
      );

      if (cvs) {
        cvs.style.background = "transparent";
      }
    });
  }

  function isSlowConnection() {
    const connection =
      navigator.connection ||
      navigator.mozConnection ||
      navigator.webkitConnection;

    if (connection) {
      if (connection.saveData) {
        return true;
      }

      if (
        connection.effectiveType === "slow-2g" ||
        connection.effectiveType === "2g"
      ) {
        return true;
      }

      if (
        typeof connection.downlink === "number" &&
        connection.downlink > 0 &&
        connection.downlink < 1.5
      ) {
        return true;
      }

      if (
        typeof connection.rtt === "number" &&
        connection.rtt > 600
      ) {
        return true;
      }
    }

    return performance.now() > 4500;
  }

  function startParticles() {
    initParticlesById("particles-js");
    initParticlesById(
      "particles-portfolio"
    );
  }

  function initParticles() {
    if (
      window.innerWidth < 768 ||
      prefersReduced ||
      isSlowConnection()
    ) {
      return;
    }

    if (window.particlesJS) {
      startParticles();
      return;
    }

    const script =
      document.createElement("script");

    script.src =
      SITE_ROOT + "js/particles.min.js";

    script.async = true;

    script.onload =
      startParticles;

    document.head.appendChild(script);
  }

  function initTyped() {
    if (
      !window.Typed ||
      !document.getElementById("typed")
    ) {
      return;
    }

    new Typed("#typed", {
      stringsElement: "#typed-strings",
      typeSpeed: 60,
      backSpeed: 30,
      backDelay: 2500,
      loop: true,
      smartBackspace: true,
      showCursor: true,
      cursorChar: "|",
    });
  }

  function initVideoPanel() {
    const vid =
      document.querySelector(
        ".video-panel__video"
      );

    if (!vid) return;

    vid.addEventListener("click", () => {
      if (
        typeof vid.paused === "undefined"
      ) {
        return;
      }

      vid.paused
        ? vid.play().catch(() => {})
        : vid.pause();
    });
  }

  function initPortfolioTabs() {
    const content =
      document.getElementById(
        "portfolioTabContent"
      );

    if (!content) return;

    const btns =
      Array.prototype.slice.call(
        document.querySelectorAll(
          ".portfolio-tab-btn"
        )
      );

    const panes =
      Array.prototype.slice.call(
        content.querySelectorAll(
          ".tab-pane"
        )
      );

    function setAllMode(on) {
      content.classList.toggle(
        "tabs-show-all",
        !!on
      );

      btns.forEach((b) => {
        const isAll =
          b.getAttribute("data-tab") ===
          "all";

        b.classList.toggle(
          "active",
          !!on && isAll
        );

        b.setAttribute(
          "aria-selected",
          !!on && isAll
            ? "true"
            : "false"
        );
      });

      if (on) {
        panes.forEach((p) =>
          p.classList.remove("active")
        );
      }

      pauseAllVideos(content);
    }

    function activateTab(tab) {
      if (tab === "all") {
        return setAllMode(true);
      }

      content.classList.remove(
        "tabs-show-all"
      );

      btns.forEach((b) => {
        const on =
          b.getAttribute("data-tab") ===
          tab;

        b.classList.toggle("active", on);

        b.setAttribute(
          "aria-selected",
          on ? "true" : "false"
        );
      });

      panes.forEach((p) =>
        p.classList.toggle(
          "active",
          p.id === "tab-" + tab
        )
      );

      pauseAllVideos(content);
    }

    setAllMode(true);

    btns.forEach((b) =>
      b.addEventListener(
        "click",
        (e) => {
          e.preventDefault();

          const tab =
            b.getAttribute("data-tab");

          if (!tab) return;

          if (tab === "all") {
            setAllMode(true);
          } else {
            activateTab(tab);
          }
        }
      )
    );

    const m =
      location.hash.match(
        /tab=([a-z0-9_-]+)/i
      );

    if (m && m[1]) {
      activateTab(m[1]);
    }
  }

  function ensureIframe(
    box,
    id,
    start = 0
  ) {
    let iframe =
      box.querySelector(
        "iframe.yt-iframe"
      );

    if (!iframe) {
      iframe =
        document.createElement(
          "iframe"
        );

      iframe.className =
        "yt-iframe";

      iframe.src =
        ytEmbedUrl(id, start);

      iframe.title =
        "YouTube video player";

      iframe.allow =
        "autoplay; encrypted-media; picture-in-picture; fullscreen";

      iframe.allowFullscreen = true;

      iframe.dataset.playing =
        "false";

      box.innerHTML = "";

      box.appendChild(iframe);
    }

    return iframe;
  }

  function initYouTubeEmbeds() {
    const boxes =
      document.querySelectorAll(
        ".youtube-embed"
      );

    forEachNode(boxes, (box) => {
      const id =
        box.getAttribute("data-id");

      if (!id) return;

      const forceExternal =
        box.getAttribute(
          "data-force-external"
        ) === "true";

      if (forceExternal) {
        box.addEventListener(
          "click",
          (e) => {
            e.preventDefault();

            window.open(
              ytWatchUrl(id),
              "_blank",
              "noopener"
            );
          }
        );

        return;
      }

      box.addEventListener(
        "click",
        (e) => {
          const a =
            e.target.closest("a");

          if (
            a &&
            a.classList.contains(
              "yt-open"
            )
          ) {
            return;
          }

          const start =
            parseInt(
              box.getAttribute(
                "data-start"
              ) || "0",
              10
            ) || 0;

          const iframe =
            ensureIframe(
              box,
              id,
              start
            );

          const playing =
            iframe.dataset.playing ===
            "true";

          if (playing) {
            pauseYT(iframe);

            iframe.dataset.playing =
              "false";

            if (
              currentIframe === iframe
            ) {
              currentIframe = null;
            }

            return;
          }

          if (
            currentIframe &&
            currentIframe !== iframe
          ) {
            pauseYT(currentIframe);

            currentIframe.dataset.playing =
              "false";
          }

          playYT(iframe);

          iframe.dataset.playing =
            "true";

          currentIframe = iframe;
        }
      );
    });
  }

  function initShortsGrid() {
    const cards =
      document.querySelectorAll(
        ".shorts-card"
      );

    forEachNode(cards, (card) => {
      const box =
        card.querySelector(
          ".shorts-thumb"
        );

      if (!box) return;

      const id =
        card.dataset.id;

      if (!id) return;

      box.addEventListener(
        "click",
        () => {
          let iframe =
            box.querySelector(
              "iframe.yt-iframe"
            );

          if (!iframe) {
            iframe =
              document.createElement(
                "iframe"
              );

            iframe.className =
              "yt-iframe";

            iframe.src =
              ytEmbedUrl(id, 0);

            iframe.allow =
              "autoplay; encrypted-media; picture-in-picture; fullscreen";

            iframe.allowFullscreen =
              true;

            iframe.dataset.playing =
              "false";

            box.innerHTML = "";

            box.appendChild(iframe);
          }

          const playing =
            iframe.dataset.playing ===
            "true";

          if (playing) {
            pauseYT(iframe);

            iframe.dataset.playing =
              "false";

            if (
              currentIframe === iframe
            ) {
              currentIframe = null;
            }

            return;
          }

          if (
            currentIframe &&
            currentIframe !== iframe
          ) {
            pauseYT(currentIframe);

            currentIframe.dataset.playing =
              "false";
          }

          playYT(iframe);

          iframe.dataset.playing =
            "true";

          currentIframe = iframe;
        }
      );
    });
  }

  document.addEventListener(
    "DOMContentLoaded",
    () => {
      try {
        initLangAutoRedirect();
        initLangSwitch();
        bindHover();
        bindOpeners();
        initTyped();
        initVideoPanel();
        initPortfolioTabs();
      } catch (e) {
        console.error(
          "Init DOM error:",
          e
        );
      }
    }
  );

  window.addEventListener(
    "load",
    () => {
      try {
        initParticles();
        initYouTubeEmbeds();
        initShortsGrid();
      } catch (e) {
        console.error(
          "Init load error:",
          e
        );
      }
    }
  );

  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) {
        pauseAllVideos();
      }
    }
  );
})();

window.addEventListener(
  "load",
  function () {
    const KEY =
      "lwt_cookie_notice_seen_v1";

    const METRIKA_ID =
      105220135;

    (function (
      m,
      e,
      t,
      r,
      i,
      k,
      a
    ) {
      m[i] =
        m[i] ||
        function () {
          (m[i].a =
            m[i].a || []).push(
            arguments
          );
        };

      m[i].l =
        1 * new Date();

      for (
        var j = 0;
        j <
        document.scripts.length;
        j++
      ) {
        if (
          document.scripts[j].src ===
          r
        ) {
          return;
        }
      }

      k =
        e.createElement(t);

      a =
        e.getElementsByTagName(t)[0];

      k.async = 1;

      k.src = r;

      a.parentNode.insertBefore(
        k,
        a
      );
    })(
      window,
      document,
      "script",
      "https://mc.yandex.ru/metrika/tag.js",
      "ym"
    );

    ym(METRIKA_ID, "init", {
      clickmap: true,
      trackLinks: true,
      accurateTrackBounce: true,
      webvisor: true,
    });

    const banner =
      document.getElementById(
        "cookie-banner"
      );

    const btnAccept =
      document.getElementById(
        "cookie-accept"
      );

    const btnDecline =
      document.getElementById(
        "cookie-decline"
      );

    if (
      banner &&
      !localStorage.getItem(KEY)
    ) {
      banner.hidden = false;
      banner.style.opacity = "1";
    }

    function hideBanner(val) {
      try {
        localStorage.setItem(
          KEY,
          val
        );
      } catch (e) {}

      if (!banner) return;

      banner.style.transition =
        "opacity 0.4s";

      banner.style.opacity = "0";

      setTimeout(() => {
        banner.hidden = true;
      }, 400);
    }

    btnAccept &&
      btnAccept.addEventListener(
        "click",
        (e) => {
          e.preventDefault();
          hideBanner("ok");
        }
      );

    btnDecline &&
      btnDecline.addEventListener(
        "click",
        (e) => {
          e.preventDefault();
          hideBanner("decline");
        }
      );
  }
);