(() => {
  const prefersReduced = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  ).matches;

  /* ===== Mark no-touch (для градиентных ховеров) ===== */
  (function () {
    const isTouch = "ontouchstart" in window || navigator.maxTouchPoints > 0;
    if (!isTouch) document.documentElement.classList.add("no-touch");
  })();

  /* ===== Hover bubbles (как на других страницах) ===== */
  const setMouseVars = (e) => {
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", e.clientX - r.left + "px");
    el.style.setProperty("--my", e.clientY - r.top + "px");
  };
  function bindHover() {
    document
      .querySelectorAll(
        ".hover-white, .hover-white-s, .social, .nav-tabs .nav-link, .btn-bottom, .portfolio-tab-btn, .youtube-embed"
      )
      .forEach((b) => b.addEventListener("mousemove", setMouseVars));
  }

  /* ===== Переключение секций (slide) + опц. скролл к блоку ===== */
  const secMain = document.getElementById("main");
  const secPortfolio = document.getElementById("portfolio");

  function switchSection(target, after) {
    const from = target === "portfolio" ? secMain : secPortfolio;
    const to = target === "portfolio" ? secPortfolio : secMain;
    if (!from || !to || to === from) return;

    from.classList.remove("active", "animate-in");
    from.classList.add("animate-out");

    to.classList.add("active");
    // force reflow
    void to.offsetWidth;
    to.classList.add("animate-in");

    const doAfter = () => {
      from.classList.remove("animate-out");
      to.classList.remove("animate-in");
      from.removeEventListener("transitionend", doAfter);
      if (typeof after === "function") after();
    };
    from.addEventListener("transitionend", doAfter, { once: true });

    if (prefersReduced) doAfter();
  }

  function bindOpeners() {
    document.querySelectorAll("[data-open]").forEach((el) => {
      el.addEventListener("click", (e) => {
        const target = el.getAttribute("data-open");
        if (target === "portfolio" || target === "main") {
          e.preventDefault();
          const scrollToSel = el.getAttribute("data-scroll"); // например "#details"
          switchSection(target, () => {
            if (scrollToSel) {
              const t = document.querySelector(scrollToSel);
              if (t) t.scrollIntoView({ behavior: "smooth", block: "start" });
            }
            // закрыть моб.меню (если Bootstrap подключён)
            const nav = document.getElementById("navMain");
            if (nav && nav.classList.contains("show") && window.bootstrap) {
              (
                bootstrap.Collapse.getInstance(nav) ||
                new bootstrap.Collapse(nav, { toggle: false })
              ).hide();
            }
          });
        }
      });
    });
  }

  /* ===== Particles ===== */
  const PARTICLES_CONFIG = {
    particles: {
      number: { value: 80, density: { enable: true, value_area: 800 } },
      color: { value: "#ffffff" },
      shape: { type: "circle", stroke: { width: 0, color: "#000000" } },
      opacity: { value: 0.5, random: false },
      size: { value: 3, random: true },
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
        straight: false,
        out_mode: "out",
        bounce: false,
      },
    },
    interactivity: {
      detect_on: "window",
      events: {
        onhover: { enable: true, mode: "repulse" },
        onclick: { enable: true, mode: "push" },
        resize: true,
      },
      modes: {
        repulse: { distance: 100, duration: 0.4 },
        push: { particles_nb: 4 },
      },
    },
    retina_detect: true,
  };
  function initParticlesById(id) {
    const host = document.getElementById(id);
    if (!window.particlesJS || !host) return;
    particlesJS(id, JSON.parse(JSON.stringify(PARTICLES_CONFIG)));
    requestAnimationFrame(() => {
      const cvs = host.querySelector("canvas.particles-js-canvas-el");
      if (cvs) cvs.style.background = "transparent";
    });
  }
  function initParticles() {
    initParticlesById("particles-js");
    initParticlesById("particles-portfolio");
  }

  /* ===== Lightbox для дипломов =====
     — большие стрелки слева/справа,
     — клик по фото = следующее,
     — счётчик снизу,
     — поддержка data-pages (JSON-массив) и data-group.
     — PDF открывается в iframe внутри лайтбокса. */
  (function () {
    let GALLERY = [];
    let INDEX = 0;

    function ensureLightbox() {
      let lb = document.querySelector(".lightbox");
      if (!lb) {
        lb = document.createElement("div");
        lb.className = "lightbox";
        lb.innerHTML = `
          <div class="lightbox__wrap">
            <button class="lightbox__close" aria-label="Закрыть"></button>
            <button class="lightbox__nav lightbox__prev" aria-label="Предыдущая">‹</button>
            <div class="lightbox__stage">
              <img class="lightbox__img" alt="" />
            </div>
            <button class="lightbox__nav lightbox__next" aria-label="Следующая">›</button>
            <div class="lightbox__counter" aria-live="polite"></div>
          </div>
        `;
        document.body.appendChild(lb);

        // закрытие по фону или крестику
        lb.addEventListener("click", (e) => {
          if (
            e.target === lb ||
            e.target.classList.contains("lightbox__close")
          ) {
            closeLightbox();
          }
        });

        // стрелки-кнопки
        lb.querySelector(".lightbox__prev").addEventListener("click", (e) => {
          e.stopPropagation();
          step(-1);
        });
        lb.querySelector(".lightbox__next").addEventListener("click", (e) => {
          e.stopPropagation();
          step(+1);
        });

        // клик по фото — вперёд (но не по iframe)
        lb.querySelector(".lightbox__stage").addEventListener("click", (e) => {
          if (e.target.closest("iframe")) return;
          step(+1);
        });

        // клавиатура
        window.addEventListener("keydown", (e) => {
          if (!lb.classList.contains("open")) return;
          if (e.key === "Escape") closeLightbox();
          if (e.key === "ArrowRight") step(+1);
          if (e.key === "ArrowLeft") step(-1);
        });
      }
      return lb;
    }

    function closeLightbox() {
      const lb = document.querySelector(".lightbox");
      if (!lb) return;
      lb.classList.remove("open");
      const fr = lb.querySelector(".lightbox__frame");
      if (fr) fr.remove();
      const img = lb.querySelector(".lightbox__img");
      if (img) {
        img.removeAttribute("src");
        img.style.display = "";
      }
      const ctr = lb.querySelector(".lightbox__counter");
      if (ctr) ctr.textContent = "";
      GALLERY = [];
      INDEX = 0;
    }

    function updateCounter() {
      const lb = document.querySelector(".lightbox");
      if (!lb) return;
      const ctr = lb.querySelector(".lightbox__counter");
      if (ctr) ctr.textContent = `${INDEX + 1} / ${GALLERY.length}`;
    }

    function renderCurrent() {
      const lb = ensureLightbox();
      const src = GALLERY[INDEX];
      const isPdf = /\.pdf(\?|#|$)/i.test(src);

      const img = lb.querySelector(".lightbox__img");
      const stage = lb.querySelector(".lightbox__stage");
      const prevFrame = lb.querySelector(".lightbox__frame");
      if (prevFrame) prevFrame.remove();

      if (isPdf) {
        img.style.display = "none";
        const frame = document.createElement("iframe");
        frame.className = "lightbox__frame";
        frame.src =
          src + (src.includes("#") || src.includes("?") ? "" : "#view=FitH");
        frame.setAttribute("title", "Документ PDF");
        frame.setAttribute("allow", "fullscreen");
        stage.appendChild(frame);
      } else {
        img.style.display = "";
        img.src = src;
      }
      updateCounter();
    }

    function step(dir) {
      if (!GALLERY.length) return;
      INDEX = (INDEX + dir + GALLERY.length) % GALLERY.length;
      renderCurrent();
    }

    function openLightbox(gallery, startIdx = 0) {
      if (!gallery || !gallery.length) return;
      GALLERY = gallery.slice();
      INDEX = Math.max(0, Math.min(startIdx, GALLERY.length - 1));
      const lb = ensureLightbox();
      renderCurrent();
      requestAnimationFrame(() => lb.classList.add("open"));
    }

    function parsePagesAttr(attr) {
      try {
        const arr = JSON.parse(attr);
        return Array.isArray(arr) ? arr : [];
      } catch (_) {
        return [];
      }
    }

    function bindEduLightbox() {
      document.querySelectorAll('[data-lightbox="doc"]').forEach((a) => {
        a.addEventListener("click", (e) => {
          e.preventDefault();

          // 1) приоритет — data-pages='["...1.jpg","...2.jpg", "...3.jpg"]'
          const pagesAttr = a.getAttribute("data-pages");
          if (pagesAttr) {
            const list = parsePagesAttr(pagesAttr).filter(Boolean);
            if (list.length) {
              openLightbox(list, 0);
              return;
            }
          }

          // 2) группа — собрать все элементы с тем же data-group
          const grp = a.getAttribute("data-group");
          if (grp) {
            const groupLinks = Array.from(
              document.querySelectorAll(
                `[data-lightbox="doc"][data-group="${grp}"]`
              )
            );
            const gallery = groupLinks
              .map((el) => el.getAttribute("href"))
              .filter(Boolean);
            const start = Math.max(0, groupLinks.indexOf(a));
            openLightbox(gallery, start);
            return;
          }

          // 3) одиночный файл
          const href = a.getAttribute("href");
          if (href) openLightbox([href], 0);
        });
      });
    }

    // привязываем после загрузки
    window.addEventListener("load", bindEduLightbox);

    // экспорт на всякий случай (если захочешь вручную открыть)
    window.__eduLb__ = { openLightbox, step };
  })();

  /* ===== init ===== */
  window.addEventListener("load", () => {
    bindHover();
    bindOpeners();
    initParticles();
  });
})();
// COokie
window.addEventListener('load', function () {
  const KEY = "lwt_cookie_notice_seen_v1";
  const METRIKA_ID = 105220135;

  (function(m,e,t,r,i,k,a){
    m[i]=m[i]||function(){ (m[i].a=m[i].a||[]).push(arguments) };
    m[i].l=1*new Date();
    for (var j=0;j<document.scripts.length;j++){
      if (document.scripts[j].src === r) return;
    }
    k=e.createElement(t); a=e.getElementsByTagName(t)[0];
    k.async=1; k.src=r; a.parentNode.insertBefore(k,a);
  })(window, document, "script", "https://mc.yandex.ru/metrika/tag.js", "ym");

  ym(METRIKA_ID, "init", {
    clickmap:true,
    trackLinks:true,
    accurateTrackBounce:true,
    webvisor:true
  });

  const banner = document.getElementById("cookie-banner");
  const btnAccept = document.getElementById("cookie-accept");
  const btnDecline = document.getElementById("cookie-decline");

  if (banner && !localStorage.getItem(KEY)) {
    banner.hidden = false;
    banner.style.opacity = "1";
  }

  function hideBanner(val){
    try { localStorage.setItem(KEY, val); } catch(e){}
    banner.style.transition = "opacity 0.4s";
    banner.style.opacity = "0";
    setTimeout(() => { banner.hidden = true; }, 400);
  }

  btnAccept && btnAccept.addEventListener("click", e => { e.preventDefault(); hideBanner("ok"); });
  btnDecline && btnDecline.addEventListener("click", e => { e.preventDefault(); hideBanner("decline"); });
});