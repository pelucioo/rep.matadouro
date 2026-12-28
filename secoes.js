// Site em seções de tela cheia (computador): roda do mouse, setas do teclado e links do menu
// passam de uma seção por vez, com a próxima subindo e aparecendo. Seções mais altas que a
// tela rolam por dentro antes de passar para a próxima. No celular, a rolagem continua normal.
(() => {
  if (matchMedia("(max-width: 760px), (pointer: coarse)").matches) return;

  const nav = document.querySelector(".navbar");
  const main = document.querySelector("main");
  const rodape = document.querySelector(".rodape");
  const panels = [...document.querySelectorAll("[data-slide]")];
  const menu = [...document.querySelectorAll(".menu a")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");

  const stage = document.createElement("div");
  stage.className = "slide-stage";
  main.before(stage);
  panels.forEach(p => { p.classList.add("slide-panel"); p.tabIndex = -1; stage.append(p); p.hidden = true; p.inert = true; });
  if (rodape) panels[panels.length - 1].append(rodape);
  main.remove();

  const fit = () => { document.body.style.setProperty("--nav", nav.offsetHeight + "px"); };
  fit();
  addEventListener("resize", fit);

  const indexOf = hash => {
    if (!hash || hash === "#topo") return 0;
    return panels.findIndex(p => "#" + p.id === hash);
  };

  let current = Math.max(0, indexOf(location.hash)), busy = false;
  let wheelSum = 0, lastWheel = 0, lastDirection = 0, wheelReadyAt = 0;

  // Na capa o menu fica transparente por cima da foto; nas outras seções volta a ser preto
  const menuSobreCapa = i => nav.classList.toggle("sobre-capa", panels[i].id === "inicio");

  const sync = () => {
    menuSobreCapa(current);
    menu.forEach(a => {
      if (a.hash === "#" + panels[current].id) a.setAttribute("aria-current", "location");
      else a.removeAttribute("aria-current");
    });
  };

  panels[current].hidden = false;
  panels[current].inert = false;

  const show = async (index, updateURL = true, focus = false) => {
    if (busy || index < 0 || index >= panels.length || index === current) return;
    busy = true; wheelSum = 0;
    menuSobreCapa(index);
    const old = panels[current], incoming = panels[index], direction = index > current ? 1 : -1;
    const hadFocus = old.contains(document.activeElement);
    old.inert = true; incoming.hidden = false; incoming.inert = true; incoming.scrollTop = 0; incoming.style.zIndex = "2";
    // Mesma troca de antes (a seção atual sobe e sai, a próxima sobe e entra), somada ao estilo
    // das páginas da Apple: a que sai recua e escurece; o conteúdo da que entra aparece em sequência (revela.js)
    const ms = reduced.matches ? 0 : 1;
    const options = { duration: 650 * ms, easing: "cubic-bezier(.25,.1,.25,1)", fill: "both" };
    const animations = [
      old.animate([
        { transform: "translateY(0) scale(1)", opacity: 1, filter: "brightness(1)" },
        { transform: `translateY(${-direction * 100}%) scale(.9)`, opacity: .15, filter: "brightness(.4)" }
      ], options),
      incoming.animate([
        { transform: `translateY(${direction * 100}%)`, opacity: .15 },
        { transform: "translateY(0)", opacity: 1 }
      ], options)
    ];
    await Promise.all(animations.map(a => a.finished.catch(() => {})));
    old.hidden = true; animations.forEach(a => a.cancel());
    incoming.style.zIndex = ""; incoming.inert = false;
    current = index; busy = false; wheelReadyAt = performance.now() + 120;
    if (updateURL) history.pushState(null, "", "#" + incoming.id);
    sync();
    if (focus || hadFocus) incoming.focus({ preventScroll: true });
  };

  document.addEventListener("click", e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const i = indexOf(a.hash);
    if (i < 0) return;
    e.preventDefault();
    show(i, true, true);
  });
  addEventListener("hashchange", () => { const i = indexOf(location.hash); if (i >= 0) show(i, false, true); });

  // A seção (ou algo dentro dela) ainda pode rolar nessa direção?
  const canScroll = (target, direction) => {
    for (let e = target instanceof Element ? target : panels[current]; e && stage.contains(e); e = e.parentElement) {
      if (/auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight + 2 &&
          (direction > 0 ? e.scrollTop + e.clientHeight < e.scrollHeight - 2 : e.scrollTop > 2)) return true;
    }
    return false;
  };

  stage.addEventListener("wheel", e => {
    if (e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || !e.deltaY) return;
    const direction = Math.sign(e.deltaY), now = performance.now(), gap = now - lastWheel;
    if (gap > 180 || direction !== lastDirection) wheelSum = 0;
    lastWheel = now; lastDirection = direction;
    if (busy) { e.preventDefault(); wheelSum = 0; return; }
    if (canScroll(e.target, direction)) { wheelSum = 0; return; }
    e.preventDefault();
    const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? stage.clientHeight : 1);
    if (now < wheelReadyAt || Math.abs(delta) < 4) { wheelSum = 0; return; }
    wheelSum += delta;
    if (Math.abs(wheelSum) >= 48) { wheelSum = 0; show(current + direction); }
  }, { passive: false });

  let touch = null;
  stage.addEventListener("touchstart", e => { touch = { x: e.touches[0].clientX, y: e.touches[0].clientY, scroll: panels[current].scrollTop, target: e.target }; }, { passive: true });
  stage.addEventListener("touchend", e => {
    if (!touch) return;
    const dx = e.changedTouches[0].clientX - touch.x, dy = e.changedTouches[0].clientY - touch.y;
    if (!busy && Math.abs(dy) > 65 && Math.abs(dy) > Math.abs(dx) * 1.3 && Math.abs(panels[current].scrollTop - touch.scroll) < 2 && !canScroll(touch.target, -Math.sign(dy)))
      show(current + (dy < 0 ? 1 : -1));
    touch = null;
  }, { passive: true });
  stage.addEventListener("touchcancel", () => { touch = null; });

  document.addEventListener("keydown", e => {
    if (e.defaultPrevented || document.querySelector("dialog[open]") || e.target.closest("input,textarea,select,[contenteditable='true']")) return;
    const d = ["ArrowDown", "PageDown"].includes(e.key) ? 1 : ["ArrowUp", "PageUp"].includes(e.key) ? -1 : 0;
    if (d && !canScroll(e.target, d)) { e.preventDefault(); show(current + d, true, true); }
  });

  document.body.classList.add("presentation");
  sync();
})();
