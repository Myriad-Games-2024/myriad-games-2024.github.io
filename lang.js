/* Myriad Games press site: language switch (EN · 日本語 · 한국어 · 中文).
   A page loads its own dictionary first (window.I18N = {ja:{...}, ko:{...}, zh:{...}}, keyed by the English text),
   then this file. Static text: any element with data-t (its English innerHTML is the key); attributes: data-ta="alt,aria-label".
   Script text: t("English"). Pages re-render their script-made parts on the "langchange" event.
   Choice order: ?lang=xx in the address, then the visitor's last choice, then the browser's language, then English. */
(() => {
  const LANGS = [["en", "EN"], ["ja", "日本語"], ["ko", "한국어"], ["zh", "中文"]];
  const D = window.I18N || {};
  const norm = s => String(s).replace(/\s+/g, " ").trim();
  const has = l => l === "en" || !!D[l];
  const pick = () => {
    const q = new URLSearchParams(location.search).get("lang");
    if (q && has(q)) return q;
    try { const s = localStorage.getItem("mg_lang"); if (s && has(s)) return s; } catch (e) {}
    for (const l of navigator.languages || [navigator.language || ""]) {
      const b = String(l).toLowerCase().slice(0, 2);
      if (b !== "en" && has(b)) return b;
      if (b === "en") return "en";
    }
    return "en";
  };
  let lang = pick();
  const keys = (window.__i18nKeys = new Set());
  window.t = s => {
    const k = norm(s);
    keys.add(k);
    if (lang === "en") return s;
    const v = D[lang] && D[lang][k];
    return v == null ? s : v;
  };
  window.currentLang = () => lang;
  const tagName = l => (l === "zh" ? "zh-Hans" : l);
  let nodes = null;
  const collect = () => {
    nodes = [...document.querySelectorAll("[data-t]")].map(el => ({ el, en: el.innerHTML }));
    document.querySelectorAll("[data-ta]").forEach(el => {
      el._ta = {};
      el.dataset.ta.split(",").forEach(a => { a = a.trim(); if (el.hasAttribute(a)) el._ta[a] = el.getAttribute(a); });
    });
    const tt = document.querySelector("title");
    if (tt) tt._en = tt.textContent;
  };
  const apply = () => {
    document.documentElement.lang = tagName(lang);
    for (const n of nodes) n.el.innerHTML = lang === "en" ? n.en : window.t(n.en);
    document.querySelectorAll("[data-ta]").forEach(el => { for (const a in el._ta || {}) el.setAttribute(a, window.t(el._ta[a])); });
    const tt = document.querySelector("title");
    if (tt && tt._en) tt.textContent = window.t(tt._en);
    document.querySelectorAll(".lang-switch button").forEach(b => b.setAttribute("aria-pressed", b.dataset.lang === lang));
  };
  const set = (l, user) => {
    if (!has(l)) l = "en";
    lang = l;
    if (user) {
      try { localStorage.setItem("mg_lang", l); } catch (e) {}
      try {
        const u = new URL(location.href);
        if (l === "en") u.searchParams.delete("lang"); else u.searchParams.set("lang", l);
        history.replaceState(null, "", u);
      } catch (e) {}
    }
    apply();
    dispatchEvent(new CustomEvent("langchange", { detail: l }));
  };
  window.setLang = set;
  const build = () => {
    document.querySelectorAll(".lang-switch").forEach(box => {
      box.setAttribute("role", "group");
      box.setAttribute("aria-label", "Language");
      box.innerHTML = LANGS.filter(([c]) => has(c))
        .map(([c, n]) => `<button type="button" data-lang="${c}" lang="${tagName(c)}" aria-pressed="${c === lang}">${n}</button>`).join("");
      box.addEventListener("click", e => { const b = e.target.closest("button"); if (b) set(b.dataset.lang, true); });
    });
  };
  const start = () => { collect(); build(); set(lang, false); };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
