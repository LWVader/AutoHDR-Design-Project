// Project handoff: local, documented performance evidence and original supplied materials.
(() => {
  "use strict";
  document.title = "Designer info | AutoHDR";
  const app = document.getElementById("app");
  const arrow = '<svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 15 15 5M5 5h10v10"/></svg>';
  const scores = [
    { title: "Photo Presets", baseline: 67, score: 97, lcp: "2.2 s", tbt: "80 ms", cls: "0", transfer: "1,386 KiB" },
    { title: "Video Presets", baseline: 76, score: 83, lcp: "1.3 s", tbt: "710 ms", transfer: "1,153 KiB" }
  ];
  const scoreCard = ({ title, baseline, score, lcp, tbt, cls, transfer }) => `
    <article class="designer-score">
      <div class="designer-score-top">
        <div><h3>${title}</h3><p>Mobile performance</p></div>
        <span class="designer-delta" aria-label="Improved by ${score-baseline} points">+${score-baseline} pts</span>
      </div>
      <div class="designer-score-main"><strong>${score}<small>/100</small></strong><span>Baseline ${baseline}/100</span></div>
      <div class="designer-meter" role="meter" aria-label="${title} Lighthouse performance" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${score}" aria-valuetext="${score} out of 100">
        <span style="width:${score}%"></span><i style="left:${baseline}%"></i>
      </div>
      <dl class="designer-metrics">
        <div><dt>Largest contentful paint</dt><dd>${lcp}</dd></div>
        <div><dt>Total blocking time</dt><dd>${tbt}</dd></div>
        ${cls === undefined ? "" : `<div><dt>Cumulative layout shift</dt><dd>${cls}</dd></div>`}
        <div><dt>Transferred</dt><dd>${transfer}</dd></div>
      </dl>
    </article>`;
  app.innerHTML = `
    <div class="p1-page designer-page">
      <header class="designer-heading">
        <div><h1>Designer info</h1>
        <p class="p1-description">Project walkthrough, measured performance and resume.</p></div>
        <a class="p1-primary designer-enter" href="./index.html#/video-presets">
          Explore marketplace <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="m8 5 5 5-5 5M3 10h10"/></svg>
        </a>
      </header>
      <div class="designer-overview">
        <section class="designer-panel designer-walkthrough" aria-labelledby="walkthrough-title">
          <div class="designer-panel-heading"><h2 id="walkthrough-title">Stakeholder walkthrough</h2><span>1:42 · Silent recording</span></div>
          <div class="p1-video-frame">
            <button type="button" class="designer-play" aria-label="Play stakeholder walkthrough">
              <img src="./assets/designer/walkthrough-poster.webp" alt="" width="960" height="540" loading="eager" decoding="async" fetchpriority="high">
              <span aria-hidden="true"><svg viewBox="0 0 24 24" fill="currentColor"><path d="m9 5 11 7-11 7z"/></svg></span>
            </button>
            <video hidden controls playsinline preload="none" poster="./assets/designer/walkthrough-poster.webp" aria-label="AutoHDR stakeholder walkthrough, silent screen recording" width="1920" height="1080">
              <source src="./assets/designer/autohdr-stakeholder-demo.mp4" type="video/mp4">
              Your browser does not support embedded video. <a href="./assets/designer/autohdr-stakeholder-demo.mp4">Open the recording</a>.
            </video>
          </div>
          <a class="designer-video-link" href="./assets/designer/autohdr-stakeholder-demo.mp4" target="_blank" rel="noopener noreferrer">Open video in a new tab ${arrow}</a>
        </section>
        <section class="designer-panel designer-resume" aria-labelledby="resume-title">
          <div class="designer-document" aria-hidden="true">
            <svg viewBox="0 0 40 40" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5h12l8 8v22H8V5h4ZM24 5v9h8M14 21h12m-12 5h12m-12 5h8"/></svg>
          </div>
          <div><h2 id="resume-title">Designer resume</h2><p>Web development, design experience and qualifications.</p></div>
          <a class="p1-primary" href="./assets/designer/designer-resume.pdf" target="_blank" rel="noopener noreferrer">View resume ${arrow}</a>
          <p class="designer-file-note">PDF · 2 pages · opens in a new tab</p>
        </section>
      </div>
      <section class="designer-results" aria-labelledby="lighthouse-title">
        <div class="designer-results-heading">
          <div><h2 id="lighthouse-title">Lighthouse results</h2><p>Mobile lab runs · December 30, 2026</p></div>
          <a class="designer-evidence" href="https://github.com/LWVader/AutoHDR-Design-Project/blob/main/PERFORMANCE-AND-LOCAL-PREVIEW.md" target="_blank" rel="noopener noreferrer">View audit report ${arrow}</a>
        </div>
        <div class="designer-score-grid">${scores.map(scoreCard).join("")}</div>
        <p class="designer-method">Recorded on local static servers using mobile Lighthouse. Each result is compared with that route’s own baseline. These are single lab runs, not live GitHub Pages measurements; results vary by device and network.</p>
      </section>
    </div>`;
  const menu = document.querySelector(".menuBtn");
  const dock = document.querySelector(".phoneDock");
  const nav = document.getElementById("mainNav");
  document.querySelectorAll('[data-section="designer"]').forEach(link => link.setAttribute("aria-current", "page"));
  function setMenu(open) {
    menu.setAttribute("aria-expanded", String(open));
    menu.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    document.body.classList.toggle("menuOpen", open);
    app.inert = dock.inert = open;
  }
  menu.addEventListener("click", () => setMenu(!app.inert));
  nav.querySelectorAll("a").forEach(link => link.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && app.inert) { setMenu(false); menu.focus(); }
  });
  matchMedia("(min-width:1194px)").addEventListener("change", () => setMenu(false));
  window.addEventListener("hashchange", () => setMenu(false));
  const video = app.querySelector("video");
  const play = app.querySelector(".designer-play");
  const source = video.querySelector("source");
  const videoError = () => {
    app.querySelector(".designer-video-link").textContent = "Video could not play. Open the recording in a new tab.";
  };
  play.addEventListener("click", () => {
    play.hidden = true;
    video.hidden = false;
    video.play().catch(videoError);
    video.focus({ preventScroll: true });
  });
  video.addEventListener("error", videoError);
  source.addEventListener("error", videoError);
})();
