const PIN_REPARTIDOR = "1615";
const STORAGE_KEY_REPARTO = "tacos_pechochos_reparto_ok";
const STORAGE_KEY_PEDIDOS = "tacos_pechochos_pedidos_v1";
const CUENTA_TRANSFERENCIA = "4027660022755930";
const TELEFONOS_DESTINO_VALIDOS = new Set(["525614292479", "525636125710"]);
const FIREBASE_DB_URL = "https://tacos-pechochos-default-rtdb.firebaseio.com";

const carrito = [];
let ubicacionActual = null;
let ubicacionRepartidor = null;

const listaCarrito = document.getElementById("lista-carrito");
const totalCarrito = document.getElementById("total-carrito");
const btnCopiarCuenta = document.getElementById("btn-copiar-cuenta");
const inpCalleNum = document.getElementById("inp-calle-num");
const inpColonia = document.getElementById("inp-colonia");
const inpReferencias = document.getElementById("inp-referencias");
const inpTelCliente = document.getElementById("inp-tel-cliente");
const inpTelReparto = document.getElementById("inp-tel-reparto");
const selEstadoEnvio = document.getElementById("sel-estado-envio");
const btnWaCliente = document.getElementById("btn-wa-cliente");
const btnLlamarCliente = document.getElementById("btn-llamar-cliente");
const btnUbicacion = document.getElementById("btn-ubicacion");
const estadoGps = document.getElementById("estado-gps");
const btnUbicacionReparto = document.getElementById("btn-ubicacion-reparto");
const estadoGpsReparto = document.getElementById("estado-gps-reparto");
const chkIncluirGpsReparto = document.getElementById("chk-incluir-gps-reparto");
const gateReparto = document.getElementById("gate-reparto");
const panelRepartoPrivado = document.getElementById("panel-reparto-privado");
const inpPinReparto = document.getElementById("inp-pin-reparto");
const btnDesbloquearReparto = document.getElementById("btn-desbloquear-reparto");
const btnBloquearReparto = document.getElementById("btn-bloquear-reparto");
const inpBuscarPedido = document.getElementById("inp-buscar-pedido");
const btnBuscarPedido = document.getElementById("btn-buscar-pedido");
const resultadoBusquedaPedido = document.getElementById("resultado-busqueda-pedido");

if (btnCopiarCuenta) {
  btnCopiarCuenta.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(CUENTA_TRANSFERENCIA);
      const original = btnCopiarCuenta.textContent;
      btnCopiarCuenta.textContent = "✅ Copiada";
      window.setTimeout(() => (btnCopiarCuenta.textContent = original), 1400);
    } catch {
      alert("Cuenta para transferencia: " + CUENTA_TRANSFERENCIA);
    }
  });
}

function setModoReparto(activo) {
  if (!panelRepartoPrivado || !gateReparto) return;
  if (activo) {
    panelRepartoPrivado.classList.remove("oculto");
    gateReparto.classList.add("oculto");
    sessionStorage.setItem(STORAGE_KEY_REPARTO, "1");
  } else {
    panelRepartoPrivado.classList.add("oculto");
    gateReparto.classList.remove("oculto");
    sessionStorage.removeItem(STORAGE_KEY_REPARTO);
  }
}

const params = new URLSearchParams(window.location.search);
if (params.get("reparto") === "1" || sessionStorage.getItem(STORAGE_KEY_REPARTO) === "1") {
  setModoReparto(true);
}

if (btnDesbloquearReparto && inpPinReparto) {
  btnDesbloquearReparto.addEventListener("click", () => {
    if (inpPinReparto.value.trim() === PIN_REPARTIDOR) {
      inpPinReparto.value = "";
      setModoReparto(true);
    } else {
      alert("PIN incorrecto.");
    }
  });
}

if (btnBloquearReparto) {
  btnBloquearReparto.addEventListener("click", () => setModoReparto(false));
}

function activarPulsoNeon(el, duracion = 450) {
  el.classList.remove("neon-activo");
  void el.offsetWidth;
  el.classList.add("neon-activo");
  window.setTimeout(() => el.classList.remove("neon-activo"), duracion);
}

document.querySelectorAll(".btn-neon").forEach(btn =>
  btn.addEventListener("pointerdown", () => activarPulsoNeon(btn, 500))
);

document.querySelectorAll(".tarjeta").forEach(tarjeta => {
  const chkTodo = tarjeta.querySelector(".chk-todo");
  const comps = tarjeta.querySelectorAll(".chk-comp");
  const inpCantidad = tarjeta.querySelector(".inp-cantidad");
  const inpQueso = tarjeta.querySelector(".inp-queso-cant");

  if (chkTodo) {
    chkTodo.addEventListener("change", () => comps.forEach(c => (c.checked = chkTodo.checked)));
  }
  comps.forEach(c =>
    c.addEventListener("change", () => {
      if (chkTodo) chkTodo.checked = Array.from(comps).every(item => item.checked);
    })
  );
  if (inpCantidad && inpQueso) {
    inpCantidad.addEventListener("change", () => {
      const cant = parseInt(inpCantidad.value, 10) || 1;
      inpQueso.max = cant;
      if ((parseInt(inpQueso.value, 10) || 0) > cant) inpQueso.value = cant;
    });
  }
});

document.querySelectorAll(".btn-agregar").forEach(boton => {
  boton.addEventListener("click", () => {
    const tarjeta = boton.closest(".tarjeta");
    if (!tarjeta) return;
    const nombreTaco = tarjeta.dataset.nombre;
    const precioBase = Number(tarjeta.dataset.precio);
    const selCombinacion = tarjeta.querySelector(".sel-combinacion");
    const combinacion = selCombinacion
      ? selCombinacion.value
      : (tarjeta.dataset.combinacionFija || "");
    const cantidadInput = tarjeta.querySelector(".inp-cantidad");
    const quesoInput = tarjeta.querySelector(".inp-queso-cant");
    const chkTodo = tarjeta.querySelector(".chk-todo");
    const compsSeleccionados = Array.from(tarjeta.querySelectorAll(".chk-comp:checked")).map(c => c.value);

    const cantidad = parseInt(cantidadInput.value, 10);
    let cantidadQueso = parseInt(quesoInput.value, 10);
    if (isNaN(cantidad) || cantidad < 1) return alert("Ingresa al menos 1 taco.");
    if (isNaN(cantidadQueso) || cantidadQueso < 0) cantidadQueso = 0;
    if (cantidadQueso > cantidad) {
      alert("La cantidad con queso no puede ser mayor que " + cantidad + ".");
      quesoInput.value = cantidad;
      return;
    }

    const cantidadSinQueso = cantidad - cantidadQueso;
    const subtotal = cantidad * precioBase + cantidadQueso * 5;
    let resumenQueso = "Sin queso";
    if (cantidadQueso > 0 && cantidadSinQueso > 0) {
      resumenQueso = cantidadQueso + " con queso (+$5 c/u) y " + cantidadSinQueso + " sin queso";
    } else if (cantidadQueso > 0) {
      resumenQueso = cantidadQueso + " con queso (+$5 c/u)";
    }

    let textoComplementos = "Sin complementos extra";
    if (chkTodo && chkTodo.checked) {
      textoComplementos = "Todo junto (Cebolla, Frijoles, Papas y Nopales)";
    } else if (compsSeleccionados.length > 0) {
      textoComplementos = compsSeleccionados.join(", ");
    }

    carrito.push({ nombreTaco, combinacion, cantidad, resumenQueso, complementos: textoComplementos, subtotal });
    renderizarCarrito();

    const textoOriginal = boton.textContent;
    boton.textContent = "⚡ Agregado";
    window.setTimeout(() => (boton.textContent = textoOriginal), 700);
    cantidadInput.value = 1;
    quesoInput.value = 0;
    quesoInput.max = 1;
    if (chkTodo) chkTodo.checked = false;
    tarjeta.querySelectorAll(".chk-comp").forEach(c => (c.checked = false));
  });
});

function renderizarCarrito() {
  if (!listaCarrito || !totalCarrito) return;
  listaCarrito.innerHTML = "";
  if (carrito.length === 0) {
    listaCarrito.innerHTML = '<li class="vacio">Todavía no agregas tacos a tu orden.</li>';
    totalCarrito.textContent = "0";
    return;
  }
  let total = 0;
  carrito.forEach((item, indice) => {
    total += item.subtotal;
    const li = document.createElement("li");
    li.className = "item-carrito";
    const detalleCombo = item.combinacion ? ` (${item.combinacion})` : "";
    li.innerHTML = `<div class="item-info"><strong>${item.cantidad}x ${item.nombreTaco}${detalleCombo} — $${item.subtotal}</strong><span class="item-sub">${item.resumenQueso} · ${item.complementos}</span></div>`;
    const btnQuitar = document.createElement("button");
    btnQuitar.type = "button";
    btnQuitar.className = "btn-neon btn-quitar";
    btnQuitar.textContent = "Quitar";
    btnQuitar.addEventListener("click", () => {
      carrito.splice(indice, 1);
      renderizarCarrito();
    });
    li.appendChild(btnQuitar);
    listaCarrito.appendChild(li);
  });
  totalCarrito.textContent = total;
}

function normalizarTelefonoMx(raw) {
  const digits = (raw || "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.length === 10 ? "52" + digits : digits;
}

function claveTelefono10Digitos(raw) {
  const digits = (raw || "").replace(/\D/g, "");
  if (!digits) return "";
  return digits.length > 10 ? digits.slice(-10) : digits;
}

function firebaseConfigurada() {
  return Boolean(FIREBASE_DB_URL) && !FIREBASE_DB_URL.includes("TU-PROYECTO");
}

function leerPedidosGuardados() {
  try {
    const data = JSON.parse(localStorage.getItem(STORAGE_KEY_PEDIDOS) || "{}");
    return data && typeof data === "object" ? data : {};
  } catch {
    return {};
  }
}

function guardarPedidoEnHistorial(registro) {
  const claveTel = registro.telefonoCliente;
  if (!claveTel) return;
  const pedidos = leerPedidosGuardados();
  if (!Array.isArray(pedidos[claveTel])) pedidos[claveTel] = [];
  pedidos[claveTel].unshift(registro);
  localStorage.setItem(STORAGE_KEY_PEDIDOS, JSON.stringify(pedidos));
}

async function guardarPedidoEnFirebase(registro) {
  guardarPedidoEnHistorial(registro);
  if (!firebaseConfigurada()) return false;
  const url = `${FIREBASE_DB_URL}/pedidos/${encodeURIComponent(registro.telefonoCliente)}.json`;
  try {
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(registro)
    });
    return resp.ok;
  } catch {
    return false;
  }
}

function escaparTexto(texto) {
  const div = document.createElement("div");
  div.textContent = texto || "";
  return div.innerHTML;
}

function pintarResultadoPedido(ultimo, origenTexto) {
  if (!resultadoBusquedaPedido) return;
  const direccionTexto = [ultimo.calleNum, ultimo.colonia].filter(Boolean).join(", ") || "No especificada";
  const mapsHtml = ultimo.ubicacionLink
    ? `<a href="${escaparTexto(ultimo.ubicacionLink)}" target="_blank" rel="noopener noreferrer">📍 Abrir ubicación en Google Maps</a>`
    : "Sin pin GPS guardado";

  const itemsHtml = Array.isArray(ultimo.items) && ultimo.items.length > 0
    ? `<ul class="lista-items-reparto">${ultimo.items.map(it => {
        const combo = it.combinacion ? ` (${escaparTexto(it.combinacion)})` : "";
        return `<li>${escaparTexto(String(it.cantidad))}x ${escaparTexto(it.nombreTaco)}${combo} — $${escaparTexto(String(it.subtotal))} · ${escaparTexto(it.resumenQueso)} · ${escaparTexto(it.complementos)}</li>`;
      }).join("")}</ul>`
    : "";

  if (inpTelReparto) inpTelReparto.value = ultimo.telefonoCliente;
  actualizarEnlaceLlamada();

  resultadoBusquedaPedido.innerHTML = `
    <div><strong>💵 Total a pagar:</strong> $${escaparTexto(String(ultimo.total))} MXN</div>
    <div><strong>🏠 Dirección:</strong> ${escaparTexto(direccionTexto)}</div>
    <div><strong>📝 Referencias:</strong> ${escaparTexto(ultimo.referencias || "Ninguna")}</div>
    <div><strong>📲 Enviado a WhatsApp:</strong> ${escaparTexto(ultimo.enviadoA)}</div>
    <div><strong>🗺️ Ubicación:</strong> ${mapsHtml}</div>
    ${itemsHtml}
    <div style="font-size:0.78rem; color:var(--texto-suave); margin-top:6px;">Registrado: ${escaparTexto(ultimo.fecha)} · ${escaparTexto(origenTexto)}</div>
  `;
}

async function buscarPedidoEnFirebase(rawTel) {
  if (!resultadoBusquedaPedido) return;
  const claveTel = claveTelefono10Digitos(rawTel);
  if (!claveTel) {
    resultadoBusquedaPedido.innerHTML = '<span style="color:#ff7b86;">Escribe el teléfono del cliente para consultar.</span>';
    return;
  }

  resultadoBusquedaPedido.textContent = "Consultando pedido en Firebase...";

  if (firebaseConfigurada()) {
    const url = `${FIREBASE_DB_URL}/pedidos/${encodeURIComponent(claveTel)}.json?orderBy="timestamp"&limitToLast=1`;
    try {
      const resp = await fetch(url);
      if (resp.ok) {
        const data = await resp.json();
        if (data && typeof data === "object") {
          const registros = Object.values(data).sort((a, b) => (b.timestamp || 0) - (a.timestamp || 0));
          if (registros.length > 0) {
            pintarResultadoPedido(registros[0], "Firebase Realtime Database");
            return;
          }
        }
      }
    } catch {
      // Fallback a localStorage
    }
  }

  const listaLocal = leerPedidosGuardados()[claveTel];
  if (Array.isArray(listaLocal) && listaLocal.length > 0) {
    pintarResultadoPedido(listaLocal[0], "Respaldo local (sin conexión a Firebase)");
    return;
  }

  resultadoBusquedaPedido.innerHTML = `<span style="color:#ff7b86;">No se encontró ningún pedido para el teléfono ${escaparTexto(claveTel)}.</span>`;
}

if (btnBuscarPedido && inpBuscarPedido) {
  btnBuscarPedido.addEventListener("click", () => buscarPedidoEnFirebase(inpBuscarPedido.value));
  inpBuscarPedido.addEventListener("keydown", e => {
    if (e.key === "Enter") {
      e.preventDefault();
      buscarPedidoEnFirebase(inpBuscarPedido.value);
    }
  });
}

function actualizarEnlaceLlamada() {
  if (!btnLlamarCliente) return;
  const digits = ((inpTelReparto && inpTelReparto.value) || (inpTelCliente && inpTelCliente.value) || "").replace(/\D/g, "");
  btnLlamarCliente.href = digits ? "tel:" + digits : "#";
}

if (inpTelCliente) {
  inpTelCliente.addEventListener("input", () => {
    if (inpTelReparto) inpTelReparto.value = inpTelCliente.value;
    actualizarEnlaceLlamada();
  });
}
if (inpTelReparto) inpTelReparto.addEventListener("input", actualizarEnlaceLlamada);

if (selEstadoEnvio) {
  selEstadoEnvio.addEventListener("change", () => {
    if (selEstadoEnvio.value === "entregado") {
      if (chkIncluirGpsReparto) chkIncluirGpsReparto.checked = false;
      ubicacionRepartidor = null;
      if (btnUbicacionReparto) btnUbicacionReparto.textContent = "📍 Mi ubicación actual";
      if (estadoGpsReparto) {
        estadoGpsReparto.textContent = "Entrega marcada como entregada: ubicación detenida y no se compartirá.";
        estadoGpsReparto.className = "estado-gps";
      }
    }
  });
}

if (btnUbicacionReparto) {
  btnUbicacionReparto.addEventListener("click", () => {
    if (!navigator.geolocation) return;
    btnUbicacionReparto.disabled = true;
    btnUbicacionReparto.textContent = "📡 Obteniendo...";
    navigator.geolocation.getCurrentPosition(pos => {
      const lat = pos.coords.latitude.toFixed(6);
      const lng = pos.coords.longitude.toFixed(6);
      ubicacionRepartidor = { lat, lng, link: "https://maps.google.com/?q=" + lat + "," + lng };
      btnUbicacionReparto.disabled = false;
      btnUbicacionReparto.textContent = "✅ Ubicación lista";
      if (estadoGpsReparto) {
        estadoGpsReparto.textContent = "Ubicación del repartidor lista (~" + Math.round(pos.coords.accuracy) + " m): " + lat + ", " + lng;
        estadoGpsReparto.className = "estado-gps ok";
      }
    }, () => {
      btnUbicacionReparto.disabled = false;
      btnUbicacionReparto.textContent = "📍 Mi ubicación actual";
      if (estadoGpsReparto) {
        estadoGpsReparto.textContent = "No se pudo obtener la ubicación del repartidor.";
        estadoGpsReparto.className = "estado-gps error";
      }
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 });
  });
}

if (btnWaCliente) {
  btnWaCliente.addEventListener("click", () => {
    const tel = normalizarTelefonoMx((inpTelReparto && inpTelReparto.value) || (inpTelCliente && inpTelCliente.value));
    if (!tel) return alert("Ingresa el teléfono del cliente para contactar por WhatsApp.");
    const estado = selEstadoEnvio ? selEstadoEnvio.value : "camino";
    const mensajes = {
      camino: "Hola, soy Diego, repartidor de *Tacos Pechochos* (5648601615). Tus tacos ya salieron y voy en camino.",
      llegue: "Hola, soy Diego, repartidor de *Tacos Pechochos* (5648601615). Ya llegué afuera de tu domicilio.",
      entregado: "Hola, tu pedido de *Tacos Pechochos* fue entregado por Diego. ¡Gracias y buen provecho!"
    };
    const lineas = [mensajes[estado] || mensajes.camino];
    if (estado !== "entregado" && chkIncluirGpsReparto && chkIncluirGpsReparto.checked && ubicacionRepartidor) {
      lineas.push("", "Pin GPS: " + ubicacionRepartidor.link);
    }
    window.open("https://wa.me/" + tel + "?text=" + encodeURIComponent(lineas.join("\n")), "_blank");
  });
}

if (btnUbicacion) {
  btnUbicacion.addEventListener("click", () => {
    if (!navigator.geolocation) return;
    btnUbicacion.disabled = true;
    btnUbicacion.textContent = "📡 Obteniendo ubicación...";
    navigator.geolocation.getCurrentPosition(pos => {
      const lat = pos.coords.latitude.toFixed(6);
      const lng = pos.coords.longitude.toFixed(6);
      ubicacionActual = { lat, lng, link: "https://maps.google.com/?q=" + lat + "," + lng };
      btnUbicacion.disabled = false;
      btnUbicacion.textContent = "✅ Ubicación lista";
      if (estadoGps) {
        estadoGps.textContent = "Ubicación detectada (precisión ~" + Math.round(pos.coords.accuracy) + " m): " + lat + ", " + lng;
        estadoGps.className = "estado-gps ok";
      }
    }, () => {
      btnUbicacion.disabled = false;
      btnUbicacion.textContent = "📍 Obtener mi ubicación actual";
      if (estadoGps) {
        estadoGps.textContent = "No se pudo obtener la ubicación.";
        estadoGps.className = "estado-gps error";
      }
    }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 });
  });
}

document.querySelectorAll(".btn-wa").forEach(botonWa => {
  if (botonWa.id === "btn-wa-cliente") return;
  botonWa.addEventListener("click", async () => {
    if (carrito.length === 0) return alert("Primero agrega al menos un taco a tu pedido.");
    const calleNum = inpCalleNum ? inpCalleNum.value.trim() : "";
    const colonia = inpColonia ? inpColonia.value.trim() : "";
    const referencias = inpReferencias ? inpReferencias.value.trim() : "";
    const telCliente = inpTelCliente ? inpTelCliente.value.trim() : "";
    if (!ubicacionActual && (!calleNum || !colonia)) {
      return alert("Escribe tu calle, número y colonia, o pulsa 'Obtener mi ubicación actual'.");
    }

    const telefonoDestino = TELEFONOS_DESTINO_VALIDOS.has(botonWa.dataset.telefono)
      ? botonWa.dataset.telefono
      : "525614292479";

    let total = 0;
    const lineas = ["Hola, quiero hacer mi pedido en *Tacos Pechochos*:", ""];
    carrito.forEach(item => {
      total += item.subtotal;
      const detalleCombo = item.combinacion ? " (" + item.combinacion + ")" : "";
      lineas.push("• *" + item.cantidad + "x " + item.nombreTaco + detalleCombo + "* — $" + item.subtotal);
      lineas.push("  - Queso: " + item.resumenQueso);
      lineas.push("  - Complementos: " + item.complementos);
    });
    lineas.push("", "*Datos de entrega:*");
    if (calleNum) lineas.push("• Calle y número: " + calleNum);
    if (colonia) lineas.push("• Colonia: " + colonia);
    if (referencias) lineas.push("• Referencias: " + referencias);
    if (telCliente) lineas.push("• Teléfono del cliente: " + telCliente);
    if (ubicacionActual) lineas.push("• Ubicación en mapa: " + ubicacionActual.link);
    lineas.push("*Total*: $" + total);

    const claveTel = claveTelefono10Digitos(telCliente);
    const urlWa = "https://wa.me/" + telefonoDestino + "?text=" + encodeURIComponent(lineas.join("\n"));
    const ventanaWa = window.open(urlWa, "_blank");

    if (claveTel) {
      const registro = {
        telefonoCliente: claveTel,
        enviadoA: telefonoDestino,
        total: Number(total) || 0,
        items: carrito.map(it => ({ ...it })),
        calleNum,
        colonia,
        referencias,
        ubicacionLink: ubicacionActual ? ubicacionActual.link : "",
        lat: ubicacionActual ? ubicacionActual.lat : "",
        lng: ubicacionActual ? ubicacionActual.lng : "",
        fecha: new Date().toLocaleString("es-MX"),
        timestamp: Date.now()
      };
      await guardarPedidoEnFirebase(registro);
    }

    if (!ventanaWa) {
      window.location.href = urlWa;
    }
  });
});
