// Repositorio Ganadero: buscador de palabras, filtro de razas y calculadora «un parto por año».
(() => {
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

  // Carrusel dibujo ↔ foto real de cada raza. Alterna solo cada ~4 s (desfasado entre tarjetas); se detiene al pasar el
  // mouse o enfocar, y para siempre si la persona elige una vista. Sin movimiento automático si pide menos movimiento.
  const quieto = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelectorAll("[data-carrusel]").forEach((carrusel, i) => {
    const vistas = carrusel.querySelectorAll("[data-vista]");
    const botones = carrusel.querySelectorAll("[data-ir]");
    let actual = "dibujo";
    let pausado = false;
    let elegido = false;
    const mostrar = (nombre) => {
      actual = nombre;
      vistas.forEach((v) => {
        const activa = v.dataset.vista === nombre;
        v.classList.toggle("is-activa", activa);
        v.setAttribute("aria-hidden", String(!activa));
      });
      botones.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.ir === nombre)));
    };
    botones.forEach((b) =>
      b.addEventListener("click", () => {
        elegido = true;
        mostrar(b.dataset.ir);
      }),
    );
    ["mouseenter", "focusin"].forEach((ev) => carrusel.addEventListener(ev, () => (pausado = true)));
    ["mouseleave", "focusout"].forEach((ev) => carrusel.addEventListener(ev, () => (pausado = false)));
    if (!quieto) {
      setTimeout(() => {
        setInterval(() => {
          if (!pausado && !elegido && !document.hidden) mostrar(actual === "dibujo" ? "foto" : "dibujo");
        }, 4000);
      }, (i % 4) * 700);
    }
  });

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
