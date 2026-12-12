/* ==========================================================================
   Zaid Shaikh portfolio — main.js (v8.0.0 "Gridline")
   Design principle: one function performs one action.
   Progressive enhancement only: every opener is a real link, every section
   reads top to bottom, and the page works without JavaScript.
   ========================================================================== */
(() => {
  "use strict";

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const viewTimeline = typeof CSS !== "undefined" && CSS.supports && CSS.supports("animation-timeline: view()");
  const mediaBase = document.documentElement.dataset.mediaBase || "media/";

  document.documentElement.classList.add("js");

  /* ---------- Media & playback helpers ---------- */
  function getMediaUrl(path) {
    const value = String(path || "");
    if (/^(?:[a-z][a-z0-9+.-]*:|\/\/)/i.test(value)) return value;
    return mediaBase + value.replace(/^\/?media\//, "");
  }

  function playVideoSafely(video) {
    const p = video.play();
    if (p && typeof p.catch === "function") p.catch(() => {});
  }

  /* ---------- Scroll spy ---------- */
  function getSpyLabel(anchor) {
    const title = anchor.querySelector(".toc-title");
    return (title ? title.textContent : anchor.textContent).trim();
  }

  function updateScrollSpy(targets, nowEl, state) {
    const mark = window.innerHeight * 0.32;
    let hit = null;
    targets.forEach((t) => {
      if (t.el.getBoundingClientRect().top <= mark) hit = t;
    });
    if (hit === state.current) return;
    state.current = hit;
    targets.forEach((t) => {
      const on = t === hit;
      t.a.classList.toggle("is-on", on);
      if (on) t.a.setAttribute("aria-current", "location");
      else t.a.removeAttribute("aria-current");
    });
    if (nowEl && hit) nowEl.textContent = getSpyLabel(hit.a);
  }

  function initScrollSpy() {
    const links = $$("[data-spy]");
    const nowEl = $("[data-runhead]");
    const targets = links
      .map((a) => ({ a, el: document.getElementById(a.dataset.spy) }))
      .filter((t) => t.el);
    if (!targets.length) return;

    const state = { current: null, ticking: false };
    window.addEventListener("scroll", () => {
      if (state.ticking) return;
      state.ticking = true;
      requestAnimationFrame(() => {
        state.ticking = false;
        updateScrollSpy(targets, nowEl, state);
      });
    }, { passive: true });
    updateScrollSpy(targets, nowEl, state);
  }

  /* ---------- Theme switcher ---------- */
  function applyTheme(name, buttons) {
    document.documentElement.dataset.theme = name;
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.themeSet === name)));
  }

  function initThemeSwitcher() {
    const group = $(".paper");
    if (!group) return;
    group.hidden = false;
    const buttons = $$("[data-theme-set]", group);
    buttons.forEach((btn) => {
      btn.addEventListener("click", () => applyTheme(btn.dataset.themeSet, buttons));
    });
  }

  /* ---------- Key figure counters ---------- */
  function animateCounter(el) {
    const raw = el.textContent.trim();
    const match = raw.match(/^(\d+(?:\.\d+)?)(.*)$/);
    if (!match) return;
    const target = Number(match[1]);
    const suffix = match[2];
    const decimals = (match[1].split(".")[1] || "").length;
    const start = performance.now();
    const duration = 680;

    function tick(now) {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = (target * eased).toFixed(decimals) + suffix;
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = raw;
    }
    requestAnimationFrame(tick);
  }

  function initCounters() {
    const els = $$("[data-count]");
    if (!els.length || reduceMotion || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        animateCounter(entry.target);
      });
    }, { threshold: 0.4 });
    els.forEach((el) => observer.observe(el));
  }

  /* ---------- Project filter ---------- */
  function filterProjects(type, cards, chips) {
    chips.forEach((c) => c.setAttribute("aria-pressed", String(c.dataset.filter === type)));
    cards.forEach((card) => {
      card.hidden = !(type === "all" || card.dataset.type === type);
    });
  }

  function initProjectFilter() {
    const chips = $$(".rubric-chip");
    const cards = $$(".feature");
    if (!chips.length || !cards.length) return;
    chips.forEach((chip) => {
      chip.addEventListener("click", () => filterProjects(chip.dataset.filter, cards, chips));
    });
  }

  /* ---------- Reinforcement appendix toggle ---------- */
  function toggleAppendix(list, button) {
    const collapsed = list.dataset.collapsed === "true";
    list.dataset.collapsed = collapsed ? "false" : "true";
    button.setAttribute("aria-expanded", String(collapsed));
    button.textContent = collapsed ? "Show fewer drawings" : button.dataset.label;
  }

  function initAppendixToggle() {
    const list = $(".app-list");
    const button = $("[data-more]");
    if (!list || !button) return;
    button.dataset.label = button.textContent;
    button.addEventListener("click", () => toggleAppendix(list, button));
  }

  /* ---------- Scroll reveal fallback ---------- */
  function initScrollReveal() {
    if (reduceMotion || viewTimeline || !("IntersectionObserver" in window)) return;
    const items = $$(".sec, .feature, .sheet-card, .film, .app-list li");
    if (!items.length) return;
    items.forEach((el) => el.setAttribute("data-reveal", ""));
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-in");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -32px 0px" });
    items.forEach((el) => observer.observe(el));
  }

  /* ---------- Gallery & Video Viewer ---------- */
  function releaseViewerVideo(state) {
    if (!state.activeVideo) return;
    state.activeVideo.pause();
    state.activeVideo.removeAttribute("src");
    state.activeVideo.load();
    state.activeVideo = null;
  }

  function renderVideoSlide(state, item) {
    const v = document.createElement("video");
    v.controls = true;
    v.playsInline = true;
    v.preload = "none";
    v.poster = item.video.poster ? getMediaUrl(item.video.poster) : "";
    v.src = getMediaUrl(item.video.src);
    v.setAttribute("aria-label", `${item.title} build-up animation`);

    const wrap = document.createElement("div");
    wrap.className = "vw-video";
    const plate = document.createElement("span");
    plate.className = "vw-plate";
    plate.setAttribute("aria-hidden", "true");
    plate.textContent = `FILM · ${item.sheet}`;

    state.activeVideo = v;
    wrap.append(v, plate);
    state.stage.append(wrap);
    if (!reduceMotion) playVideoSafely(v);
    state.count.textContent = `Film ${item.video.duration || ""}`.trim();
    state.prev.disabled = true;
    state.next.disabled = item.images.length === 0;
  }

  function renderImageSlide(state, item, index) {
    const im = item.images[index];
    const img = document.createElement("img");
    img.src = getMediaUrl(im.src);
    img.width = im.w;
    img.height = im.h;
    img.alt = im.alt || `${item.title}, view ${index + 1}`;
    img.decoding = "async";
    state.stage.append(img);
    state.count.textContent = `Plate ${String(index + 1).padStart(2, "0")} / ${String(item.images.length).padStart(2, "0")}`;
    state.prev.disabled = index === 0 && !item.video;
    state.next.disabled = index === item.images.length - 1;
  }

  function renderViewerSlide(state) {
    const { item, index, mode } = state.current;
    releaseViewerVideo(state);
    state.stage.replaceChildren();
    if (mode === "video" && item.video) {
      renderVideoSlide(state, item);
      return;
    }
    renderImageSlide(state, item, index);
  }

  function openViewer(state, slug, index = 0, mode = "image") {
    const item = state.data[slug];
    if (!item) return false;
    state.current = {
      item,
      index: Math.max(0, Math.min(index, item.images.length - 1)),
      mode
    };
    $("#viewer-sheet").textContent = `Sheet ${item.sheet}`;
    $("#viewer-title").textContent = item.title;
    $("#viewer-meta").textContent = item.meta;
    renderViewerSlide(state);
    if (!state.dialog.open) state.dialog.showModal();
    return true;
  }

  function stepViewer(state, dir) {
    if (!state.current) return;
    const { item } = state.current;
    if (state.current.mode === "video") {
      if (dir > 0 && item.images.length) {
        state.current.mode = "image";
        state.current.index = 0;
        renderViewerSlide(state);
      }
      return;
    }
    const target = state.current.index + dir;
    if (target < 0) {
      if (item.video) {
        state.current.mode = "video";
        renderViewerSlide(state);
      }
      return;
    }
    if (target >= item.images.length) return;
    state.current.index = target;
    renderViewerSlide(state);
  }

  function closeViewerCleanup(state) {
    releaseViewerVideo(state);
    state.stage.replaceChildren();
    if (state.opener && document.contains(state.opener)) state.opener.focus();
  }

  function initViewer() {
    const dialog = $("#viewer");
    const dataEl = $("#viewer-data");
    if (!dialog || !dataEl || typeof dialog.showModal !== "function") return;

    let data;
    try { data = JSON.parse(dataEl.textContent); } catch { return; }

    const state = {
      dialog,
      data,
      stage: $("#viewer-stage"),
      count: $("#viewer-count"),
      prev: $('[data-step="-1"]', dialog),
      next: $('[data-step="1"]', dialog),
      current: null,
      opener: null,
      activeVideo: null
    };

    document.addEventListener("click", (ev) => {
      const trigger = ev.target.closest("[data-open]");
      if (!trigger || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button > 0) return;
      const mode = trigger.hasAttribute("data-video") ? "video" : "image";
      if (openViewer(state, trigger.dataset.open, Number(trigger.dataset.index || 0), mode)) {
        ev.preventDefault();
        state.opener = trigger;
      }
    });

    state.prev.addEventListener("click", () => stepViewer(state, -1));
    state.next.addEventListener("click", () => stepViewer(state, 1));
    $("[data-close]", dialog).addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", (ev) => {
      if (ev.target === dialog) dialog.close();
    });
    dialog.addEventListener("keydown", (ev) => {
      if (ev.key === "ArrowRight" || ev.key === "ArrowDown") { ev.preventDefault(); stepViewer(state, 1); }
      if (ev.key === "ArrowLeft" || ev.key === "ArrowUp") { ev.preventDefault(); stepViewer(state, -1); }
    });
    dialog.addEventListener("close", () => closeViewerCleanup(state));
  }

  /* ---------- Boot ---------- */
  function boot() {
    initScrollSpy();
    initThemeSwitcher();
    initCounters();
    initProjectFilter();
    initAppendixToggle();
    initScrollReveal();
    initViewer();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
