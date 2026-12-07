// Repositorio Ganadero: buscador de palabras, juego del truco, clima (razas + índice de calor), cronómetro de ordeño,
// filtro y visor de razas, y calculadora «un parto por año».
(() => {
  const quieto = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Palabra del video → sección. Para agregar una nueva, súmala aquí y en la lista de .palabras del HTML.
  const PALABRAS = {
    RAZAS: "#razas", RAZA: "#razas", TRUCO: "#truco", TRUCOS: "#truco", TIPOS: "#truco", PARTO: "#parto", PARTOS: "#parto",
    CLIMA: "#clima", CLIMAS: "#clima", CALOR: "#clima", ORDENO: "#ordeno", ORDENA: "#ordeno", MAQUINA: "#ordeno",
  };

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

  // «Ejemplos: Holstein, Jersey…» del truco: lleva a las razas ya filtradas por ese tipo.
  document.querySelectorAll("[data-ver-tipo]").forEach((a) =>
    a.addEventListener("click", () => {
      const boton = document.querySelector(`[data-filtro="${a.dataset.verTipo}"]`);
      if (boton) boton.click();
    }),
  );

  // Juego del truco: foto real → ¿leche, carne o doble propósito? El crédito sale de la ficha de la raza.
  const juego = document.querySelector("[data-juego]");
  if (juego) {
    const RONDAS = [
      { raza: "holstein", tipo: "leche", por: "Huesuda, en forma de cuña y con una ubre grande." },
      { raza: "angus", tipo: "carne", por: "Un bloque: ancha, profunda y llena de músculo." },
      { raza: "simmental", tipo: "doble", por: "Musculosa pero con buena ubre: está en el medio." },
      { raza: "jersey", tipo: "leche", por: "Chica, angulosa y huesuda: toda su comida va a la leche." },
      { raza: "charolais", tipo: "carne", por: "Enorme y musculosa: de las razas de carne más pesadas." },
      { raza: "girolando", tipo: "leche", por: "Cruce de Holstein con Gyr: leche que aguanta el calor del trópico." },
    ];
    const NOMBRE = { leche: "de leche", carne: "de carne", doble: "doble propósito" };
    const foto = juego.querySelector("[data-juego-foto]");
    const credito = juego.querySelector("[data-juego-credito]");
    const progreso = juego.querySelector("[data-juego-progreso]");
    const resultado = juego.querySelector("[data-juego-resultado]");
    const siguiente = juego.querySelector("[data-juego-siguiente]");
    const opciones = juego.querySelectorAll("[data-respuesta]");
    let ronda = 0;
    let aciertos = 0;
    const ficha = (raza) => document.querySelector(`.raza[data-raza="${raza}"]`);
    const mostrar = () => {
      const r = RONDAS[ronda];
      const f = ficha(r.raza);
      foto.src = `/ganadero/img/fotos/${r.raza}.webp`;
      foto.alt = "Foto real de una vaca: adivina de qué tipo es";
      credito.innerHTML = f ? f.querySelector(".raza__credito").innerHTML : "";
      progreso.textContent = `Vaca ${ronda + 1} de ${RONDAS.length} · aciertos: ${aciertos}`;
      resultado.textContent = "";
      resultado.className = "juego__resultado";
      opciones.forEach((b) => { b.disabled = false; b.removeAttribute("data-estado"); });
      siguiente.hidden = true;
    };
    opciones.forEach((b) =>
      b.addEventListener("click", () => {
        const r = RONDAS[ronda];
        const bien = b.dataset.respuesta === r.tipo;
        if (bien) aciertos += 1;
        const nombre = ficha(r.raza)?.querySelector("h3").textContent ?? r.raza;
        opciones.forEach((o) => {
          o.disabled = true;
          if (o.dataset.respuesta === r.tipo) o.dataset.estado = "bien";
          else if (o === b) o.dataset.estado = "mal";
        });
        resultado.className = `juego__resultado juego__resultado--${bien ? "bien" : "mal"}`;
        resultado.textContent = `${bien ? "¡Correcto!" : "Casi."} Es ${nombre}, ${NOMBRE[r.tipo]}. ${r.por}`;
        progreso.textContent = `Vaca ${ronda + 1} de ${RONDAS.length} · aciertos: ${aciertos}`;
        siguiente.textContent = ronda + 1 < RONDAS.length ? "Siguiente vaca" : `Terminaste: ${aciertos} de ${RONDAS.length}. Jugar otra vez`;
        siguiente.hidden = false;
      }),
    );
    siguiente.addEventListener("click", () => {
      ronda += 1;
      if (ronda >= RONDAS.length) { ronda = 0; aciertos = 0; }
      mostrar();
    });
    mostrar();
  }

  // Clima (ep. 2): eliges tu clima y salen las razas de leche que le van, con su dibujo de la serie.
  const CLIMAS = {
    fresco: {
      razas: [
        ["holstein", "Holstein", "La que más leche da. Aquí rinde al máximo, si come bien."],
        ["jersey", "Jersey", "Más pequeña; leche con mucha grasa."],
        ["pardo", "Pardo Suizo", "Viene de los Alpes."],
      ],
      ojo: "Aun en clima fresco, dale sombra y agua en los días de sol fuerte.",
    },
    templado: {
      razas: [
        ["jersey", "Jersey", "Suele aguantar el calor mejor que la Holstein."],
        ["holstein", "Holstein", "Sí, pero con sombra y mucha agua en los días calurosos."],
        ["girolando", "Girolando", "Si los veranos son fuertes."],
      ],
      ojo: "Vigila la respiración en las tardes calurosas: más de 60 por minuto es calor.",
    },
    caliente: {
      razas: [
        ["girolando", "Girolando", "Cruce de Holstein y Gyr: leche con aguante. En Brasil, cerca del 80 % de la leche sale de estos cruces."],
        ["gyr", "Gyr", "Cebú de la India: más glándulas de sudor y pelo corto. Aguanta el sol, pero da menos leche."],
        ["jersey", "Jersey", "De las europeas, la que mejor lo lleva."],
      ],
      ojo: "¿Una Holstein en tierra caliente? Solo con sombra, mucha agua y ordeño en las horas frescas, como la de Bartolo.",
    },
  };
  const climas = document.querySelectorAll("[data-clima]");
  const climaRes = document.querySelector("[data-clima-resultado]");
  if (climaRes) {
    climas.forEach((boton) =>
      boton.addEventListener("click", () => {
        const c = CLIMAS[boton.dataset.clima];
        climas.forEach((b) => b.setAttribute("aria-pressed", String(b === boton)));
        climaRes.replaceChildren();
        const lista = document.createElement("ol");
        lista.className = "clima__razas";
        c.razas.forEach(([id, nombre, por]) => {
          const li = document.createElement("li");
          const img = document.createElement("img");
          img.src = `/ganadero/img/${id}.webp`;
          img.alt = `${nombre}, dibujo de la serie`;
          img.width = 192;
          img.height = 124;
          img.loading = "lazy";
          const b = document.createElement("b");
          b.textContent = nombre;
          const p = document.createElement("p");
          p.textContent = por;
          li.append(img, b, p);
          lista.append(li);
        });
        const ojo = document.createElement("p");
        ojo.className = "clima__ojo";
        ojo.textContent = c.ojo;
        climaRes.append(lista, ojo);
      }),
    );
  }

  // Índice de temperatura y humedad (ITH): ITH = (1,8·T + 32) − (0,55 − 0,0055·HR)·(1,8·T − 26).
  const ith = document.querySelector("[data-ith-form]");
  const ithRes = document.querySelector("[data-ith-resultado]");
  if (ith && ithRes) {
    const NIVELES = [
      [68, "Sin estrés por calor", "Bien. Igual, que no le falten agua ni sombra."],
      [72, "Empieza el estrés", "Las vacas de alta producción ya lo sienten: sombra y agua de sobra."],
      [80, "Estrés leve", "Respira más rápido y come menos. Sombra, agua y ordeño en las horas frescas."],
      [90, "Estrés moderado", "Baja la leche. Además de sombra y agua, ventiladores o aspersores si los tienes."],
      [Infinity, "Estrés severo", "Peligro para la vaca: enfríala ya y llama a tu veterinario si jadea con la boca abierta."],
    ];
    ith.addEventListener("submit", (e) => {
      e.preventDefault();
      const t = Number(ith.elements.namedItem("temp").value);
      const hr = Number(ith.elements.namedItem("humedad").value);
      if (!Number.isFinite(t) || !Number.isFinite(hr)) return;
      const valor = Math.round(1.8 * t + 32 - (0.55 - 0.0055 * hr) * (1.8 * t - 26)); // el nivel sale del número que se muestra
      const [, nivel, consejo] = NIVELES.find(([tope]) => valor < tope);
      ithRes.querySelector("[data-ith-valor]").textContent = `ITH ${valor}`;
      ithRes.querySelector("[data-ith-nivel]").textContent = nivel;
      ithRes.querySelector("[data-ith-consejo]").textContent = consejo;
      ithRes.dataset.nivel = String(NIVELES.findIndex(([tope]) => valor < tope));
      ithRes.hidden = false;
    });
  }

  // Cronómetro de la rutina de ordeño (ep. 3): la unidad va entre 60 y 90 s después de tocar la ubre.
  const rutina = document.querySelector("[data-rutina]");
  if (rutina) {
    const seg = rutina.querySelector("[data-rutina-seg]");
    const aguja = rutina.querySelector("[data-rutina-aguja]");
    const estado = rutina.querySelector("[data-rutina-estado]");
    const iniciar = rutina.querySelector("[data-rutina-iniciar]");
    const pasos = rutina.querySelectorAll("[data-paso-rutina]");
    const TOPE = 120;
    let desde = null;
    let reloj = null;
    const marcarPaso = (n) => pasos.forEach((p) => p.classList.toggle("paso--ahora", Number(p.dataset.pasoRutina) === n));
    const pintar = () => {
      const s = desde === null ? 0 : Math.floor((Date.now() - desde) / 1000);
      seg.textContent = `${s} s`;
      aguja.style.left = `${(Math.min(s, TOPE) / TOPE) * 100}%`;
      rutina.dataset.fase = desde === null ? "" : s < 60 ? "prepara" : s <= 90 ? "coloca" : "tarde";
      if (desde === null) return;
      if (s < 60) {
        estado.textContent = "Despunta, presella y seca. Todavía no pongas la unidad.";
        marcarPaso(s < 20 ? 1 : s < 45 ? 2 : 3);
      } else if (s <= 90) {
        estado.textContent = "¡Ahora! Coloca la unidad.";
        marcarPaso(4);
      } else {
        estado.textContent = "Pasaron los 90 s: colócala ya. La próxima vez, un poco antes.";
        marcarPaso(4);
      }
    };
    iniciar.addEventListener("click", () => {
      desde = Date.now();
      iniciar.textContent = "Volver a empezar";
      if (reloj) clearInterval(reloj);
      reloj = setInterval(pintar, 250);
      pintar();
    });
    rutina.querySelector("[data-rutina-reiniciar]").addEventListener("click", () => {
      if (reloj) clearInterval(reloj);
      reloj = null;
      desde = null;
      iniciar.textContent = "Empezar";
      estado.textContent = "Listo para empezar.";
      marcarPaso(0);
      pintar();
    });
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
