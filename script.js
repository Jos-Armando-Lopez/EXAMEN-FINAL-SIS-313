let datos = null;
let carrito = [];
let pagina = 0;
let encontrados = [];
let slideActual = 0;
let temporizador;
const VISTAS_EXTRA = ["servicio", "nosotros", "legoland", "indice", "padres", "login", "registro", "aviso"];
let usuario = null;

const $ = (id) => document.getElementById(id);
const listaNovedades = $("lista-novedades");
const modal = $("modal");
const caja = $("box");
const resultados = $("res");

//GET - CARGAR DATOS (data.json)
async function cargarDatos() {
  try {
    const rest = await fetch("data.json");
    datos = await rest.json();
  } catch (error) {
    document.body.insertAdjacentHTML(
      "afterbegin",
      `<p class="aviso">No se pudo cargar data.json. Abre la página con un servidor local (python -m http.server) en vez de doble clic.</p>`,
    );
    return;
  }

  mostrarBanner();
  mostrarNovedades();
  mostrarLinks();
  mostrarFooter();
  mostrarProductos();
  mostrarPlay();
  mostrarShop();
  mostrarExtras();
  mostrarPieLogin();
  prepararRegistro();
  mostrarCarrito();
  mostrarVista(location.hash.slice(1));
}

cargarDatos();

//NAVEGACION ENTRE SECCIONES (Home, Products, Play, Shop)
function ir(vista) {
  if (location.hash === "#" + vista) mostrarVista(vista);
  else location.hash = vista;
}

function mostrarVista(vista) {
  if (!["home", "products", "play", "shop", ...VISTAS_EXTRA].includes(vista)) vista = "home";

  document.querySelectorAll(".vista").forEach((v) => {
    v.classList.toggle("activa", v.id === "vista-" + vista);
  });
  document.querySelectorAll(".tabs a").forEach((t) => {
    t.classList.toggle("on", t.id === "tab-" + vista);
  });
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", () => mostrarVista(location.hash.slice(1)));

//===================== HOME =====================
function siguiente() {
  listaNovedades.scrollTop += 80;
}

function anterior() {
  listaNovedades.scrollTop -= 80;
}

//BANNER DESTACADO (cambia solo cada 4 segundos)
function mostrarBanner() {
  $("banner").innerHTML = "";
  let puntos = "";

  datos.cols.forEach((c, i) => {
    $("banner").innerHTML += `
      <div class="bslide ${i === 0 ? "on" : ""}" onclick="ir('${c.key}')">
        <img src="${c.imagen}" alt="${c.title}" />
        <h3>${c.lema}</h3>
      </div>
    `;
    puntos += `<button class="${i === 0 ? "on" : ""}" onclick="cambiarBanner(${i}); iniciarBanner()" aria-label="Banner ${i + 1}"></button>`;
  });

  $("banner").innerHTML += `<div class="bdots">${puntos}</div>`;
  iniciarBanner();
}

function cambiarBanner(n) {
  const slides = document.querySelectorAll(".bslide");
  const puntos = document.querySelectorAll(".bdots button");
  slideActual = (n + slides.length) % slides.length;

  slides.forEach((s, i) => s.classList.toggle("on", i === slideActual));
  puntos.forEach((p, i) => p.classList.toggle("on", i === slideActual));
}

function iniciarBanner() {
  clearInterval(temporizador);
  temporizador = setInterval(() => cambiarBanner(slideActual + 1), 4000);
}

$("banner").addEventListener("mouseenter", () => clearInterval(temporizador));
$("banner").addEventListener("mouseleave", () => {
  if (datos) iniciarBanner();
});

//GET - MOSTRAR NOVEDADES (WHAT'S NEW)
function mostrarNovedades() {
  listaNovedades.innerHTML = "";

  datos.news.forEach((n, k) => {
    const miniatura = n.imagen
      ? `<img class="th" src="${n.imagen}" alt="" />`
      : `<div class="th negro"></div>`;

    listaNovedades.innerHTML += `
      <div class="item" style="animation-delay:${k * 80}ms" onclick="verNovedad('${n.id}')">
        ${miniatura}
        <div>
          <strong>${n.title}</strong>
          ${n.text}
        </div>
      </div>
    `;
  });
}

//GET - MOSTRAR QUICK LINKS
function mostrarLinks() {
  datos.cols.forEach((c) => {
    const ul = $("links-" + c.key);
    ul.innerHTML = "";

    c.links.forEach((l) => {
      ul.innerHTML += `<li><a onclick="abrirLink('${l}')">${l}</a></li>`;
    });
  });
}

function abrirLink(texto) {
  const destino = datos.enlaces[texto];

  if (!destino) {
    abrirInfo(texto);
    return;
  }

  ir(destino[0]);
  if (destino[1]) verProducto(destino[1]);
}

function verNovedad(id) {
  const n = datos.news.find((x) => x.id === id);

  abrirModal(`
    <h2>${n.title}</h2>
    <p>${n.text}</p>
    <p><strong>$${n.price.toFixed(2)}</strong></p>
    <button onclick="agregarCarrito('${n.id}')">Añadir al carrito</button>
  `);
}

//GET - MOSTRAR FOOTER
function mostrarFooter() {
  $("fnav").innerHTML = "";

  datos.footer.forEach((f) => {
    $("fnav").innerHTML += `<a onclick="abrirInfo('${f}')">${f}</a>`;
  });

  $("legal").textContent = datos.legal;
}

//===================== PRODUCTS =====================
//GET - MOSTRAR PRODUCTOS (cuadricula, paginacion y barra lateral)
function mostrarProductos() {
  const p = datos.productos[pagina];
  $("grid-productos").innerHTML = "";

  p.items.forEach((i, n) => {
    $("grid-productos").innerHTML += `
      <img class="tile" style="animation-delay:${n * 40}ms" src="imagenes/${i.img}" alt="${i.nombre}" title="${i.nombre}" onclick="verProducto('${i.id}')" />
    `;
  });

  $("anuncio").src = "imagenes/" + p.anuncio;

  $("lista-popular").innerHTML = "";
  datos.popular.forEach((x) => {
    $("lista-popular").innerHTML += `<li onclick="verProducto('${x[1]}')">${x[0]}</li>`;
  });

  $("lista-justin").innerHTML = "";
  datos.justin.forEach((x) => {
    $("lista-justin").innerHTML += `<li onclick="verProducto('${x[1]}')">${x[0]}</li>`;
  });

  dibujarPager();
}

function dibujarPager() {
  const total = datos.productos.length;
  let html = "";

  if (pagina > 0) {
    html += `<img src="imagenes/btn-prev.png" alt="PREV" onclick="irPagina(${pagina - 1})" />`;
  }

  for (let i = 0; i < total; i++) {
    html += `<button class="num ${i === pagina ? "sel" : ""}" onclick="irPagina(${i})">${i + 1}</button>`;
  }

  if (pagina < total - 1) {
    html += `<img src="imagenes/btn-next.png" alt="NEXT" onclick="irPagina(${pagina + 1})" />`;
  }

  $("pager-arriba").innerHTML = html;
  $("pager-abajo").innerHTML = html;
}

function irPagina(n) {
  pagina = n;
  mostrarProductos();
  window.scrollTo(0, 0);
}

function verProducto(id) {
  let item = null;

  datos.productos.forEach((p, n) => {
    const encontrado = p.items.find((x) => x.id === id);
    if (encontrado && !item) {
      item = encontrado;
      if (pagina !== n) {
        pagina = n;
        mostrarProductos();
      }
    }
  });

  if (!item) return;

  abrirModal(`
    <h2>${item.nombre}</h2>
    <img class="pimg" src="imagenes/${item.img}" alt="${item.nombre}" />
    <p>Descubre los sets, juegos y videos de ${item.nombre}.</p>
    <button onclick="cerrarModal(); ir('shop')">Ver sets en la tienda</button>
  `);
}

//===================== PLAY =====================
//GET - MOSTRAR PLAY (Game Talk, Game Finder, Movies, Poll)
function mostrarPlay() {
  const p = datos.play;

  $("play-menu").innerHTML = "";
  datos.playmenu.forEach((m, i) => {
    $("play-menu").innerHTML += `<a class="${i === 0 ? "on" : ""}" onclick="irPlay(${i})">${m[0]}</a>`;
  });

  $("game-talk").innerHTML = "";
  p.talk.forEach((t) => {
    $("game-talk").innerHTML += `
      <div onclick="abrirInfo('${t[0]}')"><a>${t[0]}</a><small>${t[1]} ${t[2]}</small></div>
    `;
  });

  $("game-finder").innerHTML = "";
  p.juegos.forEach((cat) => {
    $("game-finder").innerHTML += `<div class="cat">${cat[0]}</div>`;
    cat[1].forEach((j) => {
      $("game-finder").innerHTML += `<div class="jg" onclick="verJuego('${j}')">${j}</div>`;
    });
  });

  $("peliculas").innerHTML = "";
  p.peliculas.forEach((m) => {
    $("peliculas").innerHTML += `
      <div class="mv" onclick="abrirInfo('${m[0]}')"><img src="imagenes/${m[1]}" alt="" /><span>${m[0]}</span></div>
    `;
  });

  $("encuesta").innerHTML = `<p>${p.encuesta.pregunta}</p>`;
  p.encuesta.opciones.forEach((o, i) => {
    $("encuesta").innerHTML += `<label><input type="radio" name="voto" value="${i}" /> ${o}</label>`;
  });
  $("encuesta").innerHTML += `<button onclick="votar()">Enviar</button>`;
}

//MENU DE PLAY (cada opcion lleva a su panel)
function irPlay(i) {
  const m = datos.playmenu[i];

  document.querySelectorAll("#play-menu a").forEach((a, n) => {
    a.classList.toggle("on", n === i);
  });
  document.querySelectorAll(".resaltado").forEach((x) => x.classList.remove("resaltado"));

  if (m[1] === "top") {
    window.scrollTo(0, 0);
  } else if (m[1] === "info") {
    abrirInfo(m[0]);
  } else {
    const panel = $(m[1]);
    panel.classList.add("resaltado");
    panel.scrollIntoView({ block: "center", behavior: "smooth" });
  }
}

function verJuego(nombre) {
  abrirModal(`<h2>${nombre}</h2><p>Juego de LEGO.com. En esta recreación no se puede jugar.</p>`);
}

//POST - VOTAR (encuesta mensual)
function votar() {
  const elegido = document.querySelector('input[name="voto"]:checked');

  if (!elegido) {
    abrirModal(`<h2>Encuesta mensual</h2><p>Elige una opción antes de enviar.</p>`);
    return;
  }

  const opcion = datos.play.encuesta.opciones[elegido.value];
  abrirModal(`<h2>¡Gracias por votar!</h2><p>Tu voto: ${opcion}</p>`);
}

//===================== SHOP =====================
//GET - MOSTRAR SHOP (features, productos destacados, pie)
function mostrarShop() {
  const s = datos.shop;

  $("shop-features").innerHTML = "";
  s.features.forEach((f) => {
    $("shop-features").innerHTML += `
      <div onclick="abrirInfo('${f[0]}')"><b>${f[0]}</b> ${f[1]}</div>
    `;
  });

  $("shop-productos").innerHTML = "";
  s.productos.forEach((p, k) => {
    $("shop-productos").innerHTML += `
      <div class="sp" style="animation-delay:${k * 90}ms">
        <img src="imagenes/${p.img}" alt="${p.nombre}" />
        <span class="badge ${p.badge === "NEW!" ? "" : "htf"}">${p.badge}</span>
        <h5>${p.nombre}</h5>
        <div class="pr">Precio : <b>${p.precio.toFixed(2).replace(".", ",")}</b> USD</div>
        <div class="disp">Disponible ahora</div>
        <div>Número de artículo: ${p.nro}</div>
        <div>Edades: ${p.edades}</div>
        <div>Piezas: ${p.piezas}</div>
        <button onclick="agregarCarrito('${p.id}')">Añadir al carrito</button>
      </div>
    `;
  });

  $("shop-pie").innerHTML = "";
  s.pie.forEach((col, n) => {
    let li = "";
    col.forEach((t, i) => {
      li += `<li class="${n === 0 && i === 0 ? "az" : ""}" onclick="abrirInfo('${t}')">${t}</li>`;
    });
    $("shop-pie").innerHTML += `<ul>${li}</ul>`;
  });

  $("shop-tel").textContent = s.telefono;
  $("shop-legal").textContent = s.legal;
}

//===================== CARRITO =====================
function buscarArticulo(id) {
  const p = datos.shop.productos.find((x) => x.id === id);
  if (p) return { nombre: p.nombre, precio: p.precio };

  const n = datos.news.find((x) => x.id === id);
  return { nombre: n.title, precio: n.price };
}

//POST - AGREGAR AL CARRITO
function agregarCarrito(id) {
  carrito.push(buscarArticulo(id));
  mostrarCarrito();
  abrirModal(`<h2>¡Añadido!</h2><p>${carrito[carrito.length - 1].nombre}</p><button onclick="verCarrito()">Ver carrito</button>`);
}

//GET - MOSTRAR CARRITO (contadores)
function mostrarCarrito() {
  $("cn").textContent = carrito.length;
  $("shop-n").textContent = carrito.length;

  if (carrito.length > 0) {
    const boton = $("cart");
    boton.classList.remove("bump");
    void boton.offsetWidth;
    boton.classList.add("bump");
  }
}

function verCarrito() {
  let filas = "";
  let total = 0;

  carrito.forEach((a, i) => {
    total += a.precio;
    filas += `
      <tr>
        <td>${a.nombre}</td>
        <td>$${a.precio.toFixed(2)}</td>
        <td><button onclick="eliminarDelCarrito(${i})">Eliminar</button></td>
      </tr>
    `;
  });

  if (carrito.length === 0) {
    abrirModal(`<h2>Tu carrito</h2><p>Aún no tienes productos. Añade sets desde la tienda.</p>`);
    return;
  }

  abrirModal(`
    <h2>Tu carrito</h2>
    <table>
      <thead><tr><th>producto</th><th>precio</th><th>acción</th></tr></thead>
      <tbody>${filas}</tbody>
    </table>
    <p><strong>Total: $${total.toFixed(2)}</strong></p>
    <button onclick="checkout()">Checkout</button>
  `);
}

//DELETE - ELIMINAR DEL CARRITO
function eliminarDelCarrito(i) {
  carrito.splice(i, 1);
  mostrarCarrito();
  verCarrito();
}

function checkout() {
  carrito = [];
  mostrarCarrito();
  abrirModal(`<h2>¡Gracias por tu compra!</h2><p>Esto es una recreación: no se realizó ningún cobro.</p>`);
}

//===================== MODAL =====================
function abrirModal(html) {
  caja.innerHTML = html + `<br><button onclick="cerrarModal()">Cerrar</button>`;
  modal.classList.add("on");
}

function cerrarModal() {
  modal.classList.remove("on");
}

modal.addEventListener("click", (e) => {
  if (e.target.id === "modal") cerrarModal();
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") cerrarModal();
});

function abrirInfo(titulo) {
  const vistaExtra = datos && datos.extras.enlaces[titulo];
  if (vistaExtra) {
    ir(vistaExtra);
    return;
  }

  abrirModal(`<h2>${titulo}</h2><p>Sección no disponible en la recreación.</p>`);
}

//BUSCAR
const formBuscar = $("form-buscar");
const busqueda = $("busqueda");

function buscar() {
  const texto = busqueda.value.trim().toLowerCase();

  if (texto === "" || datos === null) {
    resultados.style.display = "none";
    return;
  }

  const todos = [
    ...datos.productos.flatMap((p) => p.items.map((i) => ({ titulo: i.nombre, tipo: "producto", id: i.id }))),
    ...datos.shop.productos.map((p) => ({ titulo: p.nombre, tipo: "shop", id: p.id })),
    ...datos.news.map((n) => ({ titulo: n.title, tipo: "novedad", id: n.id })),
    ...datos.cols.flatMap((c) => c.links.map((l) => ({ titulo: l, tipo: "link" }))),
  ];

  encontrados = todos.filter((t) => t.titulo.toLowerCase().includes(texto)).slice(0, 12);
  resultados.innerHTML = "";

  if (encontrados.length === 0) {
    resultados.innerHTML = "<div>Sin resultados</div>";
  }

  encontrados.forEach((r, i) => {
    resultados.innerHTML += `<div onclick="elegirResultado(${i})">${r.titulo}</div>`;
  });

  resultados.style.display = "block";
}

function elegirResultado(i) {
  const r = encontrados[i];
  resultados.style.display = "none";

  if (r.tipo === "producto") {
    ir("products");
    verProducto(r.id);
  } else if (r.tipo === "shop") {
    ir("shop");
  } else if (r.tipo === "novedad") {
    ir("home");
    verNovedad(r.id);
  } else {
    abrirLink(r.titulo);
  }
}

formBuscar.addEventListener("submit", (e) => {
  e.preventDefault();
  buscar();
});

busqueda.addEventListener("input", buscar);

document.addEventListener("click", (e) => {
  if (!e.target.closest(".search")) resultados.style.display = "none";
});

//LEGO ID Y REGION
function abrirRegistro() {
  if (usuario) {
    abrirModal(`<h2>Ya tienes sesión</h2><p>Estás conectado como <strong>${usuario}</strong>.</p>`);
    return;
  }
  $("rg-error").textContent = "";
  ir("registro");
}

//GET - LISTAS DE FECHA Y MEDIDOR DE CONTRASEÑA (pagina Sign Up)
function prepararRegistro() {
  const meses = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

  let dias = `<option value="">-</option>`;
  for (let d = 1; d <= 31; d++) dias += `<option value="${d}">${d}</option>`;
  $("rg-dia").innerHTML = dias;

  let mes = `<option value="">-</option>`;
  meses.forEach((m, i) => (mes += `<option value="${i + 1}">${m}</option>`));
  $("rg-mes").innerHTML = mes;

  let anios = `<option value="">-</option>`;
  for (let a = 2009; a >= 1900; a--) anios += `<option value="${a}">${a}</option>`;
  $("rg-anio").innerHTML = anios;
}

function nivelPassword(clave) {
  let puntos = 0;
  if (clave.length >= 6) puntos++;
  if (clave.length >= 10) puntos++;
  if (/[a-z]/.test(clave) && /[A-Z]/.test(clave)) puntos++;
  if (/\d/.test(clave) && /[^A-Za-z0-9]/.test(clave)) puntos++;
  return clave === "" ? 0 : Math.max(1, puntos);
}

$("rg-pass").addEventListener("input", () => {
  const n = nivelPassword($("rg-pass").value);
  const barra = $("rg-nivel");
  barra.style.width = n * 25 + "%";
  barra.style.background = ["transparent", "#d6291f", "#f08a1c", "#b5d334", "#4aa31a"][n];
});

//POST - REGISTRARSE (pagina Sign Up)
$("form-registro").addEventListener("submit", (e) => {
  e.preventDefault();
  const nombre = $("rg-user").value.trim();
  const clave = $("rg-pass").value;
  const error = $("rg-error");
  let mensaje = "";

  if (nombre.length < 3) mensaje = "El nombre de usuario debe tener al menos 3 caracteres.";
  else if (clave.length < 6) mensaje = "La contraseña debe tener al menos 6 caracteres.";
  else if (clave !== $("rg-pass2").value) mensaje = "Las contraseñas no coinciden.";
  else if (!$("rg-dia").value || !$("rg-mes").value || !$("rg-anio").value) mensaje = "Selecciona tu fecha de nacimiento completa.";
  else if (!$("rg-acepto").checked) mensaje = "Debes aceptar los términos de servicio.";

  error.textContent = mensaje;
  if (mensaje) return;

  usuario = nombre;
  $("form-registro").reset();
  $("rg-nivel").style.width = "0";
  $("reg").textContent = "¡Hola, " + usuario + "!";
  $("login").textContent = "Cerrar sesión";
  ir("home");
  abrirModal(`<h2>¡Bienvenido, ${nombre}!</h2><p>Tu LEGO ID se creó correctamente (simulado).</p>`);
});

function abrirLogin() {
  if (usuario) {
    cerrarSesion();
    return;
  }
  $("lg-error").textContent = "";
  ir("login");
}

//POST - INICIAR SESION (pagina Sign In)
$("form-login").addEventListener("submit", (e) => {
  e.preventDefault();
  const nombre = $("lg-user").value.trim();
  const clave = $("lg-pass").value;

  if (nombre === "" || clave === "") {
    $("lg-error").textContent = "Escribe tu nombre de usuario y tu contraseña.";
    return;
  }

  usuario = nombre;
  $("form-login").reset();
  $("lg-error").textContent = "";
  $("reg").textContent = "¡Hola, " + usuario + "!";
  $("login").textContent = "Cerrar sesión";
  ir("home");
});

function cerrarSesion() {
  usuario = null;
  $("reg").textContent = "Regístrate";
  $("login").textContent = "Iniciar sesión";
  abrirModal(`<h2>Sesión cerrada</h2><p>Has cerrado sesión correctamente.</p>`);
}

function olvidoPass() {
  const nombre = $("lg-user").value.trim();
  if (nombre === "") {
    $("lg-error").textContent = "Escribe tu nombre de usuario arriba y vuelve a hacer clic.";
    return;
  }
  abrirModal(`<h2>Contraseña</h2><p>Enviamos las instrucciones para restablecer la contraseña de <strong>${nombre}</strong> (simulado).</p>`);
}

//GET - PIE DE LA PAGINA SIGN IN (5 columnas)
function mostrarPieLogin() {
  const cols = [
    ["Customer Service", ["Partes faltantes", "Instrucciones de construcción", "Contáctanos", "Retirada de productos"]],
    ["About Us", ["Información de la empresa", "Empleos", "Información legal", "Presionar"]],
    ["Parents", ["Buscador de regalos", "Seguridad en línea", "Desarrollo infantil", "Premios"]],
    ["Educators", ["Sitio web de LEGO Education", "Productos LEGO Education"]],
    ["LEGOLAND", ["DE", "DK", "EE. UU", "Reino Unido"]],
  ];
  const destinos = { "Customer Service": "servicio", "About Us": "nosotros", Parents: "padres", LEGOLAND: "legoland" };

  let html = "";
  cols.forEach((c) => {
    let li = "";
    c[1].forEach((t) => {
      li += `<li><a onclick="abrirInfo('${t}')">${t}</a></li>`;
    });
    const destino = destinos[c[0]];
    const titulo = destino ? `<a onclick="ir('${destino}')">${c[0]}</a>` : c[0];
    html += `<div><h4>${titulo}</h4><ul>${li}</ul></div>`;
  });

  html += `<p class="lg-legal"><a class="rojo" onclick="abrirInfo('Privacy')">Política de privacidad</a><span>Cookies</span><span>Condiciones de uso</span><span>Localizador de tiendas</span></p>`;
  $("lg-pie").innerHTML = html;
  $("rg-pie").innerHTML = html;
}

function abrirRegion() {
  abrirModal(`
    <h2>Cambiar región</h2>
    <div class="row"><span>🇺🇸 Estados Unidos</span></div>
    <div class="row"><span>🇬🇧 Reino Unido</span></div>
    <div class="row"><span>🇩🇪 Alemania</span></div>
    <div class="row"><span>🇪🇸 España</span></div>
  `);
}

//===================== VISTAS EXTRA =====================
//(Atención al cliente, Sobre nosotros, LEGOLAND, Índice del sitio, Padres)
function mostrarExtras() {
  const e = datos.extras;
  mostrarServicio(e.servicio);
  mostrarNosotros(e.nosotros);
  mostrarLegoland(e.legoland);
  mostrarIndice(e.indice);
  mostrarPadres(e.padres);
  mostrarAviso(e.aviso);
}

//Un destino puede ser una vista ("v:padres"), un producto ("p:bionicle") o vacío (aviso)
function abrirDestino(destino, texto) {
  if (destino.startsWith("v:")) {
    ir(destino.slice(2));
  } else if (destino.startsWith("p:")) {
    ir("products");
    verProducto(destino.slice(2));
  } else {
    abrirInfo(texto);
  }
}

function enlace(texto, destino) {
  return `<a onclick="abrirDestino('${destino}', '${texto}')">${texto}</a>`;
}

//GET - ATENCION AL CLIENTE
function mostrarServicio(s) {
  let menu = "";
  s.menu.forEach((m, i) => {
    menu += `<li class="${i === 0 ? "on" : ""}">${enlace(m[0], m[1])}</li>`;
  });
  $("cs-menu").innerHTML = menu;

  let tarjetas = `<div class="cs-th">`;
  s.tarjetas.forEach((t) => {
    tarjetas += `<a onclick="abrirInfo('${t[0]}')">${t[0]}</a>`;
  });
  tarjetas += `</div><div class="cs-tb">`;
  s.tarjetas.forEach((t) => {
    tarjetas += `
      <div class="cs-t" onclick="abrirInfo('${t[0]}')">
        <img src="imagenes/${t[2]}" alt="${t[0]}" />
        <p>${t[1]}</p>
      </div>
    `;
  });
  $("cs-tarjetas").innerHTML = tarjetas + "</div>";

  let contacto = "";
  s.contacto.forEach((c) => {
    contacto += `<li onclick="abrirInfo('${c[1]}')"><span>${c[0]}</span>${c[1]}</li>`;
  });
  $("cs-contacto-lista").innerHTML = contacto;
}

//GET - SOBRE NOSOTROS
function mostrarNosotros(n) {
  let menu = "";
  n.menu.forEach((m, i) => {
    menu += `<li class="${i === 0 ? "on" : ""}"><a onclick="abrirDestino('${m[1]}', '${m[0]}')">${m[0]}</a></li>`;
  });
  $("ab-menu").innerHTML = menu;
}

//GET - LEGOLAND (parques)
function mostrarLegoland(l) {
  let html = "";
  l.parques.forEach((p) => {
    html += `
      <div class="park ${p[3]}" onclick="verJuego('${p[1]}')">
        <div class="pk-pais">${p[0]}<span>›</span></div>
        <b>${p[1]}</b>
        <img src="imagenes/${p[2]}" alt="${p[1]}" />
      </div>
    `;
  });
  $("ll-lista").innerHTML = html;
}

//GET - INDICE DEL SITIO
function mostrarIndice(ind) {
  let html = "";
  ind.columnas.forEach((col) => {
    html += `<div class="si-col">`;
    col.forEach((g) => {
      let items = "";
      g.items.forEach((x) => {
        items += `<li>${enlace(x[0], x[1])}</li>`;
      });
      html += `<h3>${g.titulo}</h3><ul class="${g.dos ? "dos" : ""}">${items}</ul>`;
    });
    html += `</div>`;
  });
  $("si-columnas").innerHTML = html;
}

//GET - PADRES
function mostrarPadres(p) {
  let menu = "";
  p.menu.forEach((m, i) => {
    menu += `<a class="${i === 0 ? "on" : ""}" onclick="abrirDestino('${m[1]}', '${m[0]}')">${m[0]}</a>`;
  });
  $("pa-menu").innerHTML = menu;

  let edades = "";
  p.edades.forEach((e, i) => {
    edades += `<button class="${i === 0 ? "on" : ""}" onclick="verEdad(${i})">${e}</button>`;
  });
  $("pa-edades").innerHTML = edades;
  verEdad(0);

  let compras = "";
  p.compras.forEach((c) => {
    compras += `
      <div class="pc-it">
        <img src="imagenes/${c[2]}" alt="${c[0]}" />
        <b>${c[0]}</b>
        <span>#Elemento: ${c[1]}</span>
        <a onclick="ir('shop')">Comprar producto ››</a>
      </div>
    `;
  });
  $("pa-compras").innerHTML = compras;

  let noticias = "";
  p.noticias.forEach((n) => {
    noticias += `<div onclick="abrirInfo('Noticias')">${n[0]} ${n[1]} <b>››</b></div>`;
  });
  $("pa-noticias").innerHTML = noticias;

  let foros = "";
  p.foros.forEach((f) => {
    foros += `<li onclick="abrirInfo('Message Boards')">${f}</li>`;
  });
  $("pa-foros").innerHTML = foros;

  let pie = "";
  p.pie.forEach((col) => {
    let links = "";
    col[1].forEach((l) => {
      links += `<a onclick="abrirInfo('${l}')">${l} ››</a>`;
    });
    pie += `<div><h5>${col[0]}</h5>${links}</div>`;
  });
  $("pa-pie").innerHTML = pie;
}

//PESTAÑAS POR EDAD (solo 0-2 tiene contenido en la recreación)
function verEdad(i) {
  const p = datos.extras.padres;

  document.querySelectorAll("#pa-edades button").forEach((b, n) => {
    b.classList.toggle("on", n === i);
  });

  if (i !== 0) {
    $("pa-edad").innerHTML = `<p class="vacio">Contenido no disponible en la recreación.</p>`;
    return;
  }

  let logros = "";
  p.logros.forEach((l) => {
    logros += `<li>${l}</li>`;
  });

  $("pa-edad").innerHTML = `
    <div class="pa-logros">
      <h5>LOGROS CLAVE</h5>
      <ul>${logros}</ul>
      <a class="mas" onclick="abrirInfo('Leer más')">Leer más ››</a>
    </div>
    <img src="imagenes/pa-bebe.png" alt="" />
  `;
}

//GET - AVISO LEGAL (menu de Sobre nosotros con submenu abierto + terminos)
function mostrarAviso(a) {
  let menu = "";
  datos.extras.nosotros.menu.forEach((m, i) => {
    if (m[0] === "Responsabilidad Corporativa") {
      let sub = "";
      a.submenu.forEach((x) => {
        const activo = x[1] === "v:aviso" ? "on" : "";
        const flecha = x[2] ? "flecha" : "";
        sub += `<li class="${activo} ${flecha}"><a onclick="abrirDestino('${x[1]}', '${x[0]}')">${x[0]}</a></li>`;
      });
      menu += `<li class="abierto"><a onclick="abrirDestino('${m[1]}', '${m[0]}')">${m[0]}</a><ul class="ab-sub">${sub}</ul></li>`;
    } else {
      menu += `<li class="${i === 0 ? "on" : ""}"><a onclick="abrirDestino('${m[1]}', '${m[0]}')">${m[0]}</a></li>`;
    }
  });
  $("av-menu").innerHTML = menu;
  $("av-titulo").textContent = a.titulo;

  let html = `<p class="av-links"><a onclick="abrirInfo('Privacy')">${a.enlaces[0]}</a><br /><a onclick="abrirInfo('Fairplay')">${a.enlaces[1]}</a></p>`;
  a.intro.forEach((p) => (html += `<p>${p}</p>`));
  html += `<h3>${a.subtitulo}</h3>`;
  a.terminos.forEach((p) => (html += `<p>${p}</p>`));
  html += `<h3>${a.cierre}</h3><p>${a.copyright[0]}<br />${a.copyright[1]}</p>`;
  $("av-texto").innerHTML = html;
}
