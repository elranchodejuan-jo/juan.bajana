// Repositorio Ganadero: buscador de palabras, filtro y visor de razas, y calculadora «un parto por año».
(() => {
  const quieto = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Palabra del video → sección. Para agregar una nueva, súmala aquí y en la lista de .palabras del HTML.
  const PALABRAS = { RAZAS: "#razas", RAZA: "#razas", PARTO: "#parto", PARTOS: "#parto" };

  const limpiar = (t) => t.trim().toUpperCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Z]/g, "");

  const buscador = document.querySelector("[data-buscador]");
  if (buscador) {
    const estado = buscador.querySelector("[data-estado]");
    buscador.addEventListener("submit", (e) => {
      e.preventDefault();
      const palabra = limpiar(buscador.elements.namedItem("palabra").value);
      const destino = PALABRAS[palabra];
      if (destino) {
        estado.textContent = "";
        location.hash = destino;
      } else {
        estado.textContent = palabra ? `Aún no hay material para «${palabra}». Revisa la lista de abajo.` : "Escribe la palabra que viste en el video.";
      }
    });
  }

  // Filtro de razas
  const filtros = document.querySelectorAll("[data-filtro]");
  const razas = document.querySelectorAll(".raza");
  filtros.forEach((boton) =>
    boton.addEventListener("click", () => {
      const tipo = boton.dataset.filtro;
      filtros.forEach((b) => b.setAttribute("aria-pressed", String(b === boton)));
      razas.forEach((r) => {
        r.hidden = tipo !== "todas" && !r.dataset.tipos.split(" ").includes(tipo);
      });
    }),
  );

  // Visor de cada raza: al tocar la foto se abre en grande; deslizando (o con flechas/teclado) se ve la animación
  // de la serie. El video solo carga y corre cuando está a la vista.
  const visor = document.querySelector("[data-visor]");
  if (visor) {
    const pista = visor.querySelector("[data-pista]");
    const foto = visor.querySelector("[data-visor-foto]");
    const credito = visor.querySelector("[data-visor-credito]");
    const video = visor.querySelector("[data-visor-video]");
    const titulo = visor.querySelector("[data-visor-titulo]");
    const puntos = visor.querySelectorAll("[data-punto]");
    const flechas = visor.querySelectorAll("[data-paso]");
    const aviso = visor.querySelector("[data-desliza]");
    let lamina = 0;
    let origen = null;

    const marcar = (n) => {
      lamina = n;
      puntos.forEach((p) => p.setAttribute("aria-selected", String(Number(p.dataset.punto) === n)));
      flechas.forEach((f) => (f.disabled = (Number(f.dataset.paso) < 0 && n === 0) || (Number(f.dataset.paso) > 0 && n === 1)));
      if (n === 1) {
        aviso.hidden = true;
        if (video.paused && video.play) video.play().catch(() => {});
      } else if (video.pause) {
        video.pause();
      }
    };
    const ir = (n) => {
      const destino = Math.max(0, Math.min(1, n));
      if (pista.scrollTo) pista.scrollTo({ left: destino * pista.clientWidth, behavior: quieto ? "auto" : "smooth" });
      marcar(destino);
    };
    pista.addEventListener("scroll", () => {
      if (pista.clientWidth) marcar(Math.round(pista.scrollLeft / pista.clientWidth));
    }, { passive: true });
    puntos.forEach((p) => p.addEventListener("click", () => ir(Number(p.dataset.punto))));
    flechas.forEach((f) => f.addEventListener("click", () => ir(lamina + Number(f.dataset.paso))));
    pista.addEventListener("keydown", (e) => {
      if (e.key === "ArrowRight") { e.preventDefault(); ir(1); }
      if (e.key === "ArrowLeft") { e.preventDefault(); ir(0); }
    });

    const cerrar = () => {
      if (video.pause) video.pause();
      if (visor.open && visor.close) visor.close();
      visor.removeAttribute("open");
      document.body.classList.remove("con-visor");
      if (origen) origen.focus();
    };
    visor.querySelector("[data-cerrar]").addEventListener("click", cerrar);
    visor.addEventListener("click", (e) => { if (e.target === visor) cerrar(); }); // clic fuera del panel
    visor.addEventListener("close", () => document.body.classList.remove("con-visor"));

    document.querySelectorAll("[data-abrir]").forEach((boton) =>
      boton.addEventListener("click", () => {
        const raza = boton.closest(".raza");
        const img = boton.querySelector("img");
        origen = boton;
        titulo.textContent = raza.querySelector("h3").textContent;
        foto.src = img.getAttribute("src");
        foto.alt = img.alt;
        credito.innerHTML = raza.querySelector(".raza__credito").innerHTML;
        video.poster = `/ganadero/img/${raza.dataset.raza}.webp`;
        video.src = `/ganadero/anim/${raza.dataset.raza}.mp4`;
        video.setAttribute("aria-label", raza.dataset.animAlt || "");
        aviso.hidden = false;
        if (visor.showModal) visor.showModal();
        else visor.setAttribute("open", "");
        document.body.classList.add("con-visor");
        pista.scrollLeft = 0;
        marcar(0);
        pista.focus();
      }),
    );
  }

  // Calculadora: parto = servicio + gestación; para un ternero por año (365 días) debe volver a preñarse
  // a más tardar 365 − gestación días después del parto (82 días con 283 de gestación).
  const calc = document.querySelector("[data-calculadora]");
  const res = document.querySelector("[data-resultado]");
  if (calc && res) {
    const fecha = new Intl.DateTimeFormat("es", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
    const sumar = (d, dias) => new Date(d.getTime() + dias * 86400000);
    calc.addEventListener("submit", (e) => {
      e.preventDefault();
      const valor = calc.elements.namedItem("servicio").value;
      if (!valor) return;
      const servicio = new Date(`${valor}T00:00:00Z`);
      const gestacion = Number(calc.elements.namedItem("tipo").value);
      const abiertos = 365 - gestacion;
      const parto = sumar(servicio, gestacion);
      const limite = sumar(parto, abiertos);
      res.querySelector("[data-parto]").textContent = fecha.format(parto);
      res.querySelector("[data-limite]").textContent = fecha.format(limite);
      res.querySelector("[data-explica]").textContent =
        `Con ${gestacion} días de gestación, solo quedan ${abiertos} días después del parto para que vuelva a quedar preñada y tenga un ternero cada año.`;
      res.hidden = false;
    });
  }
})();
