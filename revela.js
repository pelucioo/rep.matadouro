// Conteúdo das seções aparece subindo e clareando, em sequência, quando entra na tela
// (no computador, quando a seção chega; no celular, conforme a rolagem)
(() => {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  const alvos = [
    ".hero-content > *", ".titulo", ".subtitulo", ".numeros > li", ".texto-formatado > p", ".historia-foto", ".pilares > li",
    ".casa-galeria", ".casa-controles", ".casa-itens > li", ".caixinha-col", ".caixinha-valor", ".local-layout", ".casa-convite", ".eventos-grid > *", ".escola-titulo", ".escola-areas > li", ".frase", ".artistas > *",
    ".empresas-intro", ".marquee", ".depoimentos"
  ].map(s => "[data-slide] " + s).join(",");
  const els = [...document.querySelectorAll(alvos)];
  els.forEach(e => e.classList.add("revela"));
  let fila = [], agendado = false;
  const solta = () => {
    agendado = false;
    fila.sort((a, b) => a.compareDocumentPosition(b) & 4 ? -1 : 1)
        .forEach((e, i) => { e.style.setProperty("--d", Math.min(i, 7) * 90 + 150 + "ms"); e.classList.add("visivel"); });
    fila = [];
  };
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (en.isIntersecting) { if (!en.target.classList.contains("visivel")) fila.push(en.target); }
      else if (en.boundingClientRect.height === 0) en.target.classList.remove("visivel"); // seção escondida: repete ao voltar
    });
    if (fila.length && !agendado) { agendado = true; requestAnimationFrame(solta); }
  }, { threshold: 0.12 });
  els.forEach(e => io.observe(e));
})();
