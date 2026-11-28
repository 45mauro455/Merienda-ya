/**
 * MERIENDA YA — Formosa Capital (-26.1849, -58.1731)
 * 1) Apartado 1: Carrusel Publicitario + Galería de Imágenes del Local + Galería de Comidas Estrella Reales
 * 2) Mapa centrado en Formosa Capital + Geolocalización del dispositivo con recomendación del local más cercano
 * 3) Carta Virtual Interactiva Completa (Servicio Digital Merienda Ya para locales)
 * 4) Selector interactivo de Latitud/Longitud en el mapa y pegado rápido desde Google Maps
 */

const FORMOSA_CENTER = { lat: -26.1849, lng: -58.1731 };

const app = {
    map: null,
    markersLayer: null,
    markerMap: {},
    userMarker: null,
    userCoords: null,
    pickingCoordsOnMap: false,
    todosLosNegocios: [],
    negocios: [],
    favoritosIds: new Set(),
    compararIds: new Set(),
    panelSubTabActiva: 'locales',
    localPropietarioActivoId: 1,

    // Carrusel Publicitario (Apartado 1)
    carruselNegocios: [],
    slideActual: 0,

    // Carta Virtual Activa
    negocioCartaActiva: null,
    categoriaCartaActiva: 'Todos',

    // Reseña nueva
    selectedStars: 5,

    usuarioActual: {
        idUsuario: 1,
        nombre: 'Sofía Rodríguez',
        email: 'usuario@meriendaya.com',
        tipoUsuario: 'usuario'
    },

    filtros: {
        q: '',
        presupuestoActivo: false,
        presupuestoMin: 0,
        presupuestoMax: 15000,
        comidasActivo: false,
        sabor: 'todos',
        temperatura: 'todas',
        preferencia: 'todas',
        wifiActivo: false,
        tieneWifi: false,
        enchufesMesa: false,
        ambienteSilencioso: false,
        ninosActivo: false,
        zonaNinos: false,
        menuInfantil: false,
        vistasActivo: false,
        vista: 'Todas',
        aireLibre: false,
        petFriendly: false,
        ordenarPor: 'calificacion'
    },

    async init() {
        const savedUser = localStorage.getItem('meriendaya_user');
        if (savedUser) {
            try {
                this.usuarioActual = JSON.parse(savedUser);
            } catch (e) {}
        }
        this.actualizarUIUsuario();
        this.initMap();
        await this.cargarFavoritos();
        await this.cargarTodo();
    },

    // ========================================================================
    // 1. MAPA EN FORMOSA CAPITAL + SELECTOR DE COORDENADAS AL TOCAR EL MAPA
    // ========================================================================
    initMap() {
        this.map = L.map('map', {
            zoomControl: false
        }).setView([FORMOSA_CENTER.lat, FORMOSA_CENTER.lng], 14);

        L.control.zoom({ position: 'bottomleft' }).addTo(this.map);

        const osmLayer = L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
            attribution: '&copy; OpenStreetMap contributors | Merienda Ya Formosa',
            maxZoom: 19
        });

        const esriLayer = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
            attribution: '&copy; Esri &amp; OpenStreetMap | Merienda Ya Formosa',
            maxZoom: 19
        });

        let switchedToFallback = false;
        osmLayer.on('tileerror', () => {
            if (!switchedToFallback && this.map) {
                switchedToFallback = true;
                this.map.removeLayer(osmLayer);
                esriLayer.addTo(this.map);
            }
        });

        osmLayer.addTo(this.map);
        this.markersLayer = L.layerGroup().addTo(this.map);

        // Permitir elegir coordenadas reales tocando directamente el mapa de Formosa
        this.map.on('click', (e) => {
            if (this.pickingCoordsOnMap) {
                this.pickingCoordsOnMap = false;
                const lat = Number(e.latlng.lat.toFixed(6));
                const lng = Number(e.latlng.lng.toFixed(6));
                document.getElementById('negLatitud').value = lat;
                document.getElementById('negLongitud').value = lng;
                document.getElementById('negCoordsPaste').value = `${lat}, ${lng}`;
                document.getElementById('modalFormNegocio').style.display = 'flex';
                this.toast(`Ubicación seleccionada en Formosa: ${lat}, ${lng}`);
            }
        });
    },

    centrarMapa() {
        if (!this.map) return;
        const markers = Object.values(this.markerMap);
        if (markers.length > 0) {
            const group = new L.featureGroup(markers);
            this.map.fitBounds(group.getBounds().pad(0.22));
        } else {
            this.map.setView([FORMOSA_CENTER.lat, FORMOSA_CENTER.lng], 14);
        }
    },

    // ========================================================================
    // 2. GEOLOCALIZACIÓN DEL DISPOSITIVO Y RECOMENDACIÓN DE LA MÁS CERCANA
    // ========================================================================
    detectarUbicacionYRecomendar() {
        this.cambiarApartado('mapa');
        this.toast('Consultando ubicación de tu dispositivo...');

        if (!navigator.geolocation) {
            this.aplicarUbicacionDetectada(FORMOSA_CENTER.lat, FORMOSA_CENTER.lng, false);
            return;
        }

        navigator.geolocation.getCurrentPosition(
            (pos) => {
                let lat = pos.coords.latitude;
                let lng = pos.coords.longitude;

                // Si el usuario está probando desde otra provincia/ciudad lejos de Formosa (>50 km),
                // usamos su ubicación si está en Formosa o simulamos Plaza San Martín Formosa para que vea la recomendación local
                const distAFormosa = this.calcularDistanciaKm(lat, lng, FORMOSA_CENTER.lat, FORMOSA_CENTER.lng);
                const esRealEnFormosa = distAFormosa <= 40;
                if (!esRealEnFormosa) {
                    lat = -26.1828;
                    lng = -58.1720;
                }
                this.aplicarUbicacionDetectada(lat, lng, esRealEnFormosa);
            },
            () => {
                // Si el navegador bloquea o el usuario cancela el permiso, ubicamos en el centro de Formosa Capital
                this.aplicarUbicacionDetectada(-26.1828, -58.1720, false);
            },
            { enableHighAccuracy: true, timeout: 6000 }
        );
    },

    async aplicarUbicacionDetectada(lat, lng, gpsReal) {
        this.userCoords = { lat, lng };
        this.filtros.ordenarPor = 'distancia';
        const sortEl = document.getElementById('sortSelect');
        if (sortEl) sortEl.value = 'distancia';

        await this.cargarNegociosFiltrados();

        if (this.map) {
            if (this.userMarker) {
                this.map.removeLayer(this.userMarker);
            }
            const userIcon = L.divIcon({
                className: 'user-pin-wrapper',
                html: `<div class="user-gps-pin">Tu ubicación</div>`,
                iconSize: [110, 28],
                iconAnchor: [55, 14]
            });
            this.userMarker = L.marker([lat, lng], { icon: userIcon }).addTo(this.map);
        }

        if (this.negocios.length > 0) {
            const masCercano = this.negocios[0];
            const distTexto = masCercano.distanciaKm < 1
                ? `${Math.round(masCercano.distanciaKm * 1000)} metros`
                : `${masCercano.distanciaKm} km`;

            const banner = document.getElementById('nearestRecommendationBanner');
            if (banner) {
                const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&origin=${lat},${lng}&destination=${masCercano.latitud},${masCercano.longitud}`;
                banner.style.display = 'flex';
                banner.innerHTML = `
                    <div class="nearest-banner-info">
                        <strong>Recomendación más cercana a vos: ${masCercano.nombre} (a ${distTexto})</strong>
                        <p>${masCercano.direccion} • Calificación ${masCercano.calificacion} ★ • Presupuesto ~$${Number(masCercano.precioPromedio).toLocaleString('es-AR')}</p>
                    </div>
                    <div class="nearest-banner-actions">
                        <button class="btn-solid-terracotta" style="padding:9px 16px;" onclick="app.abrirVentanaLugar(${masCercano.idNegocio})">
                            Ver local y carta
                        </button>
                        <a href="${googleMapsUrl}" target="_blank" rel="noopener noreferrer" class="btn-outline-minimal" style="text-decoration:none; padding:9px 14px;">
                            Ir con Google Maps
                        </a>
                    </div>
                `;
            }

            if (this.map) {
                this.map.flyTo([masCercano.latitud, masCercano.longitud], 15, { duration: 0.7 });
            }
            this.toast(gpsReal
                ? `Ubicación GPS detectada. La más cercana es ${masCercano.nombre} (${distTexto})`
                : `Ubicación en Formosa Capital activa. La más cercana es ${masCercano.nombre} (${distTexto})`
            );
        }
    },

    calcularDistanciaKm(lat1, lon1, lat2, lon2) {
        const R = 6371;
        const dLat = ((lat2 - lat1) * Math.PI) / 180;
        const dLon = ((lon2 - lon1) * Math.PI) / 180;
        const a =
            Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos((lat1 * Math.PI) / 180) *
                Math.cos((lat2 * Math.PI) / 180) *
                Math.sin(dLon / 2) *
                Math.sin(dLon / 2);
        return Number((R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(2));
    },

    // ========================================================================
    // NAVEGACIÓN ENTRE APARTADOS (SINCRONIZA BARRA SUPERIOR Y BARRA MÓVIL)
    // ========================================================================
    cambiarApartado(tabName) {
        document.querySelectorAll('.stage-view').forEach(el => el.classList.remove('active'));
        document.querySelectorAll('.nav-link, .mob-nav-btn').forEach(el => el.classList.remove('active'));

        const targetView = document.getElementById(`tab-${tabName}`);
        if (targetView) targetView.classList.add('active');

        document.querySelectorAll(`[data-tab="${tabName}"]`).forEach(btn => btn.classList.add('active'));

        if (tabName === 'mapa' && this.map) {
            setTimeout(() => {
                this.map.invalidateSize();
                this.centrarMapa();
            }, 150);
        } else if (tabName === 'favoritos') {
            this.renderFavoritos();
        } else if (tabName === 'panel') {
            this.renderPanelControl();
        }
    },

    irAFiltroDirecto(categoria) {
        this.cambiarApartado('mapa');
        setTimeout(() => {
            this.abrirConfigCategoria(categoria);
        }, 180);
    },

    // ========================================================================
    // APARTADO 1: CARRUSEL PUBLICITARIO + GALERÍA DEL LOCAL + COMIDAS ESTRELLA
    // ========================================================================
    async cargarTodo() {
        try {
            const res = await fetch('/api/negocios?incluirNoAprobados=true');
            this.todosLosNegocios = await res.json();

            const destacados = this.todosLosNegocios
                .filter(n => n.destacadoPublicidad)
                .sort((a, b) => (a.ordenPublicidad || 99) - (b.ordenPublicidad || 99));

            this.carruselNegocios = destacados.length >= 3
                ? destacados.slice(0, 3)
                : this.todosLosNegocios.slice(0, 3);

            this.renderCarruselPublicitario();
            await this.cargarNegociosFiltrados();
        } catch (e) {
            console.error('Error cargando datos:', e);
        }
    },

    renderCarruselPublicitario() {
        if (!this.carruselNegocios || this.carruselNegocios.length === 0) return;
        const cafe = this.carruselNegocios[this.slideActual] || this.carruselNegocios[0];

        const slideEl = document.getElementById('heroCarouselSlide');
        const dotsEl = document.getElementById('heroCarouselDots');
        const editorialEl = document.getElementById('editorialCurrentCafe');

        if (slideEl) {
            slideEl.innerHTML = `
                <img class="hero-slide-bg" src="${cafe.imagenPrincipal}" alt="${cafe.nombre}" />
                <div class="hero-overlay-content">
                    <span class="sponsored-pill">Espacio Publicitario • Formosa Capital • 0${this.slideActual + 1} / 0${this.carruselNegocios.length}</span>
                    <div class="hero-ornament">
                        <svg width="76" height="32" viewBox="0 0 76 32" fill="none" stroke="currentColor" stroke-width="1.3">
                            <path d="M4 22c10 0 14-8 22-8M72 22c-10 0-14-8-22-8" stroke-linecap="round"/>
                            <path d="M30 14h14v5a7 7 0 0 1-14 0v-5Z"/>
                            <path d="M44 15h2a2.5 2.5 0 0 1 0 5h-2"/>
                            <path d="M27 24h20" stroke-linecap="round"/>
                        </svg>
                    </div>
                    <h1 class="hero-title">${cafe.nombre}</h1>
                    <span class="hero-subtitle">${cafe.subtituloPublicidad || cafe.tipoComida}</span>
                    <p class="hero-desc">${cafe.extractoPublicidad || cafe.descripcion}</p>
                    <div style="display:flex; flex-wrap:wrap; justify-content:center; gap:12px;">
                        <button class="btn-solid-terracotta" onclick="app.abrirVentanaLugar(${cafe.idNegocio})">
                            Conocer Cafetería
                        </button>
                        ${cafe.tieneCartaVirtual ? `
                            <button class="btn-outline-minimal" style="background:rgba(255,255,255,0.14); color:#fff; border-color:rgba(255,255,255,0.4);" onclick="app.abrirCartaVirtual(${cafe.idNegocio})">
                                Ver Carta Virtual
                            </button>
                        ` : ''}
                    </div>
                </div>
            `;
        }

        if (dotsEl) {
            dotsEl.innerHTML = this.carruselNegocios.map((_, idx) => `
                <button class="carousel-dot ${idx === this.slideActual ? 'active' : ''}" onclick="app.irASlide(${idx})" aria-label="Slide ${idx + 1}"></button>
            `).join('');
        }

        if (editorialEl) {
            const imgsLocal = (cafe.imagenes && cafe.imagenes.length > 0)
                ? cafe.imagenes
                : [{ nombre: cafe.imagenPrincipal }];
            const comidasEstrella = (cafe.productos && cafe.productos.length > 0)
                ? cafe.productos.slice(0, 3)
                : [];
            const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${cafe.latitud},${cafe.longitud}`;

            editorialEl.innerHTML = `
                <div class="editorial-left">
                    <span class="eyebrow-label">DESTACADO EN FORMOSA CAPITAL</span>
                    <h2>${cafe.nombre} — ${cafe.vista}</h2>
                    <div class="editorial-seal-row">
                        <div class="terracotta-circle-seal">
                            <svg width="40" height="40" viewBox="0 0 36 36" fill="none" stroke="currentColor" stroke-width="1.5">
                                <path d="M7 14h16v7a8 8 0 0 1-16 0v-7Z" />
                                <path d="M23 16h2.5a3.5 3.5 0 0 1 0 7H23" />
                                <path d="M5 27h20" stroke-linecap="round" />
                            </svg>
                        </div>
                        <div class="seal-meta">
                            <strong>${cafe.direccion}</strong>
                            <p>Horario: ${cafe.horario}</p>
                            <p>Presupuesto promedio: $${Number(cafe.precioPromedio).toLocaleString('es-AR')} por persona (${cafe.rangoPrecio})</p>
                            <p>Calificación de la comunidad: ${cafe.calificacion} / 5.0 (${cafe.totalResenas} reseñas)</p>
                        </div>
                    </div>

                    <!-- 1. GALERÍA DE IMÁGENES DEL LOCAL (ESPACIO FÍSICO) -->
                    <span class="config-group-label">Galería de imágenes del local</span>
                    <div class="mini-gallery-strip">
                        ${imgsLocal.slice(0, 3).map(img => `
                            <div class="mini-gallery-thumb" onclick="app.cambiarImagenHero('${img.nombre}')" title="Ver foto en portada">
                                <img src="${img.nombre}" alt="Espacio de ${cafe.nombre}" />
                            </div>
                        `).join('')}
                    </div>

                    <!-- 2. ABAJO: GALERÍA BREVE DE COMIDAS REALES ESTRELLA DEL LOCAL -->
                    ${comidasEstrella.length > 0 ? `
                        <span class="config-group-label">Comidas y especialidades estrella del local</span>
                        <div class="star-dishes-strip">
                            ${comidasEstrella.map(plato => `
                                <div class="star-dish-card" onclick="app.abrirVentanaLugar(${cafe.idNegocio})" title="${plato.nombre} - ${plato.descripcion}">
                                    <div class="star-dish-img-wrap">
                                        <img src="${plato.imagen}" alt="${plato.nombre}" />
                                        <span class="star-dish-price-badge">$${Number(plato.precio).toLocaleString('es-AR')}</span>
                                    </div>
                                    <div class="star-dish-info">
                                        <strong>${plato.nombre}</strong>
                                        <span>${plato.categoria || 'Especialidad'}</span>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                    ` : ''}
                </div>

                <div class="editorial-right">
                    <span class="sub-note">PROPUESTA GASTRONÓMICA &amp; ESPACIO</span>
                    <h3>Experiencia seleccionada para la comunidad</h3>

                    <div class="bean-timeline">
                        <div class="bean-node"><span class="bean-node-dot"></span> ${cafe.tipoComida}</div>
                        <div class="bean-node"><span class="bean-node-dot"></span> ${cafe.vista}</div>
                        <div class="bean-node"><span class="bean-node-dot"></span> ${cafe.tieneWifi ? 'WiFi Alta Velocidad' : 'Espacio Social'}</div>
                        <div class="bean-node"><span class="bean-node-dot"></span> ${cafe.zonaNinos ? 'Zona de Niños' : cafe.espacio}</div>
                    </div>

                    <p class="editorial-paragraph">
                        ${cafe.descripcion} ${cafe.mensajeLocal ? cafe.mensajeLocal : ''}
                    </p>

                    ${cafe.promocion ? `
                        <div class="promo-callout" style="margin-bottom:22px;">
                            <strong>Beneficio activo:</strong> ${cafe.promocion}
                        </div>
                    ` : ''}

                    <div class="editorial-cta-row">
                        <button class="btn-solid-dark" onclick="app.abrirVentanaLugar(${cafe.idNegocio})">
                            Ver Local y Reseñas
                        </button>
                        ${cafe.tieneCartaVirtual ? `
                            <button class="btn-solid-terracotta" onclick="app.abrirCartaVirtual(${cafe.idNegocio})">
                                Abrir Carta Virtual
                            </button>
                        ` : ''}
                        <a href="${googleMapsUrl}" target="_blank" rel="noopener noreferrer" class="btn-outline-minimal" style="text-decoration:none;">
                            Ubicación en Google Maps
                        </a>
                    </div>
                </div>
            `;
        }
    },

    cambiarImagenHero(url) {
        const bg = document.querySelector('.hero-slide-bg');
        if (bg) bg.src = url;
    },

    nextSlide() {
        if (this.carruselNegocios.length === 0) return;
        this.slideActual = (this.slideActual + 1) % this.carruselNegocios.length;
        this.renderCarruselPublicitario();
    },

    prevSlide() {
        if (this.carruselNegocios.length === 0) return;
        this.slideActual = (this.slideActual - 1 + this.carruselNegocios.length) % this.carruselNegocios.length;
        this.renderCarruselPublicitario();
    },

    irASlide(idx) {
        this.slideActual = idx;
        this.renderCarruselPublicitario();
    },

    // ========================================================================
    // APARTADO 2: SISTEMA DINÁMICO DE RECTÁNGULOS DE FILTROS
    // ========================================================================
    abrirConfigCategoria(categoria) {
        const eyebrow = document.getElementById('configModalEyebrow');
        const title = document.getElementById('configModalTitle');
        const body = document.getElementById('configModalBody');
        const f = this.filtros;

        if (categoria === 'presupuesto') {
            eyebrow.textContent = 'CATEGORÍA 01 • PRESUPUESTO';
            title.textContent = 'Definí tu rango de presupuesto';
            body.innerHTML = `
                <p class="auth-helper-text">
                    Ingresá el rango de plata por persona que tenés pensado gastar o elegí uno de los rangos sugeridos.
                </p>

                <div>
                    <span class="config-group-label">Rango personalizado en pesos ($)</span>
                    <div class="money-range-inputs">
                        <div class="money-field-box">
                            <small>Monto mínimo ($)</small>
                            <input type="number" id="inputPresupuestoMin" value="${f.presupuestoMin}" min="0" step="500" />
                        </div>
                        <div class="money-field-box">
                            <small>Monto máximo ($)</small>
                            <input type="number" id="inputPresupuestoMax" value="${f.presupuestoMax}" min="1000" step="500" />
                        </div>
                    </div>
                </div>

                <div>
                    <span class="config-group-label">Selección rápida</span>
                    <div class="choice-cards-row">
                        <button type="button" class="choice-option-btn" onclick="app.setRangoRapido(0, 4200)">
                            Económico<br/><small>Hasta $4.200</small>
                        </button>
                        <button type="button" class="choice-option-btn" onclick="app.setRangoRapido(4000, 7500)">
                            Moderado<br/><small>$4.000 a $7.500</small>
                        </button>
                        <button type="button" class="choice-option-btn" onclick="app.setRangoRapido(7000, 15000)">
                            Especial<br/><small>Más de $7.000</small>
                        </button>
                    </div>
                </div>

                <div class="modal-actions-row">
                    <button type="button" class="btn-outline-minimal" onclick="app.limpiarCategoria('presupuesto')">Quitar filtro</button>
                    <button type="button" class="btn-solid-terracotta" onclick="app.guardarConfigPresupuesto()">Guardar presupuesto</button>
                </div>
            `;
        } else if (categoria === 'comidas' || categoria === 'temperatura') {
            eyebrow.textContent = 'CATEGORÍA 02 • GASTRONOMÍA';
            title.textContent = 'Comidas, sabores y temperatura';
            body.innerHTML = `
                <p class="auth-helper-text">
                    Elegí si hoy preferís algo dulce o salado, una preparación fría o caliente y tus preferencias alimentarias.
                </p>

                <div>
                    <span class="config-group-label">1. ¿Dulce o Salado?</span>
                    <div class="choice-cards-row" id="groupSabor">
                        <button type="button" class="choice-option-btn ${f.sabor === 'todos' ? 'selected' : ''}" data-val="todos" onclick="app.selectOptionInModal('groupSabor', 'todos')">Ambos</button>
                        <button type="button" class="choice-option-btn ${f.sabor === 'dulce' ? 'selected' : ''}" data-val="dulce" onclick="app.selectOptionInModal('groupSabor', 'dulce')">Dulce (Tortas y facturas)</button>
                        <button type="button" class="choice-option-btn ${f.sabor === 'salado' ? 'selected' : ''}" data-val="salado" onclick="app.selectOptionInModal('groupSabor', 'salado')">Salado (Chipá, tostados y brunch)</button>
                    </div>
                </div>

                <div>
                    <span class="config-group-label">2. ¿Frío o Caliente?</span>
                    <div class="choice-cards-row" id="groupTemperatura">
                        <button type="button" class="choice-option-btn ${f.temperatura === 'todas' ? 'selected' : ''}" data-val="todas" onclick="app.selectOptionInModal('groupTemperatura', 'todas')">Indistinto</button>
                        <button type="button" class="choice-option-btn ${f.temperatura === 'caliente' ? 'selected' : ''}" data-val="caliente" onclick="app.selectOptionInModal('groupTemperatura', 'caliente')">Caliente (Infusiones y horneados)</button>
                        <button type="button" class="choice-option-btn ${f.temperatura === 'frio' ? 'selected' : ''}" data-val="frio" onclick="app.selectOptionInModal('groupTemperatura', 'frio')">Frío (Iced coffee, frappés y jugos)</button>
                    </div>
                </div>

                <div>
                    <span class="config-group-label">3. Alimentación especial</span>
                    <div class="choice-cards-row" id="groupPreferencia">
                        <button type="button" class="choice-option-btn ${f.preferencia === 'todas' ? 'selected' : ''}" data-val="todas" onclick="app.selectOptionInModal('groupPreferencia', 'todas')">Todas las cartas</button>
                        <button type="button" class="choice-option-btn ${f.preferencia === 'sintacc' ? 'selected' : ''}" data-val="sintacc" onclick="app.selectOptionInModal('groupPreferencia', 'sintacc')">Apto Sin TACC / Celíacos</button>
                    </div>
                </div>

                <div class="modal-actions-row">
                    <button type="button" class="btn-outline-minimal" onclick="app.limpiarCategoria('comidas')">Quitar filtro</button>
                    <button type="button" class="btn-solid-terracotta" onclick="app.guardarConfigComidas()">Guardar preferencias</button>
                </div>
            `;
        } else if (categoria === 'wifi') {
            eyebrow.textContent = 'CATEGORÍA 03 • CONECTIVIDAD Y ESTUDIO';
            title.textContent = 'WiFi y comodidad para trabajar';
            body.innerHTML = `
                <p class="auth-helper-text">
                    Seleccioná qué condiciones necesita tu mesa si vas a trabajar con notebook, estudiar o leer.
                </p>

                <div style="display:flex; flex-direction:column; gap:10px;">
                    <label class="clean-check" style="padding:14px;">
                        <input type="checkbox" id="chkModalWifi" ${f.tieneWifi ? 'checked' : ''} />
                        <span><strong>Conexión WiFi estable</strong> — Red abierta para clientes</span>
                    </label>
                    <label class="clean-check" style="padding:14px;">
                        <input type="checkbox" id="chkModalEnchufes" ${f.enchufesMesa ? 'checked' : ''} />
                        <span><strong>Enchufes accesibles en mesa</strong> — Ideal para notebooks</span>
                    </label>
                    <label class="clean-check" style="padding:14px;">
                        <input type="checkbox" id="chkModalSilencio" ${f.ambienteSilencioso ? 'checked' : ''} />
                        <span><strong>Ambiente silencioso</strong> — Música suave o sala de estudio</span>
                    </label>
                </div>

                <div class="modal-actions-row">
                    <button type="button" class="btn-outline-minimal" onclick="app.limpiarCategoria('wifi')">Quitar filtro</button>
                    <button type="button" class="btn-solid-terracotta" onclick="app.guardarConfigWifi()">Guardar configuración</button>
                </div>
            `;
        } else if (categoria === 'ninos') {
            eyebrow.textContent = 'CATEGORÍA 04 • ESPACIO FAMILIAR';
            title.textContent = 'Opciones con Zona de Niños';
            body.innerHTML = `
                <p class="auth-helper-text">
                    Filtrá las cafeterías de Formosa que cuentan con sector recreativo seguro para chicos y propuestas infantiles.
                </p>

                <div style="display:flex; flex-direction:column; gap:10px;">
                    <label class="clean-check" style="padding:14px;">
                        <input type="checkbox" id="chkModalZonaNinos" ${f.zonaNinos ? 'checked' : ''} />
                        <span><strong>Zona de niños / Espacio de juegos</strong> — Pelotero o rincón didáctico</span>
                    </label>
                    <label class="clean-check" style="padding:14px;">
                        <input type="checkbox" id="chkModalMenuInfantil" ${f.menuInfantil ? 'checked' : ''} />
                        <span><strong>Menú de merienda infantil</strong> — Porciones y bebidas para chicos</span>
                    </label>
                </div>

                <div class="modal-actions-row">
                    <button type="button" class="btn-outline-minimal" onclick="app.limpiarCategoria('ninos')">Quitar filtro</button>
                    <button type="button" class="btn-solid-terracotta" onclick="app.guardarConfigNinos()">Guardar configuración</button>
                </div>
            `;
        } else if (categoria === 'vistas') {
            eyebrow.textContent = 'CATEGORÍA 05 • ENTORNOS Y VISTAS';
            title.textContent = 'Vistas y mesas al aire libre';
            const vistasOpciones = ['Todas', 'Vista al Río / Lago', 'Terraza / Rooftop', 'Jardín / Patio Arbolado', 'Vista al Parque', 'Interior Acogedor / Vintage'];
            body.innerHTML = `
                <p class="auth-helper-text">
                    Elegí el entorno visual que buscás para tu merienda en Formosa y si deseás ir con mascotas.
                </p>

                <div>
                    <span class="config-group-label">Tipo de vista preferida</span>
                    <div class="choice-cards-row" id="groupVista">
                        ${vistasOpciones.map(v => `
                            <button type="button" class="choice-option-btn ${f.vista === v ? 'selected' : ''}" data-val="${v}" onclick="app.selectOptionInModal('groupVista', '${v}')">
                                ${v}
                            </button>
                        `).join('')}
                    </div>
                </div>

                <div style="display:flex; flex-direction:column; gap:10px;">
                    <label class="clean-check" style="padding:12px;">
                        <input type="checkbox" id="chkModalAireLibre" ${f.aireLibre ? 'checked' : ''} />
                        <span>Con mesas al aire libre (Costanera, terraza, jardín o vereda)</span>
                    </label>
                    <label class="clean-check" style="padding:12px;">
                        <input type="checkbox" id="chkModalPet" ${f.petFriendly ? 'checked' : ''} />
                        <span>Apto mascotas (Pet Friendly)</span>
                    </label>
                </div>

                <div class="modal-actions-row">
                    <button type="button" class="btn-outline-minimal" onclick="app.limpiarCategoria('vistas')">Quitar filtro</button>
                    <button type="button" class="btn-solid-terracotta" onclick="app.guardarConfigVistas()">Guardar ambiente</button>
                </div>
            `;
        }

        document.getElementById('modalCategoriaFiltro').style.display = 'flex';
    },

    selectOptionInModal(groupId, val) {
        const container = document.getElementById(groupId);
        if (!container) return;
        container.querySelectorAll('.choice-option-btn').forEach(btn => {
            btn.classList.toggle('selected', btn.dataset.val === val);
        });
    },

    getSelectedFromGroup(groupId, fallback) {
        const container = document.getElementById(groupId);
        if (!container) return fallback;
        const active = container.querySelector('.choice-option-btn.selected');
        return active ? active.dataset.val : fallback;
    },

    setRangoRapido(min, max) {
        const minEl = document.getElementById('inputPresupuestoMin');
        const maxEl = document.getElementById('inputPresupuestoMax');
        if (minEl) minEl.value = min;
        if (maxEl) maxEl.value = max;
    },

    guardarConfigPresupuesto() {
        const min = Number(document.getElementById('inputPresupuestoMin').value || 0);
        const max = Number(document.getElementById('inputPresupuestoMax').value || 15000);
        this.filtros.presupuestoMin = min;
        this.filtros.presupuestoMax = max;
        this.filtros.presupuestoActivo = true;
        this.cerrarModal('modalCategoriaFiltro');
        this.cargarNegociosFiltrados();
        this.toast(`Presupuesto guardado: $${min.toLocaleString('es-AR')} a $${max.toLocaleString('es-AR')}`);
    },

    guardarConfigComidas() {
        this.filtros.sabor = this.getSelectedFromGroup('groupSabor', 'todos');
        this.filtros.temperatura = this.getSelectedFromGroup('groupTemperatura', 'todas');
        this.filtros.preferencia = this.getSelectedFromGroup('groupPreferencia', 'todas');
        this.filtros.comidasActivo = (
            this.filtros.sabor !== 'todos' ||
            this.filtros.temperatura !== 'todas' ||
            this.filtros.preferencia !== 'todas'
        );
        this.cerrarModal('modalCategoriaFiltro');
        this.cargarNegociosFiltrados();
        this.toast('Preferencias de comida y temperatura guardadas');
    },

    guardarConfigWifi() {
        this.filtros.tieneWifi = document.getElementById('chkModalWifi').checked;
        this.filtros.enchufesMesa = document.getElementById('chkModalEnchufes').checked;
        this.filtros.ambienteSilencioso = document.getElementById('chkModalSilencio').checked;
        this.filtros.wifiActivo = (this.filtros.tieneWifi || this.filtros.enchufesMesa || this.filtros.ambienteSilencioso);
        this.cerrarModal('modalCategoriaFiltro');
        this.cargarNegociosFiltrados();
        this.toast('Configuración de WiFi y espacio de trabajo aplicada');
    },

    guardarConfigNinos() {
        this.filtros.zonaNinos = document.getElementById('chkModalZonaNinos').checked;
        this.filtros.menuInfantil = document.getElementById('chkModalMenuInfantil').checked;
        this.filtros.ninosActivo = (this.filtros.zonaNinos || this.filtros.menuInfantil);
        this.cerrarModal('modalCategoriaFiltro');
        this.cargarNegociosFiltrados();
        this.toast('Filtro de Zona de Niños actualizado');
    },

    guardarConfigVistas() {
        this.filtros.vista = this.getSelectedFromGroup('groupVista', 'Todas');
        this.filtros.aireLibre = document.getElementById('chkModalAireLibre').checked;
        this.filtros.petFriendly = document.getElementById('chkModalPet').checked;
        this.filtros.vistasActivo = (this.filtros.vista !== 'Todas' || this.filtros.aireLibre || this.filtros.petFriendly);
        this.cerrarModal('modalCategoriaFiltro');
        this.cargarNegociosFiltrados();
        this.toast('Preferencias de vista y exterior guardadas');
    },

    limpiarCategoria(cat) {
        if (cat === 'presupuesto') {
            this.filtros.presupuestoActivo = false;
            this.filtros.presupuestoMin = 0;
            this.filtros.presupuestoMax = 15000;
        } else if (cat === 'comidas') {
            this.filtros.comidasActivo = false;
            this.filtros.sabor = 'todos';
            this.filtros.temperatura = 'todas';
            this.filtros.preferencia = 'todas';
        } else if (cat === 'wifi') {
            this.filtros.wifiActivo = false;
            this.filtros.tieneWifi = false;
            this.filtros.enchufesMesa = false;
            this.filtros.ambienteSilencioso = false;
        } else if (cat === 'ninos') {
            this.filtros.ninosActivo = false;
            this.filtros.zonaNinos = false;
            this.filtros.menuInfantil = false;
        } else if (cat === 'vistas') {
            this.filtros.vistasActivo = false;
            this.filtros.vista = 'Todas';
            this.filtros.aireLibre = false;
            this.filtros.petFriendly = false;
        }
        this.cerrarModal('modalCategoriaFiltro');
        this.cargarNegociosFiltrados();
    },

    resetFiltros() {
        this.filtros = {
            q: '',
            presupuestoActivo: false,
            presupuestoMin: 0,
            presupuestoMax: 15000,
            comidasActivo: false,
            sabor: 'todos',
            temperatura: 'todas',
            preferencia: 'todas',
            wifiActivo: false,
            tieneWifi: false,
            enchufesMesa: false,
            ambienteSilencioso: false,
            ninosActivo: false,
            zonaNinos: false,
            menuInfantil: false,
            vistasActivo: false,
            vista: 'Todas',
            aireLibre: false,
            petFriendly: false,
            ordenarPor: 'calificacion'
        };
        const sInput = document.getElementById('searchInput');
        if (sInput) sInput.value = '';
        const banner = document.getElementById('nearestRecommendationBanner');
        if (banner) banner.style.display = 'none';
        this.cargarNegociosFiltrados();
        this.toast('Configuración de filtros restablecida');
    },

    aplicarBusquedaTexto(val) {
        this.filtros.q = val;
        this.cargarNegociosFiltrados();
    },

    cambiarOrden(val) {
        this.filtros.ordenarPor = val;
        this.cargarNegociosFiltrados();
    },

    async cargarNegociosFiltrados() {
        const params = new URLSearchParams();
        const f = this.filtros;

        if (this.userCoords) {
            params.set('lat', this.userCoords.lat);
            params.set('lng', this.userCoords.lng);
        } else {
            params.set('lat', FORMOSA_CENTER.lat);
            params.set('lng', FORMOSA_CENTER.lng);
        }

        if (f.q) params.set('q', f.q);
        if (f.presupuestoActivo) {
            params.set('presupuestoMin', f.presupuestoMin);
            params.set('presupuestoMax', f.presupuestoMax);
        }
        if (f.comidasActivo) {
            if (f.sabor !== 'todos') params.set('sabor', f.sabor);
            if (f.temperatura !== 'todas') params.set('temperatura', f.temperatura);
            if (f.preferencia !== 'todas') params.set('preferencia', f.preferencia);
        }
        if (f.wifiActivo) {
            if (f.tieneWifi) params.set('tieneWifi', 'true');
            if (f.enchufesMesa) params.set('enchufesMesa', 'true');
            if (f.ambienteSilencioso) params.set('ambienteSilencioso', 'true');
        }
        if (f.ninosActivo) {
            if (f.zonaNinos) params.set('zonaNinos', 'true');
            if (f.menuInfantil) params.set('menuInfantil', 'true');
        }
        if (f.vistasActivo) {
            if (f.vista !== 'Todas') params.set('vista', f.vista);
            if (f.aireLibre) params.set('aireLibre', 'true');
            if (f.petFriendly) params.set('petFriendly', 'true');
        }
        if (f.ordenarPor) params.set('ordenarPor', f.ordenarPor);

        try {
            const res = await fetch(`/api/negocios?${params.toString()}`);
            this.negocios = await res.json();
            this.actualizarEstadoVisualRectangulos();
            this.renderMarcadoresMapa();
            this.renderListaCoincidencias();
        } catch (e) {
            console.error('Error filtrando negocios:', e);
        }
    },

    actualizarEstadoVisualRectangulos() {
        const f = this.filtros;
        let totalActivos = 0;

        const rectPres = document.getElementById('rect-presupuesto');
        const stPres = document.getElementById('status-presupuesto');
        if (rectPres && stPres) {
            rectPres.classList.toggle('configured', f.presupuestoActivo);
            if (f.presupuestoActivo) {
                totalActivos++;
                stPres.textContent = `$${f.presupuestoMin.toLocaleString('es-AR')} a $${f.presupuestoMax.toLocaleString('es-AR')}`;
            } else {
                stPres.textContent = 'Elegir rango de plata';
            }
        }

        const rectCom = document.getElementById('rect-comidas');
        const stCom = document.getElementById('status-comidas');
        if (rectCom && stCom) {
            rectCom.classList.toggle('configured', f.comidasActivo);
            if (f.comidasActivo) {
                totalActivos++;
                const parts = [];
                if (f.sabor !== 'todos') parts.push(f.sabor === 'dulce' ? 'Dulce' : 'Salado');
                if (f.temperatura !== 'todas') parts.push(f.temperatura === 'caliente' ? 'Caliente' : 'Frío');
                if (f.preferencia === 'sintacc') parts.push('Sin TACC');
                stCom.textContent = parts.join(' • ');
            } else {
                stCom.textContent = 'Dulce o salado • Frío o caliente';
            }
        }

        const rectWifi = document.getElementById('rect-wifi');
        const stWifi = document.getElementById('status-wifi');
        if (rectWifi && stWifi) {
            rectWifi.classList.toggle('configured', f.wifiActivo);
            if (f.wifiActivo) {
                totalActivos++;
                const parts = [];
                if (f.tieneWifi) parts.push('Con WiFi');
                if (f.enchufesMesa) parts.push('Enchufes');
                if (f.ambienteSilencioso) parts.push('Silencioso');
                stWifi.textContent = parts.join(' • ');
            } else {
                stWifi.textContent = 'Conectividad, enchufes y silencio';
            }
        }

        const rectNinos = document.getElementById('rect-ninos');
        const stNinos = document.getElementById('status-ninos');
        if (rectNinos && stNinos) {
            rectNinos.classList.toggle('configured', f.ninosActivo);
            if (f.ninosActivo) {
                totalActivos++;
                const parts = [];
                if (f.zonaNinos) parts.push('Zona de juegos');
                if (f.menuInfantil) parts.push('Menú Kids');
                stNinos.textContent = parts.join(' • ');
            } else {
                stNinos.textContent = 'Área recreativa y menú infantil';
            }
        }

        const rectVistas = document.getElementById('rect-vistas');
        const stVistas = document.getElementById('status-vistas');
        if (rectVistas && stVistas) {
            rectVistas.classList.toggle('configured', f.vistasActivo);
            if (f.vistasActivo) {
                totalActivos++;
                const parts = [];
                if (f.vista !== 'Todas') parts.push(f.vista);
                if (f.aireLibre) parts.push('Aire libre');
                if (f.petFriendly) parts.push('Pet Friendly');
                stVistas.textContent = parts.join(' • ');
            } else {
                stVistas.textContent = 'Río Paraguay, terraza o jardín';
            }
        }

        const btnReset = document.getElementById('btnResetFilters');
        if (btnReset) btnReset.style.display = totalActivos > 0 || f.q ? 'inline-block' : 'none';

        const navCount = document.getElementById('navFilterCount');
        if (navCount) {
            navCount.style.display = totalActivos > 0 ? 'inline-block' : 'none';
            navCount.textContent = totalActivos;
        }

        const resultsText = document.getElementById('resultsCounterText');
        if (resultsText) {
            resultsText.textContent = `Mostrando ${this.negocios.length} ${this.negocios.length === 1 ? 'lugar en Formosa Capital' : 'lugares en Formosa Capital'}`;
        }

        const badge = document.getElementById('listMatchBadge');
        if (badge) badge.textContent = `${this.negocios.length} resultados`;
    },

    renderMarcadoresMapa() {
        if (!this.markersLayer) return;
        this.markersLayer.clearLayers();
        this.markerMap = {};

        this.negocios.forEach(neg => {
            const html = `
                <div class="minimal-map-pin">
                    <span>${neg.nombre}</span>
                    <span class="pin-price">$${Number(neg.precioPromedio).toLocaleString('es-AR')}</span>
                </div>
            `;

            const icon = L.divIcon({
                className: 'clean-div-pin',
                html,
                iconSize: [170, 34],
                iconAnchor: [85, 17]
            });

            const marker = L.marker([neg.latitud, neg.longitud], { icon });
            marker.on('click', () => {
                this.abrirVentanaLugar(neg.idNegocio);
            });

            this.markersLayer.addLayer(marker);
            this.markerMap[neg.idNegocio] = marker;
        });
    },

    renderListaCoincidencias() {
        const container = document.getElementById('matchingCardsList');
        if (!container) return;

        if (this.negocios.length === 0) {
            container.innerHTML = `
                <div style="padding:28px 18px; text-align:center; color:#6E655E;">
                    <p style="margin-bottom:12px;">Ninguna cafetería en Formosa coincide exactamente con todos los filtros combinados.</p>
                    <button class="btn-outline-minimal" onclick="app.resetFiltros()">Restablecer filtros</button>
                </div>
            `;
            return;
        }

        container.innerHTML = this.negocios.map(neg => `
            <div class="match-place-card" onclick="app.enfocarYAbrir(${neg.idNegocio})">
                <img src="${neg.imagenPrincipal}" alt="${neg.nombre}" />
                <div class="match-card-content">
                    <div>
                        <div class="match-card-top">
                            <h5>${neg.nombre}</h5>
                            <span class="match-rating">${neg.calificacion} ★</span>
                        </div>
                        <p class="match-address">${neg.direccion} • ${neg.distanciaKm} km • ~$${Number(neg.precioPromedio).toLocaleString('es-AR')}</p>
                    </div>
                    <div class="match-tags-row">
                        <span class="minimal-tag">${neg.vista}</span>
                        ${neg.tieneCartaVirtual ? '<span class="minimal-tag" style="border-color:#C89B7B; color:#1D1815; font-weight:600;">Carta Virtual</span>' : ''}
                        ${neg.tieneWifi ? '<span class="minimal-tag">WiFi</span>' : ''}
                        ${neg.zonaNinos ? '<span class="minimal-tag">Zona Niños</span>' : ''}
                    </div>
                </div>
            </div>
        `).join('');
    },

    enfocarYAbrir(idNegocio) {
        const neg = this.negocios.find(n => Number(n.idNegocio) === Number(idNegocio));
        if (neg && this.map) {
            this.map.flyTo([neg.latitud, neg.longitud], 15, { duration: 0.5 });
        }
        this.abrirVentanaLugar(idNegocio);
    },

    // ========================================================================
    // 3. VENTANA DEL LUGAR + CARTA VIRTUAL DEL LOCAL (SERVICIO MONETIZABLE)
    // ========================================================================
    async abrirVentanaLugar(idNegocio) {
        try {
            const res = await fetch(`/api/negocios/${idNegocio}`);
            if (!res.ok) return;
            const neg = await res.json();

            const esFav = this.favoritosIds.has(Number(neg.idNegocio));
            const enComp = this.compararIds.has(Number(neg.idNegocio));
            const esAdminOPropietario = this.usuarioActual.tipoUsuario === 'admin' || this.usuarioActual.tipoUsuario === 'propietario';
            const googleMapsUrl = `https://www.google.com/maps/dir/?api=1&destination=${neg.latitud},${neg.longitud}`;

            // Bloque de Carta Virtual después de "Carta y especialidades del local"
            const bloqueCartaVirtualHtml = neg.tieneCartaVirtual
                ? `
                    <div class="virtual-menu-callout-box">
                        <div>
                            <span class="eyebrow-label" style="margin-bottom:2px;">MENÚ DIGITAL COMPLETO</span>
                            <strong style="font-size:15px; display:block;">Carta Virtual de ${neg.nombre}</strong>
                            <span style="font-size:12px; color:#6E655E;">Consultá todos los platos, cafetería fría y caliente, pastelería y precios actualizados.</span>
                        </div>
                        <button class="btn-solid-terracotta" onclick="app.abrirCartaVirtual(${neg.idNegocio})">
                            Ver Carta Virtual Completa
                        </button>
                    </div>
                `
                : `
                    <div class="virtual-menu-unclaimed-box">
                        <div>
                            <strong style="font-size:13.5px; display:block;">Carta Virtual no contratada aún por el local</strong>
                            <span style="font-size:12px; color:#6E655E;">Merienda Ya ofrece el servicio de diseño y digitalización de Carta Virtual para cafeterías que aún no cuentan con menú digital.</span>
                        </div>
                        <div style="display:flex; gap:8px;">
                            <button class="btn-outline-minimal" style="font-size:11px; padding:8px 13px;" onclick="app.solicitarServicioCartaVirtual('${neg.nombre.replace(/'/g, '')}', ${neg.idNegocio})">
                                Solicitar Carta Virtual
                            </button>
                            ${esAdminOPropietario ? `
                                <button class="btn-solid-dark" style="font-size:11px; padding:8px 13px;" onclick="app.toggleCartaVirtual(${neg.idNegocio}, true)">
                                    Habilitar Carta Virtual
                                </button>
                            ` : ''}
                        </div>
                    </div>
                `;

            // 1. Apartado Oficial del Local
            let apartadoLocalHtml = '';
            if (neg.mostrarApartadoLocal) {
                const galeriaLocal = neg.imagenes || [];
                const galeriaEditableHtml = `
                    <div style="margin-top:14px;">
                        <div style="display:flex; justify-content:space-between; align-items:center;">
                            <span class="config-group-label" style="margin:0;">Fotografías del establecimiento (${galeriaLocal.length})</span>
                            ${esAdminOPropietario ? `<button class="btn-outline-minimal" style="padding:4px 10px; font-size:11px;" onclick="app.promptSubirImagenLocal(${neg.idNegocio})">+ Subir fotografía</button>` : ''}
                        </div>
                        <div class="local-photos-mini-row">
                            ${galeriaLocal.map(img => `
                                <div class="local-photo-chip">
                                    <img src="${img.nombre}" alt="${neg.nombre}" onclick="document.querySelector('.place-hero-banner img').src='${img.nombre}'" style="cursor:pointer;" />
                                    ${esAdminOPropietario && galeriaLocal.length > 1 ? `<button class="local-photo-del" title="Eliminar foto" onclick="app.eliminarImagenLocal(${img.idImagen}, ${neg.idNegocio})">×</button>` : ''}
                                </div>
                            `).join('')}
                        </div>
                    </div>
                `;

                const previewProds = (neg.productos || []).slice(0, 4);
                const productosHtml = previewProds.length > 0
                    ? `
                        <div style="margin-top:14px;">
                            <div style="display:flex; justify-content:space-between; align-items:center;">
                                <span class="config-group-label" style="margin:0;">Carta y especialidades del local</span>
                                ${esAdminOPropietario ? `<button class="btn-outline-minimal" style="padding:5px 10px; font-size:11px;" onclick="app.promptAgregarProducto(${neg.idNegocio})">+ Agregar plato</button>` : ''}
                            </div>
                            <div class="official-menu-grid">
                                ${previewProds.map(p => `
                                    <div class="official-menu-item">
                                        <img src="${p.imagen || 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=80'}" alt="${p.nombre}" />
                                        <div style="flex:1;">
                                            <strong style="font-size:13px; display:block;">${p.nombre}</strong>
                                            <small style="color:#6E655E; font-size:11px; display:block; margin:2px 0 4px;">${p.descripcion || p.categoria}</small>
                                            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
                                                <span style="font-weight:700; font-size:13px; color:#B08160;">$${Number(p.precio).toLocaleString('es-AR')}</span>
                                                ${esAdminOPropietario ? `
                                                    <div style="display:flex; gap:4px;">
                                                        <button class="btn-outline-minimal" style="padding:2px 7px; font-size:10px;" onclick="app.abrirModalEditarProducto(${p.idProducto}, ${neg.idNegocio})">Editar</button>
                                                        <button class="btn-outline-minimal" style="padding:2px 7px; font-size:10px;" onclick="app.eliminarProductoMenu(${p.idProducto}, ${neg.idNegocio})">Quitar</button>
                                                    </div>
                                                ` : ''}
                                            </div>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    `
                    : '';

                apartadoLocalHtml = `
                    <div class="official-local-showcase">
                        <div class="official-header-row">
                            <div>
                                <span class="eyebrow-label" style="margin-bottom:2px;">APARTADO OFICIAL DEL ESTABLECIMIENTO</span>
                                <h3 style="font-size:22px;">Presentación de ${neg.nombre}</h3>
                            </div>
                            ${esAdminOPropietario ? `
                                <div style="display:flex; gap:8px;">
                                    <button class="btn-outline-minimal" style="padding:6px 12px; font-size:11px;" onclick="app.abrirModalEditarNegocio(${neg.idNegocio})">Editar local</button>
                                    <button class="btn-outline-minimal" style="padding:6px 12px; font-size:11px;" onclick="app.toggleApartadoLocal(${neg.idNegocio}, false)">Ocultar apartado</button>
                                </div>
                            ` : ''}
                        </div>

                        <p style="font-size:13.5px; line-height:1.65; color:#322A25;">
                            ${neg.mensajeLocal || neg.descripcion}
                        </p>

                        ${neg.promocion ? `
                            <div class="promo-callout">
                                <strong>Beneficio destacado:</strong> ${neg.promocion}
                            </div>
                        ` : ''}

                        <div style="display:flex; flex-wrap:wrap; gap:18px; font-size:12px; color:#6E655E; margin-top:10px;">
                            <span><strong>Horario:</strong> ${neg.horario}</span>
                            <span><strong>Contacto:</strong> ${neg.telefono || '+54 370 442-0100'}</span>
                            <span><strong>Instagram:</strong> ${neg.instagram || '@meriendaya.fsa'}</span>
                        </div>

                        ${galeriaEditableHtml}
                        ${productosHtml}

                        <!-- OPCIÓN DE VER LA CARTA VIRTUAL COMPLETA DEBAJO DE CARTA Y ESPECIALIDADES -->
                        ${bloqueCartaVirtualHtml}
                    </div>
                `;
            } else {
                apartadoLocalHtml = `
                    <div class="official-local-showcase" style="background:#FAF7F2; border-style:dashed;">
                        <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px;">
                            <div>
                                <strong style="font-size:13px;">Espacio sin apartado comercial del local</strong>
                                <p style="font-size:12px; color:#6E655E; margin-top:2px;">Este comercio no activó su vitrina oficial ni su Carta Virtual. Debajo podés consultar todas las reseñas reales de la comunidad.</p>
                            </div>
                            ${esAdminOPropietario ? `
                                <button class="btn-solid-terracotta" style="padding:8px 14px; font-size:11px;" onclick="app.toggleApartadoLocal(${neg.idNegocio}, true)">
                                    Activar apartado
                                </button>
                            ` : ''}
                        </div>
                    </div>
                `;
            }

            // 2. Debajo: Todo lo que dice la gente
            const resenasHtml = (neg.resenas && neg.resenas.length > 0)
                ? neg.resenas.map(r => {
                    const fechaStr = new Date(r.fecha).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric' });
                    const esAutorResena = Number(r.idUsuario) === Number(this.usuarioActual.idUsuario);
                    return `
                        <div class="community-review-item">
                            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px;">
                                <div>
                                    <strong style="font-size:13.5px;">${r.usuarioNombre || 'Miembro de la Comunidad'}</strong>
                                    <span style="font-size:10px; letter-spacing:1px; text-transform:uppercase; color:#B08160; margin-left:8px;">Verificado • ${fechaStr}</span>
                                </div>
                                <div style="display:flex; align-items:center; gap:6px;">
                                    <span style="font-weight:700; font-size:13px; color:#1D1815; margin-right:4px;">${r.puntuacion}.0 / 5 ★</span>
                                    ${esAutorResena ? `<button class="btn-outline-minimal" style="padding:3px 8px; font-size:10px;" onclick="app.promptEditarResena(${r.idResena}, ${neg.idNegocio}, ${r.puntuacion})">Editar mi reseña</button>` : ''}
                                    ${esAdminOPropietario ? `<button class="btn-outline-minimal" style="padding:3px 8px; font-size:10px;" onclick="app.responderResenaPrompt(${r.idResena}, ${neg.idNegocio})">Responder</button>` : ''}
                                    ${this.usuarioActual.tipoUsuario === 'admin' ? `<button class="btn-outline-minimal" style="padding:3px 8px; font-size:10px;" onclick="app.eliminarResenaAdmin(${r.idResena}, ${neg.idNegocio})">Eliminar</button>` : ''}
                                </div>
                            </div>
                            <p style="font-size:13.5px; line-height:1.6; color:#322A25;">"${r.comentario}"</p>
                            ${r.respuestaLocal ? `
                                <div class="merchant-reply-note">
                                    <strong>Respuesta de ${neg.nombre}:</strong> ${r.respuestaLocal}
                                </div>
                            ` : ''}
                        </div>
                    `;
                }).join('')
                : `<p style="font-size:13px; color:#6E655E; padding:12px 0;">Aún no hay comentarios registrados en este lugar.</p>`;

            const body = document.getElementById('detalleNegocioBody');
            body.innerHTML = `
                <div class="place-hero-banner">
                    <img src="${neg.imagenPrincipal}" alt="${neg.nombre}" />
                    <div class="place-hero-gradient">
                        <span class="eyebrow-label" style="color:#E8C8B0;">${neg.tipo} • ${neg.tipoComida}</span>
                        <h2>${neg.nombre}</h2>
                        <p style="font-size:13px; opacity:0.9;">${neg.direccion} • Presupuesto promedio $${Number(neg.precioPromedio).toLocaleString('es-AR')}</p>
                    </div>
                </div>

                <div class="place-detail-content">
                    <div class="detail-actions-bar">
                        <a href="${googleMapsUrl}" target="_blank" rel="noopener noreferrer" class="btn-google-maps-minimal">
                            Ir a la ubicación (Google Maps)
                        </a>
                        <button class="btn-outline-minimal" onclick="app.toggleFavorito(${neg.idNegocio}, true)">
                            ${esFav ? 'Guardado' : 'Guardar'}
                        </button>
                        <button class="btn-outline-minimal" onclick="app.toggleComparar(${neg.idNegocio}, true)">
                            ${enComp ? 'En comparador' : 'Comparar'}
                        </button>
                        <button class="btn-outline-minimal" onclick="app.compartirLugar('${neg.nombre.replace(/'/g, '')}', '${neg.direccion.replace(/'/g, '')}', '${googleMapsUrl}')">
                            Compartir
                        </button>
                    </div>

                    <div class="match-tags-row" style="margin-bottom:20px;">
                        <span class="minimal-tag">Calificación ${neg.calificacion} ★ (${neg.totalResenas})</span>
                        <span class="minimal-tag">Vista: ${neg.vista}</span>
                        <span class="minimal-tag">Espacio: ${neg.espacio}</span>
                        ${neg.tieneWifi ? '<span class="minimal-tag">Con WiFi</span>' : ''}
                        ${neg.zonaNinos ? '<span class="minimal-tag">Zona de Niños</span>' : ''}
                        ${neg.sinTacc ? '<span class="minimal-tag">Opciones Sin TACC</span>' : ''}
                    </div>

                    <!-- 1. APARTADO OFICIAL DEL LOCAL + CARTA VIRTUAL -->
                    ${apartadoLocalHtml}

                    <!-- 2. DEBAJO: TODO LO QUE DICE LA GENTE -->
                    <div class="community-voices-box">
                        <span class="eyebrow-label">COMUNIDAD MERIENDA YA FORMOSA</span>
                        <h3 style="font-size:24px;">Todo lo que dice la gente (${neg.totalResenas})</h3>

                        <div class="review-form-card">
                            <span class="config-group-label" style="margin-bottom:4px;">Compartí tu experiencia en ${neg.nombre}</span>
                            <div class="rating-selector-row" id="starPickerContainer">
                                ${[1, 2, 3, 4, 5].map(num => `
                                    <button type="button" class="rate-num-btn ${num === 5 ? 'active' : ''}" onclick="app.seleccionarEstrellas(${num})">
                                        ${num} ★
                                    </button>
                                `).join('')}
                            </div>
                            <div style="display:flex; flex-wrap:wrap; gap:10px;">
                                <input type="text" id="nuevoComentarioInput" class="field-input" style="flex:1; min-width:200px;" placeholder="Escribí tu opinión sobre el café, los precios o la atención..." />
                                <button class="btn-solid-dark" onclick="app.enviarResena(${neg.idNegocio})">
                                    Publicar
                                </button>
                            </div>
                        </div>

                        <div>
                            ${resenasHtml}
                        </div>
                    </div>
                </div>
            `;

            this.selectedStars = 5;
            document.getElementById('modalDetalleNegocio').style.display = 'flex';
        } catch (e) {
            console.error(e);
        }
    },

    // ========================================================================
    // VISOR INTERACTIVO DE CARTA VIRTUAL COMPLETA DEL LOCAL
    // ========================================================================
    async abrirCartaVirtual(idNegocio) {
        try {
            const res = await fetch(`/api/negocios/${idNegocio}`);
            if (!res.ok) return;
            this.negocioCartaActiva = await res.json();
            this.categoriaCartaActiva = 'Todos';
            this.renderModalCartaVirtual();
            document.getElementById('modalCartaVirtual').style.display = 'flex';
        } catch (e) {
            console.error(e);
        }
    },

    renderModalCartaVirtual() {
        const neg = this.negocioCartaActiva;
        if (!neg) return;

        const titleEl = document.getElementById('cartaVirtualTitle');
        if (titleEl) titleEl.textContent = `Carta Virtual — ${neg.nombre}`;

        const productos = neg.productos || [];
        const categorias = ['Todos', ...Array.from(new Set(productos.map(p => p.categoria || 'Especialidades')))];
        const filtrados = this.categoriaCartaActiva === 'Todos'
            ? productos
            : productos.filter(p => (p.categoria || 'Especialidades') === this.categoriaCartaActiva);

        const esAdminOPropietario = this.usuarioActual.tipoUsuario === 'admin' || this.usuarioActual.tipoUsuario === 'propietario';

        const body = document.getElementById('cartaVirtualBody');
        body.innerHTML = `
            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:12px; padding-bottom:12px; border-bottom:1px solid #E6DFD6;">
                <div>
                    <strong style="font-size:14px; display:block;">${neg.direccion}</strong>
                    <span style="font-size:12px; color:#6E655E;">Horario: ${neg.horario} • Tel: ${neg.telefono}</span>
                </div>
                ${esAdminOPropietario ? `
                    <button class="btn-solid-terracotta" style="padding:8px 14px; font-size:11px;" onclick="app.promptAgregarProducto(${neg.idNegocio}, true)">
                        + Añadir plato a la Carta Virtual
                    </button>
                ` : ''}
            </div>

            ${neg.promocion ? `
                <div class="promo-callout" style="margin:0;">
                    <strong>Promoción en Carta:</strong> ${neg.promocion}
                </div>
            ` : ''}

            <div class="vmenu-cat-tabs">
                ${categorias.map(cat => `
                    <button type="button" class="vmenu-tab ${this.categoriaCartaActiva === cat ? 'active' : ''}" onclick="app.filtrarCategoriaCarta('${cat}')">
                        ${cat}
                    </button>
                `).join('')}
            </div>

            <div class="vmenu-items-list">
                ${filtrados.map(p => `
                    <div class="vmenu-card">
                        <img src="${p.imagen || 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=80'}" alt="${p.nombre}" />
                        <div style="flex:1;">
                            <span style="font-size:10px; text-transform:uppercase; letter-spacing:1px; color:#B08160; font-weight:700;">${p.categoria || 'Especialidad'}</span>
                            <strong style="font-size:15px; display:block; margin:2px 0;">${p.nombre}</strong>
                            <p style="font-size:12px; color:#6E655E; line-height:1.4; margin-bottom:6px;">${p.descripcion || ''}</p>
                            <div style="display:flex; justify-content:space-between; align-items:center;">
                                <span style="font-size:15px; font-weight:700; color:#1D1815;">$${Number(p.precio).toLocaleString('es-AR')}</span>
                                ${esAdminOPropietario ? `
                                    <div style="display:flex; gap:5px;">
                                        <button class="btn-outline-minimal" style="padding:3px 8px; font-size:10px;" onclick="app.abrirModalEditarProducto(${p.idProducto}, ${neg.idNegocio}, true)">Editar</button>
                                        <button class="btn-outline-minimal" style="padding:3px 8px; font-size:10px;" onclick="app.eliminarProductoMenu(${p.idProducto}, ${neg.idNegocio}, true)">Quitar</button>
                                    </div>
                                ` : ''}
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    },

    filtrarCategoriaCarta(cat) {
        this.categoriaCartaActiva = cat;
        this.renderModalCartaVirtual();
    },

    solicitarServicioCartaVirtual(nombreLocal) {
        this.toast(`Solicitud comercial enviada: Creación de Carta Virtual Merienda Ya para "${nombreLocal}"`);
    },

    async toggleCartaVirtual(idNegocio, estado) {
        try {
            const res = await fetch(`/api/negocios/${idNegocio}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tieneCartaVirtual: estado })
            });
            if (res.ok) {
                this.toast(estado ? 'Carta Virtual habilitada para este local' : 'Carta Virtual deshabilitada');
                await this.cargarTodo();
                if (document.getElementById('modalDetalleNegocio').style.display === 'flex') {
                    await this.abrirVentanaLugar(idNegocio);
                }
                if (document.getElementById('tab-panel').classList.contains('active')) {
                    this.renderPanelControl();
                }
            }
        } catch (e) {}
    },

    // ========================================================================
    // RESEÑAS, PRODUCTOS Y GUARDADOS
    // ========================================================================
    seleccionarEstrellas(num) {
        this.selectedStars = num;
        const container = document.getElementById('starPickerContainer');
        if (!container) return;
        container.querySelectorAll('.rate-num-btn').forEach((btn, idx) => {
            btn.classList.toggle('active', idx + 1 === num);
        });
    },

    async enviarResena(idNegocio) {
        const input = document.getElementById('nuevoComentarioInput');
        const comentario = input ? input.value.trim() : '';
        if (!comentario) {
            this.toast('Escribí tu comentario antes de publicar');
            return;
        }

        try {
            const res = await fetch('/api/resenas', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    idNegocio,
                    idUsuario: this.usuarioActual.idUsuario,
                    usuarioNombre: this.usuarioActual.nombre,
                    comentario,
                    puntuacion: this.selectedStars
                })
            });
            if (res.ok) {
                this.toast('Reseña publicada en la comunidad');
                await this.cargarTodo();
                await this.abrirVentanaLugar(idNegocio);
            }
        } catch (e) {
            this.toast('No se pudo publicar la reseña');
        }
    },

    async toggleApartadoLocal(idNegocio, mostrar) {
        try {
            const res = await fetch(`/api/negocios/${idNegocio}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ mostrarApartadoLocal: mostrar })
            });
            if (res.ok) {
                this.toast(mostrar ? 'Apartado oficial del local activado' : 'Apartado oficial ocultado');
                await this.cargarTodo();
                if (document.getElementById('modalDetalleNegocio').style.display === 'flex') {
                    await this.abrirVentanaLugar(idNegocio);
                }
            }
        } catch (e) {}
    },

    // ========================================================================
    // VENTANA SIMPLE PARA AGREGAR Y EDITAR PRODUCTOS DE LA CARTA (SIN PROMPTS)
    // ========================================================================
    desdeCartaVirtualFlag: false,

    promptAgregarProducto(idNegocio, desdeCartaVirtual = false) {
        this.desdeCartaVirtualFlag = desdeCartaVirtual;
        const defaultImg = 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=500&q=80';

        document.getElementById('formProductoTitle').textContent = 'Añadir Producto a la Carta';
        document.getElementById('btnSubmitProducto').textContent = 'Guardar producto';
        document.getElementById('prodId').value = '';
        document.getElementById('prodNegocioId').value = idNegocio;
        document.getElementById('prodNombre').value = '';
        document.getElementById('prodCategoria').value = 'Pastelería & Dulces';
        document.getElementById('prodPrecio').value = '';
        document.getElementById('prodDescripcion').value = '';
        document.getElementById('prodImagenUrl').value = defaultImg;
        document.getElementById('prodPreviewImg').src = defaultImg;
        const fileInput = document.getElementById('prodImagenFile');
        if (fileInput) fileInput.value = '';

        document.getElementById('modalFormProducto').style.display = 'flex';
    },

    abrirModalEditarProducto(idProducto, idNegocio, desdeCartaVirtual = false) {
        this.desdeCartaVirtualFlag = desdeCartaVirtual;
        const neg = this.todosLosNegocios.find(n => Number(n.idNegocio) === Number(idNegocio));
        if (!neg) return;
        const prod = (neg.productos || []).find(p => Number(p.idProducto) === Number(idProducto));
        if (!prod) return;

        const imgActual = prod.imagen || 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=500&q=80';

        document.getElementById('formProductoTitle').textContent = `Editar: ${prod.nombre}`;
        document.getElementById('btnSubmitProducto').textContent = 'Guardar cambios';
        document.getElementById('prodId').value = prod.idProducto;
        document.getElementById('prodNegocioId').value = idNegocio;
        document.getElementById('prodNombre').value = prod.nombre || '';
        document.getElementById('prodCategoria').value = prod.categoria || 'Pastelería & Dulces';
        document.getElementById('prodPrecio').value = prod.precio || 0;
        document.getElementById('prodDescripcion').value = prod.descripcion || '';
        document.getElementById('prodImagenUrl').value = imgActual;
        document.getElementById('prodPreviewImg').src = imgActual;
        const fileInput = document.getElementById('prodImagenFile');
        if (fileInput) fileInput.value = '';

        document.getElementById('modalFormProducto').style.display = 'flex';
    },

    actualizarPreviewUrlProducto(url) {
        const preview = document.getElementById('prodPreviewImg');
        if (preview && url && url.trim() !== '') {
            preview.src = url.trim();
        }
    },

    previsualizarArchivoProducto(inputEl) {
        if (!inputEl.files || !inputEl.files[0]) return;
        const file = inputEl.files[0];
        const reader = new FileReader();
        reader.onload = (e) => {
            const dataUrl = e.target.result;
            document.getElementById('prodImagenUrl').value = dataUrl;
            document.getElementById('prodPreviewImg').src = dataUrl;
        };
        reader.readAsDataURL(file);
    },

    async guardarProductoSubmit(event) {
        event.preventDefault();
        const idProducto = document.getElementById('prodId').value;
        const idNegocio = Number(document.getElementById('prodNegocioId').value);
        const nombre = document.getElementById('prodNombre').value.trim();
        const categoria = document.getElementById('prodCategoria').value;
        const precio = Number(document.getElementById('prodPrecio').value || 0);
        const descripcion = document.getElementById('prodDescripcion').value.trim();
        const imagen = document.getElementById('prodImagenUrl').value.trim() || 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=500&q=80';

        try {
            const esEdicion = Boolean(idProducto);
            const url = esEdicion ? `/api/productos/${idProducto}` : '/api/productos';
            const method = esEdicion ? 'PUT' : 'POST';

            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    idNegocio,
                    nombre,
                    categoria,
                    precio,
                    descripcion,
                    imagen
                })
            });

            if (res.ok) {
                this.cerrarModal('modalFormProducto');
                this.toast(esEdicion ? 'Producto actualizado en la carta' : 'Nuevo producto añadido a la carta');
                await this.cargarTodo();

                if (document.getElementById('tab-panel').classList.contains('active')) {
                    this.renderPanelControl();
                }
                if (this.desdeCartaVirtualFlag && document.getElementById('modalCartaVirtual').style.display === 'flex') {
                    await this.abrirCartaVirtual(idNegocio);
                } else if (document.getElementById('modalDetalleNegocio').style.display === 'flex') {
                    await this.abrirVentanaLugar(idNegocio);
                }
            }
        } catch (e) {
            this.toast('No se pudo guardar el producto');
        }
    },

    async eliminarProductoMenu(idProducto, idNegocio, desdeCartaVirtual = false) {
        try {
            const res = await fetch(`/api/productos/${idProducto}`, { method: 'DELETE' });
            if (res.ok) {
                this.toast('Producto quitado de la carta');
                await this.cargarTodo();
                if (document.getElementById('tab-panel').classList.contains('active')) {
                    this.renderPanelControl();
                }
                if (desdeCartaVirtual) {
                    await this.abrirCartaVirtual(idNegocio);
                } else if (document.getElementById('modalDetalleNegocio').style.display === 'flex') {
                    await this.abrirVentanaLugar(idNegocio);
                }
            }
        } catch (e) {}
    },

    promptSubirImagenLocal(idNegocio) {
        const defaultUrl = 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=900&q=80';
        document.getElementById('fotoNegocioId').value = idNegocio;
        document.getElementById('fotoLocalUrl').value = defaultUrl;
        document.getElementById('fotoLocalPreview').src = defaultUrl;
        const fileEl = document.getElementById('fotoLocalFile');
        if (fileEl) fileEl.value = '';
        document.getElementById('modalSubirFoto').style.display = 'flex';
    },

    previsualizarArchivoFotoLocal(inputEl) {
        if (!inputEl.files || !inputEl.files[0]) return;
        const reader = new FileReader();
        reader.onload = (e) => {
            document.getElementById('fotoLocalUrl').value = e.target.result;
            document.getElementById('fotoLocalPreview').src = e.target.result;
        };
        reader.readAsDataURL(inputEl.files[0]);
    },

    async guardarFotoLocalSubmit(event) {
        event.preventDefault();
        const idNegocio = Number(document.getElementById('fotoNegocioId').value);
        const url = document.getElementById('fotoLocalUrl').value.trim();
        if (!url) return;
        try {
            const res = await fetch('/api/imagenes', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ idNegocio, nombre: url })
            });
            if (res.ok) {
                this.cerrarModal('modalSubirFoto');
                this.toast('Fotografía agregada a la galería del local');
                await this.cargarTodo();
                if (document.getElementById('tab-panel').classList.contains('active')) {
                    this.renderPanelControl();
                }
                if (document.getElementById('modalDetalleNegocio').style.display === 'flex') {
                    await this.abrirVentanaLugar(idNegocio);
                }
            }
        } catch (e) {}
    },

    async eliminarImagenLocal(idImagen, idNegocio) {
        try {
            const res = await fetch(`/api/imagenes/${idImagen}`, { method: 'DELETE' });
            if (res.ok) {
                this.toast('Fotografía eliminada de la galería');
                await this.cargarTodo();
                if (document.getElementById('tab-panel').classList.contains('active')) {
                    this.renderPanelControl();
                }
                if (document.getElementById('modalDetalleNegocio').style.display === 'flex') {
                    await this.abrirVentanaLugar(idNegocio);
                }
            }
        } catch (e) {}
    },

    async promptEditarResena(idResena, idNegocio, puntuacionActual) {
        const nuevoComentario = prompt('Modificar el texto de tu reseña:');
        if (!nuevoComentario) return;
        const nuevaPunt = prompt('Calificación de 1 a 5 estrellas:', String(puntuacionActual || 5));
        try {
            const res = await fetch(`/api/resenas/${idResena}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    comentario: nuevoComentario,
                    puntuacion: Number(nuevaPunt || puntuacionActual || 5)
                })
            });
            if (res.ok) {
                this.toast('Reseña actualizada');
                await this.cargarTodo();
                await this.abrirVentanaLugar(idNegocio);
            }
        } catch (e) {}
    },

    compartirLugar(nombre, direccion, googleMapsUrl) {
        const texto = `${nombre} (${direccion}, Formosa Capital) — Ubicación en Google Maps: ${googleMapsUrl}`;
        if (navigator.share) {
            navigator.share({
                title: `${nombre} en Merienda Ya`,
                text: texto,
                url: googleMapsUrl
            }).catch(() => {});
        } else if (navigator.clipboard) {
            navigator.clipboard.writeText(texto);
            this.toast(`Ubicación de "${nombre}" copiada al portapapeles`);
        } else {
            this.toast(`Enlace listo para compartir: ${googleMapsUrl}`);
        }
    },

    toggleComparar(idNegocio, recargarModal = false) {
        const numId = Number(idNegocio);
        if (this.compararIds.has(numId)) {
            this.compararIds.delete(numId);
            this.toast('Quitado del comparador');
        } else {
            if (this.compararIds.size >= 3) {
                this.toast('Podés comparar hasta 3 cafeterías en simultáneo');
                return;
            }
            this.compararIds.add(numId);
            this.toast('Agregado al comparador');
        }
        const badge = document.getElementById('compareCount');
        if (badge) badge.textContent = this.compararIds.size;
        if (recargarModal) this.abrirVentanaLugar(numId);
    },

    abrirComparador() {
        const body = document.getElementById('comparadorBody');
        let lista = this.todosLosNegocios.filter(n => this.compararIds.has(Number(n.idNegocio)));
        if (lista.length === 0) {
            lista = this.todosLosNegocios.slice(0, 2);
        }

        body.innerHTML = `
            <p class="auth-helper-text">
                Comparativa lado a lado de presupuesto, gastronomía, vistas y comodidades en Formosa Capital.
            </p>
            <div style="overflow-x:auto;">
                <table class="minimal-table">
                    <thead>
                        <tr>
                            <th>Atributo</th>
                            ${lista.map(n => `<th>${n.nombre}</th>`).join('')}
                        </tr>
                    </thead>
                    <tbody>
                        <tr>
                            <td><strong>Calificación Comunidad</strong></td>
                            ${lista.map(n => `<td>${n.calificacion} ★ (${n.totalResenas} reseñas)</td>`).join('')}
                        </tr>
                        <tr>
                            <td><strong>Presupuesto Promedio</strong></td>
                            ${lista.map(n => `<td>${n.rangoPrecio} (~$${Number(n.precioPromedio).toLocaleString('es-AR')}/pers.)</td>`).join('')}
                        </tr>
                        <tr>
                            <td><strong>Especialidad</strong></td>
                            ${lista.map(n => `<td>${n.tipoComida}</td>`).join('')}
                        </tr>
                        <tr>
                            <td><strong>Vista &amp; Espacio</strong></td>
                            ${lista.map(n => `<td>${n.vista} • ${n.espacio}</td>`).join('')}
                        </tr>
                        <tr>
                            <td><strong>Conectividad WiFi</strong></td>
                            ${lista.map(n => `<td>${n.tieneWifi ? 'Sí (Disponible)' : 'No'}</td>`).join('')}
                        </tr>
                        <tr>
                            <td><strong>Zona de Niños</strong></td>
                            ${lista.map(n => `<td>${n.zonaNinos ? 'Sí (Área infantil)' : 'No'}</td>`).join('')}
                        </tr>
                        <tr>
                            <td><strong>Opciones Sin TACC</strong></td>
                            ${lista.map(n => `<td>${n.sinTacc ? 'Sí' : 'No'}</td>`).join('')}
                        </tr>
                        <tr>
                            <td><strong>Carta Virtual</strong></td>
                            ${lista.map(n => `<td>${n.tieneCartaVirtual ? 'Disponible' : 'No contratada'}</td>`).join('')}
                        </tr>
                        <tr>
                            <td><strong>Acción</strong></td>
                            ${lista.map(n => `
                                <td>
                                    <button class="btn-outline-minimal" style="padding:5px 10px; font-size:11px;" onclick="app.cerrarModal('modalComparador'); app.abrirVentanaLugar(${n.idNegocio});">
                                        Ver local
                                    </button>
                                </td>
                            `).join('')}
                        </tr>
                    </tbody>
                </table>
            </div>
        `;
        document.getElementById('modalComparador').style.display = 'flex';
    },

    async responderResenaPrompt(idResena, idNegocio) {
        const texto = prompt('Respuesta oficial del establecimiento:');
        if (!texto) return;
        try {
            const res = await fetch(`/api/resenas/${idResena}/respuesta`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ respuestaLocal: texto })
            });
            if (res.ok) {
                this.toast('Respuesta publicada');
                await this.cargarTodo();
                if (document.getElementById('tab-panel').classList.contains('active')) {
                    this.renderPanelControl();
                }
                if (document.getElementById('modalDetalleNegocio').style.display === 'flex') {
                    await this.abrirVentanaLugar(idNegocio);
                }
            }
        } catch (e) {}
    },

    async eliminarResenaAdmin(idResena, idNegocio) {
        try {
            const res = await fetch(`/api/resenas/${idResena}`, { method: 'DELETE' });
            if (res.ok) {
                this.toast('Comentario eliminado');
                await this.cargarTodo();
                if (idNegocio) await this.abrirVentanaLugar(idNegocio);
                if (document.getElementById('tab-panel').classList.contains('active')) {
                    this.renderPanelControl();
                }
            }
        } catch (e) {}
    },

    async cargarFavoritos() {
        try {
            const res = await fetch(`/api/favoritos?idUsuario=${this.usuarioActual.idUsuario}`);
            const data = await res.json();
            this.favoritosIds = new Set(data.map(f => Number(f.idNegocio)));
            const badge = document.getElementById('navFavCount');
            if (badge) badge.textContent = this.favoritosIds.size;
        } catch (e) {}
    },

    async toggleFavorito(idNegocio, recargarModal = false) {
        const numId = Number(idNegocio);
        try {
            if (this.favoritosIds.has(numId)) {
                await fetch(`/api/favoritos/${numId}?idUsuario=${this.usuarioActual.idUsuario}`, { method: 'DELETE' });
                this.favoritosIds.delete(numId);
                this.toast('Eliminado de tus guardados');
            } else {
                await fetch('/api/favoritos', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ idUsuario: this.usuarioActual.idUsuario, idNegocio: numId })
                });
                this.favoritosIds.add(numId);
                this.toast('Cafetería guardada en tu colección');
            }
            const badge = document.getElementById('navFavCount');
            if (badge) badge.textContent = this.favoritosIds.size;
            this.renderFavoritos();
            if (recargarModal) await this.abrirVentanaLugar(numId);
        } catch (e) {}
    },

    renderFavoritos() {
        const container = document.getElementById('gridFavoritosContainer');
        if (!container) return;
        const favs = this.todosLosNegocios.filter(n => this.favoritosIds.has(Number(n.idNegocio)));

        if (favs.length === 0) {
            container.innerHTML = `
                <div class="panel-card" style="grid-column: 1 / -1; text-align:center; padding:42px;">
                    <h3 style="font-size:24px; margin-bottom:8px;">Tu colección está vacía</h3>
                    <p style="color:#6E655E; font-size:13px; margin-bottom:18px;">Explorá el mapa de Formosa Capital y guardá tus cafeterías preferidas.</p>
                    <button class="btn-solid-terracotta" onclick="app.cambiarApartado('mapa')">Ir al Mapa de Formosa</button>
                </div>
            `;
            return;
        }

        container.innerHTML = favs.map(n => `
            <div class="clean-cafe-card">
                <img src="${n.imagenPrincipal}" alt="${n.nombre}" onclick="app.abrirVentanaLugar(${n.idNegocio})" style="cursor:pointer;" />
                <div class="clean-cafe-body">
                    <span class="eyebrow-label">${n.tipo} • ${n.rangoPrecio} ($${Number(n.precioPromedio).toLocaleString('es-AR')})</span>
                    <h3 style="font-size:22px; margin-bottom:6px;">${n.nombre}</h3>
                    <p style="font-size:12px; color:#6E655E; margin-bottom:14px;">${n.direccion}</p>
                    <div style="display:flex; gap:8px;">
                        <button class="btn-solid-dark" style="flex:1;" onclick="app.abrirVentanaLugar(${n.idNegocio})">Ver local</button>
                        <button class="btn-outline-minimal" onclick="app.toggleFavorito(${n.idNegocio}, false)">Quitar</button>
                    </div>
                </div>
            </div>
        `).join('');
    },

    // ========================================================================
    // AUTENTICACIÓN
    // ========================================================================
    abrirModalAuth(tab = 'normal') {
        this.switchAuthTab(tab);
        document.getElementById('modalAuth').style.display = 'flex';
    },

    switchAuthTab(tab) {
        ['Normal', 'Admin', 'Register', 'Recover'].forEach(t => {
            const btn = document.getElementById(`authTab${t}`);
            const pane = document.getElementById(`authPane${t}`);
            const isMatch = t.toLowerCase() === tab.toLowerCase();
            if (btn) btn.classList.toggle('active', isMatch);
            if (pane) pane.style.display = isMatch ? 'block' : 'none';
        });
    },

    async handleRecoverSubmit(event) {
        event.preventDefault();
        const email = document.getElementById('recEmail').value.trim();
        const nuevaPassword = document.getElementById('recPassword').value;
        try {
            const res = await fetch('/api/auth/recuperar', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, nuevaPassword })
            });
            const data = await res.json();
            if (!res.ok) {
                this.toast(data.error || 'No se pudo recuperar la clave');
                return;
            }
            this.toast('Contraseña actualizada con éxito. Ya podés iniciar sesión.');
            document.getElementById('loginNormalEmail').value = email;
            document.getElementById('loginNormalPassword').value = nuevaPassword;
            this.switchAuthTab('normal');
        } catch (e) {
            this.toast('Error al restablecer contraseña');
        }
    },

    rellenarCredenciales(email, password) {
        document.getElementById('loginAdminEmail').value = email;
        document.getElementById('loginAdminPassword').value = password;
        this.toast('Credenciales cargadas');
    },

    async handleLoginSubmit(event, mode) {
        event.preventDefault();
        const email = mode === 'admin'
            ? document.getElementById('loginAdminEmail').value
            : document.getElementById('loginNormalEmail').value;
        const password = mode === 'admin'
            ? document.getElementById('loginAdminPassword').value
            : document.getElementById('loginNormalPassword').value;

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });
            const data = await res.json();
            if (!res.ok) {
                this.toast(data.error || 'Credenciales inválidas');
                return;
            }
            this.establecerSesion(data.usuario, data.token);
            this.cerrarModal('modalAuth');
            this.toast(`Sesión iniciada: ${data.usuario.nombre}`);
            if (data.usuario.tipoUsuario === 'admin' || data.usuario.tipoUsuario === 'propietario') {
                this.cambiarApartado('panel');
            }
        } catch (e) {
            this.toast('Error al iniciar sesión');
        }
    },

    async handleRegisterSubmit(event) {
        event.preventDefault();
        const nombre = document.getElementById('regNombre').value;
        const email = document.getElementById('regEmail').value;
        const password = document.getElementById('regPassword').value;
        const tipoUsuario = document.getElementById('regTipoUsuario').value;

        try {
            const res = await fetch('/api/auth/register', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ nombre, email, password, tipoUsuario })
            });
            const data = await res.json();
            if (!res.ok) {
                this.toast(data.error || 'Error en el registro');
                return;
            }
            this.establecerSesion(data.usuario, data.token);
            this.cerrarModal('modalAuth');
            this.toast(`Cuenta creada: ${data.usuario.nombre}`);
        } catch (e) {
            this.toast('Error al registrar cuenta');
        }
    },

    async loginConGoogle() {
        try {
            const res = await fetch('/api/auth/google', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: 'sofia.google@gmail.com',
                    nombre: 'Sofía Rodríguez'
                })
            });
            const data = await res.json();
            if (res.ok) {
                this.establecerSesion(data.usuario, data.token);
                this.cerrarModal('modalAuth');
                this.toast('Sesión iniciada con Google');
            }
        } catch (e) {}
    },

    establecerSesion(usuario, token) {
        this.usuarioActual = usuario;
        localStorage.setItem('meriendaya_user', JSON.stringify(usuario));
        if (token) localStorage.setItem('meriendaya_token', token);
        this.actualizarUIUsuario();
        this.cargarFavoritos();

        // Si entra como usuario normal, nunca debe quedar en el apartado de Gestión/Panel
        if (usuario.tipoUsuario === 'usuario') {
            const panelTab = document.getElementById('tab-panel');
            if (panelTab && panelTab.classList.contains('active')) {
                this.cambiarApartado('inicio');
            }
        } else {
            this.renderPanelControl();
        }
    },

    actualizarUIUsuario() {
        const u = this.usuarioActual;
        const nameEl = document.getElementById('userName');
        const roleEl = document.getElementById('userRoleBadge');
        const navPanelLabel = document.getElementById('navPanelLabel');
        const mobileNavPanelLabel = document.getElementById('mobileNavPanelLabel');
        const desktopNavPanelBtn = document.getElementById('desktopNavPanelBtn');
        const mobileNavPanelBtn = document.getElementById('mobileNavPanelBtn');

        if (nameEl) nameEl.textContent = u.nombre;
        if (roleEl) {
            roleEl.textContent = u.tipoUsuario === 'admin'
                ? 'Admin'
                : (u.tipoUsuario === 'propietario' ? 'Local' : 'Usuario');
        }

        // Ocultar por completo el apartado de Gestión a los usuarios normales
        const esUsuarioNormal = u.tipoUsuario === 'usuario';
        if (desktopNavPanelBtn) {
            desktopNavPanelBtn.style.display = esUsuarioNormal ? 'none' : 'inline-flex';
        }
        if (mobileNavPanelBtn) {
            mobileNavPanelBtn.style.display = esUsuarioNormal ? 'none' : 'flex';
        }

        const textoPestana = u.tipoUsuario === 'admin' ? 'Panel Admin' : 'Mi Local';
        if (navPanelLabel) navPanelLabel.textContent = textoPestana;
        if (mobileNavPanelLabel) mobileNavPanelLabel.textContent = textoPestana;
    },

    // ========================================================================
    // VISTAS SEPARADAS:
    // A) PORTAL EXCLUSIVO "MI LOCAL" (PARA PROPIETARIO / COMERCIANTE)
    // B) PANEL GENERAL DE ADMINISTRADOR (PARA ADMIN DE LA PLATAFORMA)
    // ========================================================================
    cambiarSubTabPanel(subTab) {
        this.panelSubTabActiva = subTab;
        this.renderPanelControl();
    },

    seleccionarLocalPropietario(idNegocio) {
        this.localPropietarioActivoId = Number(idNegocio);
        this.renderPanelControl();
    },

    async guardarDatosRapidosPropietario(event, idNegocio) {
        event.preventDefault();
        const horario = document.getElementById('propInputHorario').value;
        const precioPromedio = Number(document.getElementById('propInputPrecio').value);
        const promocion = document.getElementById('propInputPromo').value;
        const mensajeLocal = document.getElementById('propInputMensaje').value;
        const mostrarApartadoLocal = document.getElementById('propChkApartado').checked;

        try {
            const res = await fetch(`/api/negocios/${idNegocio}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    horario,
                    precioPromedio,
                    promocion,
                    mensajeLocal,
                    mostrarApartadoLocal
                })
            });
            if (res.ok) {
                this.toast('Datos de tu local actualizados correctamente');
                await this.cargarTodo();
                this.renderPanelControl();
            }
        } catch (e) {
            this.toast('Error al guardar cambios del local');
        }
    },

    async renderPanelControl() {
        const container = document.getElementById('panelContentContainer');
        if (!container) return;

        const rol = this.usuarioActual.tipoUsuario;

        // 1. Si es un Usuario Normal, jamás muestra herramientas de edición ni administración
        if (rol === 'usuario') {
            container.innerHTML = `
                <div class="panel-card" style="text-align:center; padding:48px 24px;">
                    <span class="eyebrow-label">ACCESO RESTRINGIDO</span>
                    <h3 style="font-size:28px; margin-bottom:8px;">Área exclusiva para Comercios y Administradores</h3>
                    <p style="color:#6E655E; font-size:13.5px; max-width:480px; margin:0 auto 20px;">
                        Estás navegando con una cuenta de Usuario de la Comunidad. Para gestionar una cafetería o administrar la plataforma, iniciá sesión con una cuenta de Local o Administrador.
                    </p>
                    <div style="display:flex; justify-content:center; gap:12px;">
                        <button class="btn-outline-minimal" onclick="app.cambiarApartado('mapa')">Volver al Mapa</button>
                        <button class="btn-solid-terracotta" onclick="app.abrirModalAuth('admin')">Ingresar como Local / Admin</button>
                    </div>
                </div>
            `;
            return;
        }

        // 2. VISTA EXCLUSIVA PARA PROPIETARIO DE LOCAL ("MI LOCAL" — PORTAL DE COMERCIANTES)
        if (rol === 'propietario') {
            const misLocales = this.todosLosNegocios.filter(n => Number(n.idUsuario) === Number(this.usuarioActual.idUsuario));
            const listaDisponible = misLocales.length > 0 ? misLocales : this.todosLosNegocios;
            const miLocal = listaDisponible.find(n => Number(n.idNegocio) === Number(this.localPropietarioActivoId)) || listaDisponible[0];

            if (!miLocal) {
                container.innerHTML = `
                    <div class="panel-card" style="text-align:center; padding:42px;">
                        <h3>Aún no tenés una cafetería registrada</h3>
                        <button class="btn-solid-terracotta" style="margin-top:14px;" onclick="app.abrirModalNuevoNegocio()">+ Registrar mi cafetería</button>
                    </div>
                `;
                return;
            }

            this.localPropietarioActivoId = miLocal.idNegocio;
            const prods = miLocal.productos || [];
            const imgs = miLocal.imagenes || [];
            const resenas = miLocal.resenas || [];

            container.innerHTML = `
                <div class="filters-section-head">
                    <div>
                        <span class="eyebrow-label">PORTAL DE COMERCIANTES • GESTIÓN DE MI LOCAL</span>
                        <h2 class="editorial-title">${miLocal.nombre}</h2>
                        <p class="editorial-subtitle">
                            Gestioná los datos oficiales de tu cafetería, actualizá los precios de tu carta, subí fotografías de tu espacio y respondé a tus clientes.
                        </p>
                    </div>
                    <div class="filters-head-actions">
                        <select class="minimal-select" onchange="app.seleccionarLocalPropietario(this.value)" title="Cambiar sucursal o local">
                            ${listaDisponible.map(loc => `
                                <option value="${loc.idNegocio}" ${Number(loc.idNegocio) === Number(miLocal.idNegocio) ? 'selected' : ''}>
                                    Local activo: ${loc.nombre}
                                </option>
                            `).join('')}
                        </select>
                        <button class="btn-outline-minimal" onclick="app.abrirModalEditarNegocio(${miLocal.idNegocio})">
                            Editar ubicación y filtros
                        </button>
                        <button class="btn-solid-dark" onclick="app.abrirVentanaLugar(${miLocal.idNegocio})">
                            Ver cómo lo ve la gente
                        </button>
                    </div>
                </div>

                <!-- Desempeño del Mes de ESTE local (Como en Screen 7 de la Pág. 8 del PDF) -->
                <div class="minimal-metrics-row">
                    <div class="minimal-metric-box">
                        <span>Visitas a tu Perfil (Mes)</span>
                        <strong>${Number(miLocal.visitasMes || 1240).toLocaleString('es-AR')}</strong>
                        <small>+12.4% vs mes anterior</small>
                    </div>
                    <div class="minimal-metric-box">
                        <span>Calificación de tu Local</span>
                        <strong>${miLocal.calificacion} ★</strong>
                        <small>Promedio en Formosa Capital</small>
                    </div>
                    <div class="minimal-metric-box">
                        <span>Opiniones de Clientes</span>
                        <strong>${resenas.length}</strong>
                        <small>${resenas.filter(r => r.respuestaLocal).length} respondidas por vos</small>
                    </div>
                    <div class="minimal-metric-box">
                        <span>Platos en tu Carta</span>
                        <strong>${prods.length}</strong>
                        <small>${miLocal.tieneCartaVirtual ? 'Carta Virtual Activa' : 'Carta Básica'}</small>
                    </div>
                </div>

                <!-- Espacio de trabajo exclusivo del Propietario en 2 columnas -->
                <div class="owner-workspace-grid">
                    <!-- Columna Izquierda: Datos de Mi Local + Galería de Fotos -->
                    <div>
                        <div class="owner-section-card">
                            <h3>Datos Oficiales y Promoción del Día</h3>
                            <span class="owner-section-sub">Actualizá rápidamente lo que ven tus clientes al tocar tu cafetería en el mapa.</span>

                            <form onsubmit="app.guardarDatosRapidosPropietario(event, ${miLocal.idNegocio})">
                                <label class="clean-check" style="margin-bottom:12px;">
                                    <input type="checkbox" id="propChkApartado" ${miLocal.mostrarApartadoLocal ? 'checked' : ''} />
                                    <span><strong>Mostrar Apartado Oficial de mi local en la ventana del mapa</strong></span>
                                </label>

                                <div class="grid-2-cols">
                                    <div>
                                        <label class="field-label">Horario de atención</label>
                                        <input type="text" id="propInputHorario" class="field-input" value="${miLocal.horario}" required />
                                    </div>
                                    <div>
                                        <label class="field-label">Presupuesto promedio ($)</label>
                                        <input type="number" id="propInputPrecio" class="field-input" value="${miLocal.precioPromedio}" required />
                                    </div>
                                </div>

                                <label class="field-label">Mensaje de bienvenida de tu local</label>
                                <textarea id="propInputMensaje" class="field-input" rows="2">${miLocal.mensajeLocal || ''}</textarea>

                                <label class="field-label">Promoción o beneficio activo</label>
                                <input type="text" id="propInputPromo" class="field-input" value="${miLocal.promocion || ''}" placeholder="Ej. 2x1 en Flat White de 16 a 18 hs" />

                                <div style="margin-top:14px; display:flex; justify-content:flex-end;">
                                    <button type="submit" class="btn-solid-terracotta">Guardar datos del local</button>
                                </div>
                            </form>
                        </div>

                        <div class="owner-section-card">
                            <div style="display:flex; justify-content:space-between; align-items:center;">
                                <div>
                                    <h3>Fotografías de Mi Local (${imgs.length})</h3>
                                    <span class="owner-section-sub" style="margin-bottom:0;">Subí o eliminá fotos del espacio físico de tu cafetería.</span>
                                </div>
                                <button class="btn-solid-dark" style="padding:8px 14px; font-size:11px;" onclick="app.promptSubirImagenLocal(${miLocal.idNegocio})">
                                    + Subir foto
                                </button>
                            </div>

                            <div class="owner-gallery-grid">
                                ${imgs.map(img => `
                                    <div class="owner-gallery-item">
                                        <img src="${img.nombre}" alt="${miLocal.nombre}" />
                                        ${imgs.length > 1 ? `<button class="local-photo-del" title="Eliminar fotografía" onclick="app.eliminarImagenLocal(${img.idImagen}, ${miLocal.idNegocio})">×</button>` : ''}
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    </div>

                    <!-- Columna Derecha: Gestor de Carta y Precios + Responder Reseñas -->
                    <div>
                        <div class="owner-section-card">
                            <div style="display:flex; flex-wrap:wrap; justify-content:space-between; align-items:center; gap:10px; margin-bottom:12px;">
                                <div>
                                    <h3>Gestor de Mi Carta y Precios (${prods.length})</h3>
                                    <span class="owner-section-sub" style="margin-bottom:0;">Actualizá precios al instante o agregá nuevas especialidades y comidas estrella.</span>
                                </div>
                                <div style="display:flex; gap:8px;">
                                    ${miLocal.tieneCartaVirtual ? `
                                        <button class="btn-outline-minimal" style="padding:8px 12px; font-size:11px;" onclick="app.abrirCartaVirtual(${miLocal.idNegocio})">
                                            Ver Carta Virtual
                                        </button>
                                    ` : ''}
                                    <button class="btn-solid-terracotta" style="padding:8px 14px; font-size:11px;" onclick="app.promptAgregarProducto(${miLocal.idNegocio})">
                                        + Añadir producto
                                    </button>
                                </div>
                            </div>

                            <div>
                                ${prods.map(p => `
                                    <div class="owner-menu-row">
                                        <div class="owner-menu-left">
                                            <img src="${p.imagen || 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=80'}" alt="${p.nombre}" />
                                            <div>
                                                <strong style="font-size:13.5px; display:block;">${p.nombre}</strong>
                                                <small style="color:#6E655E; font-size:11.5px;">${p.categoria || 'Especialidad'} • <strong style="color:#B08160;">$${Number(p.precio).toLocaleString('es-AR')}</strong></small>
                                            </div>
                                        </div>
                                        <div style="display:flex; gap:6px;">
                                            <button class="btn-outline-minimal" style="padding:5px 10px; font-size:11px;" onclick="app.abrirModalEditarProducto(${p.idProducto}, ${miLocal.idNegocio})">
                                                Editar
                                            </button>
                                            <button class="btn-outline-minimal" style="padding:5px 10px; font-size:11px;" onclick="app.eliminarProductoMenu(${p.idProducto}, ${miLocal.idNegocio})">
                                                Quitar
                                            </button>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                        </div>

                        <div class="owner-section-card">
                            <h3>Reseñas de Clientes en Mi Local (${resenas.length})</h3>
                            <span class="owner-section-sub">Respondé a los comentarios que dejaron los usuarios sobre tu cafetería.</span>

                            <div>
                                ${resenas.map(r => `
                                    <div class="community-review-item">
                                        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                                            <strong style="font-size:13px;">${r.usuarioNombre} • ${r.puntuacion}.0 ★</strong>
                                            <button class="btn-outline-minimal" style="padding:4px 10px; font-size:11px;" onclick="app.responderResenaPrompt(${r.idResena}, ${miLocal.idNegocio})">
                                                ${r.respuestaLocal ? 'Editar respuesta' : 'Responder al cliente'}
                                            </button>
                                        </div>
                                        <p style="font-size:13px; color:#322A25;">"${r.comentario}"</p>
                                        ${r.respuestaLocal ? `
                                            <div class="merchant-reply-note">
                                                <strong>Tu respuesta:</strong> ${r.respuestaLocal}
                                            </div>
                                        ` : ''}
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    </div>
                </div>
            `;
            return;
        }

        // 3. VISTA EXCLUSIVA PARA EL ADMINISTRADOR GENERAL DE LA PLATAFORMA (rol === 'admin')
        let usuarios = [];
        try {
            const resU = await fetch('/api/usuarios');
            usuarios = await resU.json();
        } catch (e) {}

        const todasLasResenas = [];
        let totalVisitas = 0;
        this.todosLosNegocios.forEach(n => {
            totalVisitas += Number(n.visitasMes || 1100);
            (n.resenas || []).forEach(r => {
                todasLasResenas.push({ ...r, negocioNombre: n.nombre, idNegocio: n.idNegocio });
            });
        });

        let contenidoSubTabHtml = '';

        if (this.panelSubTabActiva === 'locales') {
            contenidoSubTabHtml = `
                <div class="panel-card">
                    <h3 style="font-size:22px; margin-bottom:14px;">Aprobación y Administración Global de Establecimientos</h3>
                    <table class="minimal-table">
                        <thead>
                            <tr>
                                <th>Establecimiento &amp; Coordenadas</th>
                                <th>Aprobación (Admin)</th>
                                <th>Carrusel Publicitario</th>
                                <th>Servicio Carta Virtual</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${this.todosLosNegocios.map(n => `
                                <tr>
                                    <td>
                                        <strong>${n.nombre}</strong><br/>
                                        <small style="color:#6E655E;">${n.direccion} • ${n.rangoPrecio} ($${Number(n.precioPromedio).toLocaleString('es-AR')})</small><br/>
                                        <small style="color:#B08160; font-family:monospace;">Lat: ${n.latitud}, Lng: ${n.longitud}</small>
                                    </td>
                                    <td>
                                        <button class="btn-outline-minimal" style="padding:5px 10px; font-size:11px;" onclick="app.toggleAprobarNegocio(${n.idNegocio}, ${!n.aprobado})">
                                            ${n.aprobado !== false ? 'Aprobado' : 'Pendiente (Aprobar)'}
                                        </button>
                                    </td>
                                    <td>
                                        <button class="btn-outline-minimal" style="padding:5px 10px; font-size:11px;" onclick="app.togglePublicidadInicio(${n.idNegocio}, ${!n.destacadoPublicidad})">
                                            ${n.destacadoPublicidad ? 'En Carrusel (Quitar)' : 'Incluir en Carrusel'}
                                        </button>
                                    </td>
                                    <td>
                                        <button class="btn-outline-minimal" style="padding:5px 10px; font-size:11px;" onclick="app.toggleCartaVirtual(${n.idNegocio}, ${!n.tieneCartaVirtual})">
                                            ${n.tieneCartaVirtual ? 'Habilitada' : 'Habilitar Carta'}
                                        </button>
                                    </td>
                                    <td>
                                        <div style="display:flex; gap:6px;">
                                            <button class="btn-outline-minimal" style="padding:5px 10px; font-size:11px;" onclick="app.abrirVentanaLugar(${n.idNegocio})">Ver</button>
                                            <button class="btn-outline-minimal" style="padding:5px 10px; font-size:11px;" onclick="app.abrirModalEditarNegocio(${n.idNegocio})">Editar</button>
                                            <button class="btn-outline-minimal" style="padding:5px 10px; font-size:11px;" onclick="app.eliminarNegocioAdmin(${n.idNegocio})">Eliminar</button>
                                        </div>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        } else if (this.panelSubTabActiva === 'comentarios') {
            contenidoSubTabHtml = `
                <div class="panel-card">
                    <h3 style="font-size:22px; margin-bottom:14px;">Moderación Global de Comentarios (${todasLasResenas.length})</h3>
                    <table class="minimal-table">
                        <thead>
                            <tr>
                                <th>Establecimiento</th>
                                <th>Usuario Autor</th>
                                <th>Calificación</th>
                                <th>Comentario</th>
                                <th>Acción de Moderación</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${todasLasResenas.map(r => `
                                <tr>
                                    <td><strong>${r.negocioNombre}</strong></td>
                                    <td>${r.usuarioNombre}</td>
                                    <td>${r.puntuacion}.0 ★</td>
                                    <td>"${r.comentario}"</td>
                                    <td>
                                        <button class="btn-outline-minimal" style="padding:4px 10px; font-size:11px;" onclick="app.eliminarResenaAdmin(${r.idResena})">
                                            Eliminar comentario
                                        </button>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        } else if (this.panelSubTabActiva === 'usuarios') {
            contenidoSubTabHtml = `
                <div class="panel-card">
                    <h3 style="font-size:22px; margin-bottom:14px;">Administración de Usuarios y Permisos (${usuarios.length})</h3>
                    <table class="minimal-table">
                        <thead>
                            <tr>
                                <th>ID</th>
                                <th>Nombre</th>
                                <th>Correo Electrónico</th>
                                <th>Rol en la Plataforma</th>
                                <th>Acciones</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${usuarios.map(u => `
                                <tr>
                                    <td>#${u.idUsuario}</td>
                                    <td><strong>${u.nombre}</strong></td>
                                    <td>${u.email}</td>
                                    <td>
                                        <select class="minimal-select" style="padding:5px 10px;" onchange="app.cambiarRolUsuarioAdmin(${u.idUsuario}, this.value)">
                                            <option value="usuario" ${u.tipoUsuario === 'usuario' ? 'selected' : ''}>usuario</option>
                                            <option value="propietario" ${u.tipoUsuario === 'propietario' ? 'selected' : ''}>propietario</option>
                                            <option value="admin" ${u.tipoUsuario === 'admin' ? 'selected' : ''}>admin</option>
                                        </select>
                                    </td>
                                    <td>
                                        <button class="btn-outline-minimal" style="padding:4px 10px; font-size:11px;" onclick="app.eliminarUsuarioAdmin(${u.idUsuario})">Eliminar usuario</button>
                                    </td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
            `;
        }

        container.innerHTML = `
            <div class="filters-section-head">
                <div>
                    <span class="eyebrow-label">ADMINISTRACIÓN GENERAL DE LA PLATAFORMA • FORMOSA CAPITAL</span>
                    <h2 class="editorial-title">Panel del Administrador</h2>
                    <p class="editorial-subtitle">
                        Control global de la plataforma: aprobación y baja de establecimientos, gestión del carrusel publicitario, moderación de comentarios y administración de usuarios.
                    </p>
                </div>
                <div class="filters-head-actions">
                    <button class="btn-solid-terracotta" onclick="app.abrirModalNuevoNegocio()">+ Registrar Nuevo Local</button>
                </div>
            </div>

            <div class="minimal-metrics-row">
                <div class="minimal-metric-box">
                    <span>Locales en Plataforma</span>
                    <strong>${this.todosLosNegocios.length}</strong>
                    <small>${this.todosLosNegocios.filter(n => n.destacadoPublicidad).length} en carrusel publicitario</small>
                </div>
                <div class="minimal-metric-box">
                    <span>Cartas Virtuales Activas</span>
                    <strong>${this.todosLosNegocios.filter(n => n.tieneCartaVirtual).length}</strong>
                    <small>Servicio digital Merienda Ya</small>
                </div>
                <div class="minimal-metric-box">
                    <span>Total Comentarios</span>
                    <strong>${todasLasResenas.length}</strong>
                    <small>Moderación activa</small>
                </div>
                <div class="minimal-metric-box">
                    <span>Usuarios Registrados</span>
                    <strong>${usuarios.length}</strong>
                    <small>Comunidad, Locales y Admins</small>
                </div>
            </div>

            <div class="panel-subtabs">
                <button class="panel-subtab-btn ${this.panelSubTabActiva === 'locales' ? 'active' : ''}" onclick="app.cambiarSubTabPanel('locales')">
                    01. Aprobar y Administrar Negocios (${this.todosLosNegocios.length})
                </button>
                <button class="panel-subtab-btn ${this.panelSubTabActiva === 'comentarios' ? 'active' : ''}" onclick="app.cambiarSubTabPanel('comentarios')">
                    02. Eliminar Comentarios (${todasLasResenas.length})
                </button>
                <button class="panel-subtab-btn ${this.panelSubTabActiva === 'usuarios' ? 'active' : ''}" onclick="app.cambiarSubTabPanel('usuarios')">
                    03. Administrar Usuarios (${usuarios.length})
                </button>
            </div>

            ${contenidoSubTabHtml}
        `;
    },

    async toggleAprobarNegocio(idNegocio, aprobado) {
        try {
            const res = await fetch(`/api/negocios/${idNegocio}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ aprobado })
            });
            if (res.ok) {
                this.toast(aprobado ? 'Negocio aprobado por el Administrador' : 'Negocio marcado como pendiente');
                await this.cargarTodo();
                this.renderPanelControl();
            }
        } catch (e) {}
    },

    async cambiarRolUsuarioAdmin(idUsuario, tipoUsuario) {
        try {
            const res = await fetch(`/api/usuarios/${idUsuario}/rol`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ tipoUsuario })
            });
            if (res.ok) {
                this.toast(`Rol del usuario #${idUsuario} actualizado a ${tipoUsuario}`);
                this.renderPanelControl();
            }
        } catch (e) {}
    },

    async eliminarUsuarioAdmin(idUsuario) {
        try {
            const res = await fetch(`/api/usuarios/${idUsuario}`, { method: 'DELETE' });
            if (res.ok) {
                this.toast('Usuario eliminado');
                this.renderPanelControl();
            }
        } catch (e) {}
    },

    // Permite pegar "-26.1835, -58.1705" directamente desde Google Maps y separa Latitud y Longitud
    parsearCoordenadasPegadas(valor) {
        if (!valor || !valor.includes(',')) return;
        const partes = valor.split(',').map(s => s.trim());
        if (partes.length >= 2) {
            const lat = parseFloat(partes[0]);
            const lng = parseFloat(partes[1]);
            if (!isNaN(lat) && !isNaN(lng)) {
                document.getElementById('negLatitud').value = lat;
                document.getElementById('negLongitud').value = lng;
            }
        }
    },

    // Permite cerrar temporalmente el modal y tocar cualquier esquina del mapa de Formosa para capturar sus coordenadas
    elegirPuntoEnMapa() {
        this.pickingCoordsOnMap = true;
        document.getElementById('modalFormNegocio').style.display = 'none';
        this.cambiarApartado('mapa');
        this.toast('Tocá cualquier punto o esquina en el mapa de Formosa para cargar su Latitud y Longitud');
    },

    async togglePublicidadInicio(idNegocio, estado) {
        try {
            const res = await fetch(`/api/negocios/${idNegocio}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ destacadoPublicidad: estado })
            });
            if (res.ok) {
                this.toast(estado ? 'Incluido en el Carrusel Publicitario de Inicio' : 'Retirado del Carrusel Publicitario');
                await this.cargarTodo();
                this.renderPanelControl();
            }
        } catch (e) {}
    },

    abrirModalNuevoNegocio() {
        document.getElementById('formNegocioTitle').textContent = 'Registrar Nueva Cafetería en Formosa';
        document.getElementById('negId').value = '';
        document.getElementById('negNombre').value = '';
        document.getElementById('negDireccion').value = '';
        document.getElementById('negDescripcion').value = '';
        document.getElementById('negPrecioPromedio').value = 5400;
        document.getElementById('negCoordsPaste').value = '';
        document.getElementById('negLatitud').value = FORMOSA_CENTER.lat;
        document.getElementById('negLongitud').value = FORMOSA_CENTER.lng;
        document.getElementById('negImagen').value = 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1200&q=80';
        document.getElementById('negPublicidad').checked = false;
        document.getElementById('negMostrarApartado').checked = true;
        document.getElementById('negCartaVirtual').checked = true;
        document.getElementById('negMensajeLocal').value = 'Bienvenidos a nuestro espacio oficial en Merienda Ya Formosa.';
        document.getElementById('negPromocion').value = '';
        document.getElementById('modalFormNegocio').style.display = 'flex';
    },

    abrirModalEditarNegocio(idNegocio) {
        const neg = this.todosLosNegocios.find(n => Number(n.idNegocio) === Number(idNegocio));
        if (!neg) return;

        document.getElementById('formNegocioTitle').textContent = `Editar: ${neg.nombre}`;
        document.getElementById('negId').value = neg.idNegocio;
        document.getElementById('negNombre').value = neg.nombre;
        document.getElementById('negTipo').value = neg.tipo;
        document.getElementById('negDireccion').value = neg.direccion;
        document.getElementById('negHorario').value = neg.horario;
        document.getElementById('negRangoPrecio').value = neg.rangoPrecio;
        document.getElementById('negPrecioPromedio').value = neg.precioPromedio;
        document.getElementById('negTipoComida').value = neg.tipoComida;
        document.getElementById('negVista').value = neg.vista;
        document.getElementById('negImagen').value = neg.imagenPrincipal;
        document.getElementById('negCoordsPaste').value = `${neg.latitud}, ${neg.longitud}`;
        document.getElementById('negLatitud').value = neg.latitud;
        document.getElementById('negLongitud').value = neg.longitud;
        document.getElementById('negDescripcion').value = neg.descripcion;
        document.getElementById('negWifi').checked = Boolean(neg.tieneWifi);
        document.getElementById('negNinos').checked = Boolean(neg.zonaNinos);
        document.getElementById('negPet').checked = Boolean(neg.petFriendly);
        document.getElementById('negAire').checked = Boolean(neg.aireLibre);
        document.getElementById('negSinTacc').checked = Boolean(neg.sinTacc);
        document.getElementById('negPublicidad').checked = Boolean(neg.destacadoPublicidad);
        document.getElementById('negMostrarApartado').checked = Boolean(neg.mostrarApartadoLocal);
        document.getElementById('negCartaVirtual').checked = Boolean(neg.tieneCartaVirtual);
        document.getElementById('negMensajeLocal').value = neg.mensajeLocal || '';
        document.getElementById('negPromocion').value = neg.promocion || '';

        document.getElementById('modalFormNegocio').style.display = 'flex';
    },

    async guardarNegocioSubmit(event) {
        event.preventDefault();
        const idNegocio = document.getElementById('negId').value;
        const payload = {
            nombre: document.getElementById('negNombre').value,
            tipo: document.getElementById('negTipo').value,
            direccion: document.getElementById('negDireccion').value,
            horario: document.getElementById('negHorario').value,
            rangoPrecio: document.getElementById('negRangoPrecio').value,
            precioPromedio: Number(document.getElementById('negPrecioPromedio').value),
            tipoComida: document.getElementById('negTipoComida').value,
            vista: document.getElementById('negVista').value,
            imagenPrincipal: document.getElementById('negImagen').value,
            latitud: Number(document.getElementById('negLatitud').value),
            longitud: Number(document.getElementById('negLongitud').value),
            descripcion: document.getElementById('negDescripcion').value,
            tieneWifi: document.getElementById('negWifi').checked,
            zonaNinos: document.getElementById('negNinos').checked,
            petFriendly: document.getElementById('negPet').checked,
            aireLibre: document.getElementById('negAire').checked,
            sinTacc: document.getElementById('negSinTacc').checked,
            destacadoPublicidad: document.getElementById('negPublicidad').checked,
            mostrarApartadoLocal: document.getElementById('negMostrarApartado').checked,
            tieneCartaVirtual: document.getElementById('negCartaVirtual').checked,
            mensajeLocal: document.getElementById('negMensajeLocal').value,
            promocion: document.getElementById('negPromocion').value,
            idUsuario: this.usuarioActual.idUsuario
        };

        try {
            const url = idNegocio ? `/api/negocios/${idNegocio}` : '/api/negocios';
            const method = idNegocio ? 'PUT' : 'POST';
            const res = await fetch(url, {
                method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (res.ok) {
                this.cerrarModal('modalFormNegocio');
                this.toast('Datos del establecimiento guardados en Formosa Capital');
                await this.cargarTodo();
                this.renderPanelControl();
            }
        } catch (e) {
            this.toast('Error al guardar establecimiento');
        }
    },

    async eliminarNegocioAdmin(idNegocio) {
        try {
            const res = await fetch(`/api/negocios/${idNegocio}`, { method: 'DELETE' });
            if (res.ok) {
                this.toast('Establecimiento eliminado');
                await this.cargarTodo();
                this.renderPanelControl();
            }
        } catch (e) {}
    },

    cerrarModal(id) {
        const el = document.getElementById(id);
        if (el) el.style.display = 'none';
    },

    cerrarModalSiFondo(event, id) {
        if (event.target && event.target.id === id) {
            this.cerrarModal(id);
        }
    },

    toast(mensaje) {
        const container = document.getElementById('toastContainer');
        if (!container) return;
        const div = document.createElement('div');
        div.className = 'toast-msg';
        div.textContent = mensaje;
        container.appendChild(div);
        setTimeout(() => div.remove(), 3200);
    }
};

window.addEventListener('DOMContentLoaded', () => {
    app.init();
});
