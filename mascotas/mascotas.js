// Mascotas con Luna: buscador de palabras y lista del plan de fin de año (se guarda en el teléfono y se imprime).
(() => {
  // Palabra del video → sección. Para agregar una nueva, súmala aquí y en la lista de .palabras del HTML.
  const PALABRAS = {
    CALMA: "#calma", PLAN: "#calma", PIROTECNIA: "#calma", FUEGOS: "#calma", MIEDO: "#senales", SENALES: "#senales",
    PETARDO: "#petardo", PETARDOS: "#petardo",
  };

  const limpiar = (t) => t.trim().toUpperCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^A-Z]/g, "");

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

  // Plan de fin de año: casillas que se guardan en localStorage (si el navegador lo permite).
  const plan = document.querySelector("[data-plan]");
  if (plan) {
    const CLAVE = "mascotas-plan-31";
    const casillas = [...plan.querySelectorAll("input[data-paso]")];
    const progreso = plan.querySelector("[data-plan-progreso]");
    const barra = plan.querySelector("[data-plan-barra]");
    const leer = () => {
      try {
        return JSON.parse(localStorage.getItem(CLAVE) || "[]");
      } catch {
        return [];
      }
    };
    const guardar = () => {
      try {
        localStorage.setItem(CLAVE, JSON.stringify(casillas.filter((c) => c.checked).map((c) => c.dataset.paso)));
      } catch {
        /* sin almacenamiento: la lista funciona igual, solo no se recuerda */
      }
    };
    const pintar = () => {
      const hechos = casillas.filter((c) => c.checked).length;
      progreso.textContent = hechos === casillas.length ? `¡Listo! ${hechos} de ${casillas.length}: tu mascota está preparada.` : `${hechos} de ${casillas.length} listos`;
      barra.style.width = `${(hechos / casillas.length) * 100}%`;
      plan.dataset.completo = String(hechos === casillas.length);
    };
    const guardados = leer();
    casillas.forEach((c) => {
      c.checked = guardados.includes(c.dataset.paso);
      c.addEventListener("change", () => {
        guardar();
        pintar();
      });
    });
    plan.querySelector("[data-plan-borrar]").addEventListener("click", () => {
      casillas.forEach((c) => (c.checked = false));
      guardar();
      pintar();
    });
    plan.querySelector("[data-plan-imprimir]").addEventListener("click", () => window.print());
    pintar();
  }
})();
