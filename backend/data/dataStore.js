const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const mysql = require('mysql2/promise');
const { Usuario, Negocio, Producto, Imagen, Resena } = require('../models/umlClasses');
const { initialUsers, initialNegocios, initialFavoritos } = require('./seedData');

const LOCAL_DB_FILE = path.join(__dirname, 'meriendaya_local_db.json');

// Función criptográfica SHA-256 para proteger contraseñas en la Base de Datos (Bloque 5 - Sección 13)
function hashPasswordSHA256(plainText) {
    return crypto.createHash('sha256').update(String(plainText)).digest('hex');
}

class DataStore {
    constructor() {
        this.pool = null;
        this.mysqlConnected = false;
        this.state = {
            usuarios: [],
            negocios: [],
            favoritos: []
        };
    }

    async init() {
        // 1. Cargar o inicializar estado local JSON
        this.loadLocalState();

        // 2.conectar a MySQL (Docker puerto 3307) y sincronizar tablas
        try {
            const tempConn = await mysql.createConnection({
                host: process.env.DB_HOST || 'localhost',
                user: process.env.DB_USER || 'root',
                password: process.env.DB_PASSWORD || 'rootpassword',
                port: Number(process.env.DB_PORT || 3307),
                connectTimeout: 2500
            });
            const dbName = process.env.DB_NAME || 'meriendaya_db';
            await tempConn.query(`CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
            await tempConn.end();

            this.pool = mysql.createPool({
                host: process.env.DB_HOST || 'localhost',
                user: process.env.DB_USER || 'root',
                password: process.env.DB_PASSWORD || 'rootpassword',
                database: dbName,
                port: Number(process.env.DB_PORT || 3307),
                waitForConnections: true,
                connectionLimit: 10,
                queueLimit: 0
            });

            await this.ensureMySQLSchema();
            await this.seedMySQLIfEmpty();
            this.mysqlConnected = true;
            console.log('✅ Conectado a MySQL (Docker) - Base de datos:', dbName);
        } catch (err) {
            this.mysqlConnected = false;
            console.log('ℹ️ MySQL Docker no detectado en este instante. Usando motor persistente local sincronizado con esquema MySQL (meriendaya_local_db.json).');
        }
    }

    loadLocalState() {
        if (fs.existsSync(LOCAL_DB_FILE)) {
            try {
                const raw = fs.readFileSync(LOCAL_DB_FILE, 'utf8');
                const parsed = JSON.parse(raw);
                // Verificar que tenga los datos de Formosa Capital (-26.x) y el campo tieneCartaVirtual
                if (
                    parsed &&
                    Array.isArray(parsed.negocios) &&
                    parsed.negocios.length > 0 &&
                    parsed.negocios[0].tieneCartaVirtual !== undefined &&
                    Number(parsed.negocios[0].latitud) > -28
                ) {
                    this.state = parsed;
                    return;
                }
            } catch (e) {
                console.warn('Recreando base local:', e.message);
            }
        }
        this.state = {
            usuarios: JSON.parse(JSON.stringify(initialUsers)),
            negocios: JSON.parse(JSON.stringify(initialNegocios)),
            favoritos: JSON.parse(JSON.stringify(initialFavoritos))
        };
        this.saveLocalState();
    }

    saveLocalState() {
        try {
            fs.writeFileSync(LOCAL_DB_FILE, JSON.stringify(this.state, null, 2), 'utf8');
        } catch (e) {
            console.error('Error guardando estado local:', e.message);
        }
    }

    async ensureMySQLSchema() {
        const initSqlPath = path.join(__dirname, '..', '..', 'database', 'init.sql');
        if (!fs.existsSync(initSqlPath)) return;
        const sqlContent = fs.readFileSync(initSqlPath, 'utf8');
        const statements = sqlContent
            .split(';')
            .map(s => s.trim())
            .filter(s => s.length > 0 && !s.toUpperCase().startsWith('CREATE DATABASE') && !s.toUpperCase().startsWith('USE '));

        for (const stmt of statements) {
            await this.pool.query(stmt);
        }
    }

    async seedMySQLIfEmpty() {
        const [users] = await this.pool.query('SELECT COUNT(*) AS total FROM Usuarios');
        if (users[0].total > 0) {
            return;
        }
        for (const u of this.state.usuarios) {
            await this.pool.query(
                `INSERT INTO Usuarios (Id_Usuario, nombre, email, password, tipo_usuario, avatar, verificado)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [u.idUsuario, u.nombre, u.email, u.password, u.tipoUsuario, u.avatar, u.verificado ? 1 : 0]
            );
        }
        for (const n of this.state.negocios) {
            await this.pool.query(
                `INSERT INTO Negocios (
                    Id_Negocio, nombre, Descripcion, direccion, rango_precio, precio_promedio, Tipo,
                    tipo_comida, vista, espacio, tiene_wifi, zona_ninos, pet_friendly, aire_libre, sin_tacc,
                    horario, abierto_ahora, telefono, instagram, latitud, longitud,
                    mostrar_apartado_local, mensaje_local, promocion, aprobado, visitas_mes, Id_Usuario
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    n.idNegocio, n.nombre, n.descripcion, n.direccion, n.rangoPrecio, n.precioPromedio, n.tipo,
                    n.tipoComida, n.vista, n.espacio, n.tieneWifi ? 1 : 0, n.zonaNinos ? 1 : 0,
                    n.petFriendly ? 1 : 0, n.aireLibre ? 1 : 0, n.sinTacc ? 1 : 0,
                    n.horario, n.abiertoAhora ? 1 : 0, n.telefono, n.instagram, n.latitud, n.longitud,
                    n.mostrarApartadoLocal ? 1 : 0, n.mensajeLocal, n.promocion, n.aprobado ? 1 : 0,
                    n.visitasMes || 1000, n.idUsuario
                ]
            );
            for (const img of (n.imagenes || [])) {
                await this.pool.query(
                    `INSERT INTO Imagenes (Id_Imagenes, nombre, Id_Negocios) VALUES (?, ?, ?)`,
                    [img.idImagen, img.nombre, n.idNegocio]
                );
            }
            for (const prod of (n.productos || [])) {
                await this.pool.query(
                    `INSERT INTO Productos (Id_Productos, nombre, descripcion, precio, categoria, imagen, Id_Negocios)
                     VALUES (?, ?, ?, ?, ?, ?, ?)`,
                    [prod.idProducto, prod.nombre, prod.descripcion || '', prod.precio, prod.categoria || 'Especialidades', prod.imagen || '', n.idNegocio]
                );
            }
            for (const res of (n.resenas || [])) {
                await this.pool.query(
                    `INSERT INTO Resenas (Id_Resena, comentario, puntuacion, Fecha, respuesta_local, etiquetas_comunidad, Id_Usuario, Id_Negocio)
                     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        res.idResena,
                        res.comentario,
                        res.puntuacion,
                        new Date(res.fecha),
                        res.respuestaLocal,
                        res.etiquetasComunidad || '',
                        res.idUsuario,
                        n.idNegocio
                    ]
                );
            }
        }
        for (const f of this.state.favoritos) {
            await this.pool.query(
                `INSERT IGNORE INTO Favoritos (Id_Favorito, Id_Usuario, Id_Negocio) VALUES (?, ?, ?)`,
                [f.idFavorito, f.idUsuario, f.idNegocio]
            );
        }
    }

    // ========================================================================
    // USUARIOS Y AUTENTICACIÓN
    // ========================================================================
    async registrarUsuario(usuarioObj) {
        const emailLower = String(usuarioObj.email || '').trim().toLowerCase();
        const existente = this.state.usuarios.find(u => u.email.toLowerCase() === emailLower);
        if (existente) {
            const err = new Error('El correo electrónico ya está registrado');
            err.status = 409;
            throw err;
        }

        const nextId = this.state.usuarios.reduce((max, u) => Math.max(max, u.idUsuario), 0) + 1;
        const passwordHasheada = hashPasswordSHA256(usuarioObj.password);
        const nuevo = {
            idUsuario: nextId,
            nombre: usuarioObj.nombre || emailLower.split('@')[0],
            email: emailLower,
            password: passwordHasheada,
            tipoUsuario: usuarioObj.tipoUsuario || 'usuario',
            avatar: usuarioObj.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(usuarioObj.nombre || 'U')}&background=c89b7b&color=fff`,
            verificado: true
        };

        this.state.usuarios.push(nuevo);
        this.saveLocalState();

        if (this.mysqlConnected) {
            try {
                await this.pool.query(
                    `INSERT INTO Usuarios (Id_Usuario, nombre, email, password, tipo_usuario, avatar, verificado)
                     VALUES (?, ?, ?, ?, ?, ?, 1)`,
                    [nuevo.idUsuario, nuevo.nombre, nuevo.email, nuevo.password, nuevo.tipoUsuario, nuevo.avatar]
                );
            } catch (e) {
                console.warn('Sync MySQL registrarUsuario:', e.message);
            }
        }

        return new Usuario(nuevo);
    }

    async autenticarUsuario(email, password) {
        const emailLower = String(email || '').trim().toLowerCase();
        const hashedInput = hashPasswordSHA256(password);
        const user = this.state.usuarios.find(
            u => u.email.toLowerCase() === emailLower &&
                (String(u.password) === hashedInput || String(u.password) === String(password))
        );
        if (!user) return null;
        return new Usuario(user);
    }

    async recuperarPassword(email, nuevaPassword) {
        const emailLower = String(email || '').trim().toLowerCase();
        const user = this.state.usuarios.find(u => u.email.toLowerCase() === emailLower);
        if (!user) return null;
        user.password = hashPasswordSHA256(nuevaPassword);
        this.saveLocalState();

        if (this.mysqlConnected) {
            try {
                await this.pool.query('UPDATE Usuarios SET password = ? WHERE Id_Usuario = ?', [user.password, user.idUsuario]);
            } catch (e) {
                console.warn('Sync MySQL recuperarPassword:', e.message);
            }
        }
        return new Usuario(user);
    }

    async loginGoogle({ email, nombre, avatar }) {
        const emailLower = String(email || 'comunidad.google@meriendaya.com').trim().toLowerCase();
        let user = this.state.usuarios.find(u => u.email.toLowerCase() === emailLower);
        if (!user) {
            const creado = await this.registrarUsuario({
                nombre: nombre || 'Usuario Google',
                email: emailLower,
                password: 'google_oauth_token',
                tipoUsuario: 'usuario',
                avatar: avatar || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80'
            });
            return creado;
        }
        return new Usuario(user);
    }

    async obtenerUsuarios() {
        return this.state.usuarios.map(u => {
            const { password, ...safe } = u;
            return safe;
        });
    }

    async cambiarRolUsuario(idUsuario, nuevoRol) {
        const user = this.state.usuarios.find(u => Number(u.idUsuario) === Number(idUsuario));
        if (!user) return null;
        user.tipoUsuario = nuevoRol;
        this.saveLocalState();

        if (this.mysqlConnected) {
            try {
                await this.pool.query('UPDATE Usuarios SET tipo_usuario = ? WHERE Id_Usuario = ?', [nuevoRol, idUsuario]);
            } catch (e) {
                console.warn('Sync MySQL cambiarRolUsuario:', e.message);
            }
        }
        const { password, ...safe } = user;
        return safe;
    }

    async eliminarUsuario(idUsuario) {
        const idx = this.state.usuarios.findIndex(u => Number(u.idUsuario) === Number(idUsuario));
        if (idx === -1) return false;
        this.state.usuarios.splice(idx, 1);
        this.saveLocalState();

        if (this.mysqlConnected) {
            try {
                await this.pool.query('DELETE FROM Usuarios WHERE Id_Usuario = ?', [idUsuario]);
            } catch (e) {
                console.warn('Sync MySQL eliminarUsuario:', e.message);
            }
        }
        return true;
    }

    // ========================================================================
    // NEGOCIOS, FILTROS Y CERCANÍA
    // ========================================================================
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
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        return Number((R * c).toFixed(2));
    }

    async obtenerNegocios(filtros = {}) {
        const {
            q,
            tipo,
            rangoPrecio,
            presupuestoMin,
            presupuestoMax,
            tipoComida,
            sabor,
            temperatura,
            preferencia,
            vista,
            espacio,
            tieneWifi,
            enchufesMesa,
            ambienteSilencioso,
            zonaNinos,
            menuInfantil,
            petFriendly,
            aireLibre,
            sinTacc,
            calificacionMin,
            lat,
            lng,
            distanciaMax,
            incluirNoAprobados,
            ordenarPor
        } = filtros;

        const refLat = lat !== undefined && lat !== '' ? Number(lat) : -26.1849;
        const refLng = lng !== undefined && lng !== '' ? Number(lng) : -58.1731;

        let lista = this.state.negocios.map(raw => {
            const negocioInstance = new Negocio(raw);
            const info = negocioInstance.obtenerInformacion();
            info.distanciaKm = this.calcularDistanciaKm(refLat, refLng, info.latitud, info.longitud);
            return info;
        });

        if (!incluirNoAprobados) {
            lista = lista.filter(n => n.aprobado !== false);
        }

        if (q && String(q).trim() !== '') {
            const term = String(q).trim().toLowerCase();
            lista = lista.filter(n =>
                n.nombre.toLowerCase().includes(term) ||
                n.descripcion.toLowerCase().includes(term) ||
                n.direccion.toLowerCase().includes(term) ||
                n.tipoComida.toLowerCase().includes(term) ||
                n.vista.toLowerCase().includes(term) ||
                n.espacio.toLowerCase().includes(term) ||
                (n.productos && n.productos.some(p => p.nombre.toLowerCase().includes(term)))
            );
        }

        if (tipo && tipo !== 'Todos') {
            lista = lista.filter(n => n.tipo.toLowerCase() === String(tipo).toLowerCase());
        }

        if (rangoPrecio && rangoPrecio !== 'Todos') {
            lista = lista.filter(n => n.rangoPrecio === rangoPrecio);
        }

        if (presupuestoMin && Number(presupuestoMin) > 0) {
            lista = lista.filter(n => n.precioPromedio >= Number(presupuestoMin));
        }

        if (presupuestoMax && Number(presupuestoMax) > 0) {
            lista = lista.filter(n => n.precioPromedio <= Number(presupuestoMax));
        }

        if (tipoComida && tipoComida !== 'Todos') {
            lista = lista.filter(n => n.tipoComida.toLowerCase().includes(String(tipoComida).toLowerCase()));
        }

        if (sabor && sabor !== 'todos') {
            lista = lista.filter(n => Array.isArray(n.sabores) && n.sabores.includes(String(sabor).toLowerCase()));
        }

        if (temperatura && temperatura !== 'todas') {
            lista = lista.filter(n => Array.isArray(n.temperaturas) && n.temperaturas.includes(String(temperatura).toLowerCase()));
        }

        if (preferencia && preferencia !== 'todas') {
            if (preferencia === 'sintacc') {
                lista = lista.filter(n => n.sinTacc === true || (Array.isArray(n.preferenciaAlimentaria) && n.preferenciaAlimentaria.includes('sintacc')));
            } else {
                lista = lista.filter(n => Array.isArray(n.preferenciaAlimentaria) && n.preferenciaAlimentaria.includes(String(preferencia).toLowerCase()));
            }
        }

        if (vista && vista !== 'Todas') {
            lista = lista.filter(n => n.vista.toLowerCase().includes(String(vista).toLowerCase()));
        }

        if (espacio && espacio !== 'Todos') {
            lista = lista.filter(n => n.espacio.toLowerCase().includes(String(espacio).toLowerCase()));
        }

        if (tieneWifi === 'true' || tieneWifi === true || tieneWifi === '1') {
            lista = lista.filter(n => n.tieneWifi === true);
        }

        if (enchufesMesa === 'true' || enchufesMesa === true || enchufesMesa === '1') {
            lista = lista.filter(n => n.enchufesMesa === true);
        }

        if (ambienteSilencioso === 'true' || ambienteSilencioso === true || ambienteSilencioso === '1') {
            lista = lista.filter(n => n.ambienteSilencioso === true);
        }

        if (zonaNinos === 'true' || zonaNinos === true || zonaNinos === '1') {
            lista = lista.filter(n => n.zonaNinos === true);
        }

        if (menuInfantil === 'true' || menuInfantil === true || menuInfantil === '1') {
            lista = lista.filter(n => n.menuInfantil === true);
        }

        if (petFriendly === 'true' || petFriendly === true || petFriendly === '1') {
            lista = lista.filter(n => n.petFriendly === true);
        }

        if (aireLibre === 'true' || aireLibre === true || aireLibre === '1') {
            lista = lista.filter(n => n.aireLibre === true);
        }

        if (sinTacc === 'true' || sinTacc === true || sinTacc === '1') {
            lista = lista.filter(n => n.sinTacc === true);
        }

        if (calificacionMin && Number(calificacionMin) > 0) {
            lista = lista.filter(n => n.calificacion >= Number(calificacionMin));
        }

        if (distanciaMax && Number(distanciaMax) > 0) {
            lista = lista.filter(n => n.distanciaKm <= Number(distanciaMax));
        }

        if (ordenarPor === 'precio_asc') {
            lista.sort((a, b) => a.precioPromedio - b.precioPromedio);
        } else if (ordenarPor === 'calificacion') {
            lista.sort((a, b) => b.calificacion - a.calificacion);
        } else if (ordenarPor === 'distancia') {
            lista.sort((a, b) => a.distanciaKm - b.distanciaKm);
        } else {
            lista.sort((a, b) => b.calificacion - a.calificacion);
        }

        return lista;
    }

    async obtenerNegocioPorId(idNegocio, refLat = -34.5950, refLng = -58.4150) {
        const raw = this.state.negocios.find(n => Number(n.idNegocio) === Number(idNegocio));
        if (!raw) return null;
        const negocioInstance = new Negocio(raw);
        const info = negocioInstance.obtenerInformacion();
        info.distanciaKm = this.calcularDistanciaKm(refLat, refLng, info.latitud, info.longitud);
        return info;
    }

    async crearNegocio(datos) {
        const nextId = this.state.negocios.reduce((max, n) => Math.max(max, n.idNegocio), 0) + 1;
        const imagenInicial = datos.imagenPrincipal || 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1000&q=80';

        const nuevoRaw = {
            idNegocio: nextId,
            nombre: datos.nombre || 'Nuevo Local de Merienda',
            descripcion: datos.descripcion || 'Cafetería y pastelería artesanal recomendada por la comunidad.',
            direccion: datos.direccion || 'Av. Santa Fe 2500, CABA',
            rangoPrecio: datos.rangoPrecio || '$$',
            precioPromedio: Number(datos.precioPromedio || 4800),
            tipo: datos.tipo || 'Cafetería',
            tipoComida: datos.tipoComida || 'Cafetería de Especialidad',
            vista: datos.vista || 'Interior Acogedor / Vintage',
            espacio: datos.espacio || 'Cowork & Estudio',
            tieneWifi: datos.tieneWifi !== undefined ? Boolean(datos.tieneWifi) : true,
            zonaNinos: datos.zonaNinos !== undefined ? Boolean(datos.zonaNinos) : false,
            petFriendly: datos.petFriendly !== undefined ? Boolean(datos.petFriendly) : true,
            aireLibre: datos.aireLibre !== undefined ? Boolean(datos.aireLibre) : false,
            sinTacc: datos.sinTacc !== undefined ? Boolean(datos.sinTacc) : false,
            horario: datos.horario || '08:00 - 20:30 hs',
            abiertoAhora: datos.abiertoAhora !== undefined ? Boolean(datos.abiertoAhora) : true,
            telefono: datos.telefono || '+54 11 4500-0000',
            instagram: datos.instagram || '@meriendaya',
            latitud: Number(datos.latitud || -26.1849),
            longitud: Number(datos.longitud || -58.1731),
            mostrarApartadoLocal: datos.mostrarApartadoLocal !== undefined ? Boolean(datos.mostrarApartadoLocal) : true,
            tieneCartaVirtual: datos.tieneCartaVirtual !== undefined ? Boolean(datos.tieneCartaVirtual) : false,
            mensajeLocal: datos.mensajeLocal || '¡Bienvenidos a nuestro espacio oficial en Merienda Ya!',
            promocion: datos.promocion || '',
            aprobado: datos.aprobado !== undefined ? Boolean(datos.aprobado) : true,
            visitasMes: 100,
            idUsuario: Number(datos.idUsuario || 2),
            imagenes: Array.isArray(datos.imagenes) && datos.imagenes.length > 0
                ? datos.imagenes
                : [{ idImagen: Date.now(), nombre: imagenInicial, idNegocio: nextId }],
            productos: Array.isArray(datos.productos) ? datos.productos : [],
            resenas: []
        };

        this.state.negocios.push(nuevoRaw);
        this.saveLocalState();

        if (this.mysqlConnected) {
            try {
                await this.pool.query(
                    `INSERT INTO Negocios (
                        Id_Negocio, nombre, Descripcion, direccion, rango_precio, precio_promedio, Tipo,
                        tipo_comida, vista, espacio, tiene_wifi, zona_ninos, pet_friendly, aire_libre, sin_tacc,
                        horario, abierto_ahora, telefono, instagram, latitud, longitud,
                        mostrar_apartado_local, mensaje_local, promocion, aprobado, visitas_mes, Id_Usuario
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        nuevoRaw.idNegocio, nuevoRaw.nombre, nuevoRaw.descripcion, nuevoRaw.direccion,
                        nuevoRaw.rangoPrecio, nuevoRaw.precioPromedio, nuevoRaw.tipo, nuevoRaw.tipoComida,
                        nuevoRaw.vista, nuevoRaw.espacio, nuevoRaw.tieneWifi ? 1 : 0, nuevoRaw.zonaNinos ? 1 : 0,
                        nuevoRaw.petFriendly ? 1 : 0, nuevoRaw.aireLibre ? 1 : 0, nuevoRaw.sinTacc ? 1 : 0,
                        nuevoRaw.horario, nuevoRaw.abiertoAhora ? 1 : 0, nuevoRaw.telefono, nuevoRaw.instagram,
                        nuevoRaw.latitud, nuevoRaw.longitud, nuevoRaw.mostrarApartadoLocal ? 1 : 0,
                        nuevoRaw.mensajeLocal, nuevoRaw.promocion, nuevoRaw.aprobado ? 1 : 0,
                        nuevoRaw.visitasMes, nuevoRaw.idUsuario
                    ]
                );
                for (const img of nuevoRaw.imagenes) {
                    await this.pool.query(`INSERT INTO Imagenes (nombre, Id_Negocios) VALUES (?, ?)`, [img.nombre, nuevoRaw.idNegocio]);
                }
            } catch (e) {
                console.warn('Sync MySQL crearNegocio:', e.message);
            }
        }

        return new Negocio(nuevoRaw).obtenerInformacion();
    }

    async actualizarNegocio(idNegocio, datos) {
        const raw = this.state.negocios.find(n => Number(n.idNegocio) === Number(idNegocio));
        if (!raw) return null;

        const campos = [
            'nombre', 'descripcion', 'direccion', 'rangoPrecio', 'precioPromedio',
            'tipo', 'tipoComida', 'sabores', 'temperaturas', 'preferenciaAlimentaria',
            'vista', 'espacio', 'tieneWifi', 'enchufesMesa', 'ambienteSilencioso',
            'zonaNinos', 'menuInfantil', 'petFriendly', 'aireLibre', 'sinTacc',
            'horario', 'abiertoAhora', 'telefono', 'instagram', 'latitud', 'longitud',
            'mostrarApartadoLocal', 'tieneCartaVirtual', 'mensajeLocal', 'promocion', 'destacadoPublicidad',
            'ordenPublicidad', 'subtituloPublicidad', 'extractoPublicidad', 'aprobado'
        ];

        for (const campo of campos) {
            if (datos[campo] !== undefined) {
                if (['precioPromedio', 'latitud', 'longitud', 'ordenPublicidad'].includes(campo)) {
                    raw[campo] = Number(datos[campo]);
                } else if (['tieneWifi', 'enchufesMesa', 'ambienteSilencioso', 'zonaNinos', 'menuInfantil', 'petFriendly', 'aireLibre', 'sinTacc', 'abiertoAhora', 'mostrarApartadoLocal', 'tieneCartaVirtual', 'destacadoPublicidad', 'aprobado'].includes(campo)) {
                    raw[campo] = Boolean(datos[campo]);
                } else {
                    raw[campo] = datos[campo];
                }
            }
        }

        if (datos.imagenPrincipal) {
            if (!raw.imagenes || raw.imagenes.length === 0) {
                raw.imagenes = [{ idImagen: Date.now(), nombre: datos.imagenPrincipal, idNegocio: raw.idNegocio }];
            } else {
                raw.imagenes[0].nombre = datos.imagenPrincipal;
            }
        }

        this.saveLocalState();

        if (this.mysqlConnected) {
            try {
                await this.pool.query(
                    `UPDATE Negocios SET
                        nombre = ?, Descripcion = ?, direccion = ?, rango_precio = ?, precio_promedio = ?,
                        Tipo = ?, tipo_comida = ?, vista = ?, espacio = ?, tiene_wifi = ?, zona_ninos = ?,
                        pet_friendly = ?, aire_libre = ?, sin_tacc = ?, horario = ?, abierto_ahora = ?,
                        telefono = ?, instagram = ?, latitud = ?, longitud = ?, mostrar_apartado_local = ?,
                        mensaje_local = ?, promocion = ?, aprobado = ?
                     WHERE Id_Negocio = ?`,
                    [
                        raw.nombre, raw.descripcion, raw.direccion, raw.rangoPrecio, raw.precioPromedio,
                        raw.tipo, raw.tipoComida, raw.vista, raw.espacio, raw.tieneWifi ? 1 : 0, raw.zonaNinos ? 1 : 0,
                        raw.petFriendly ? 1 : 0, raw.aireLibre ? 1 : 0, raw.sinTacc ? 1 : 0, raw.horario, raw.abiertoAhora ? 1 : 0,
                        raw.telefono, raw.instagram, raw.latitud, raw.longitud, raw.mostrarApartadoLocal ? 1 : 0,
                        raw.mensajeLocal, raw.promocion, raw.aprobado ? 1 : 0, raw.idNegocio
                    ]
                );
            } catch (e) {
                console.warn('Sync MySQL actualizarNegocio:', e.message);
            }
        }

        return new Negocio(raw).obtenerInformacion();
    }

    async eliminarNegocio(idNegocio) {
        const idx = this.state.negocios.findIndex(n => Number(n.idNegocio) === Number(idNegocio));
        if (idx === -1) return false;
        this.state.negocios.splice(idx, 1);
        this.state.favoritos = this.state.favoritos.filter(f => Number(f.idNegocio) !== Number(idNegocio));
        this.saveLocalState();

        if (this.mysqlConnected) {
            try {
                await this.pool.query('DELETE FROM Negocios WHERE Id_Negocio = ?', [idNegocio]);
            } catch (e) {
                console.warn('Sync MySQL eliminarNegocio:', e.message);
            }
        }
        return true;
    }

    // ========================================================================
    // PRODUCTOS (MENÚ DEL LOCAL - Tabla Productos DER)
    // ========================================================================
    async agregarProducto(datos) {
        const negocio = this.state.negocios.find(n => Number(n.idNegocio) === Number(datos.idNegocio));
        if (!negocio) return null;

        let maxProdId = 0;
        this.state.negocios.forEach(n => {
            (n.productos || []).forEach(p => {
                if (p.idProducto > maxProdId) maxProdId = p.idProducto;
            });
        });

        const nuevoProd = new Producto({
            idProducto: maxProdId + 1,
            nombre: datos.nombre,
            descripcion: datos.descripcion || '',
            precio: Number(datos.precio || 0),
            categoria: datos.categoria || 'Especialidades',
            imagen: datos.imagen || 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=400&q=80',
            idNegocio: Number(datos.idNegocio)
        }).obtenerInformacion();

        negocio.productos = negocio.productos || [];
        negocio.productos.push(nuevoProd);
        this.saveLocalState();

        if (this.mysqlConnected) {
            try {
                await this.pool.query(
                    `INSERT INTO Productos (Id_Productos, nombre, descripcion, precio, categoria, imagen, Id_Negocios)
                     VALUES (?, ?, ?, ?, ?, ?, ?)`,
                    [nuevoProd.idProducto, nuevoProd.nombre, nuevoProd.descripcion, nuevoProd.precio, nuevoProd.categoria, nuevoProd.imagen, nuevoProd.idNegocio]
                );
            } catch (e) {
                console.warn('Sync MySQL agregarProducto:', e.message);
            }
        }

        return nuevoProd;
    }

    async actualizarProducto(idProducto, datos) {
        for (const n of this.state.negocios) {
            const prod = (n.productos || []).find(p => Number(p.idProducto) === Number(idProducto));
            if (prod) {
                const inst = new Producto(prod);
                if (datos.precio !== undefined) {
                    inst.actualizarPrecio(datos.precio);
                    prod.precio = inst.precio;
                }
                if (datos.nombre !== undefined) prod.nombre = datos.nombre;
                if (datos.descripcion !== undefined) prod.descripcion = datos.descripcion;
                if (datos.categoria !== undefined) prod.categoria = datos.categoria;
                if (datos.imagen !== undefined && datos.imagen !== '') prod.imagen = datos.imagen;
                this.saveLocalState();

                if (this.mysqlConnected) {
                    try {
                        await this.pool.query(
                            'UPDATE Productos SET nombre = ?, descripcion = ?, precio = ?, categoria = ?, imagen = ? WHERE Id_Productos = ?',
                            [prod.nombre, prod.descripcion || '', prod.precio, prod.categoria || 'Especialidades', prod.imagen || '', idProducto]
                        );
                    } catch (e) {
                        console.warn('Sync MySQL actualizarProducto:', e.message);
                    }
                }
                return prod;
            }
        }
        return null;
    }

    async eliminarProducto(idProducto) {
        for (const n of this.state.negocios) {
            const idx = (n.productos || []).findIndex(p => Number(p.idProducto) === Number(idProducto));
            if (idx !== -1) {
                n.productos.splice(idx, 1);
                this.saveLocalState();
                if (this.mysqlConnected) {
                    try {
                        await this.pool.query('DELETE FROM Productos WHERE Id_Productos = ?', [idProducto]);
                    } catch (e) {
                        console.warn('Sync MySQL eliminarProducto:', e.message);
                    }
                }
                return true;
            }
        }
        return false;
    }

    // ========================================================================
    // IMÁGENES (Tabla Imagenes DER)
    // ========================================================================
    async agregarImagen(imagenObj) {
        const negocio = this.state.negocios.find(n => Number(n.idNegocio) === Number(imagenObj.idNegocio));
        if (!negocio) return null;
        const nuevaImg = {
            idImagen: Date.now(),
            nombre: imagenObj.nombre,
            idNegocio: Number(imagenObj.idNegocio)
        };
        negocio.imagenes = negocio.imagenes || [];
        negocio.imagenes.push(nuevaImg);
        this.saveLocalState();

        if (this.mysqlConnected) {
            try {
                await this.pool.query(`INSERT INTO Imagenes (nombre, Id_Negocios) VALUES (?, ?)`, [nuevaImg.nombre, nuevaImg.idNegocio]);
            } catch (e) {
                console.warn('Sync MySQL agregarImagen:', e.message);
            }
        }
        return nuevaImg;
    }

    async eliminarImagen(idImagen) {
        for (const n of this.state.negocios) {
            const idx = (n.imagenes || []).findIndex(img => Number(img.idImagen) === Number(idImagen));
            if (idx !== -1) {
                n.imagenes.splice(idx, 1);
                this.saveLocalState();
                if (this.mysqlConnected) {
                    try {
                        await this.pool.query('DELETE FROM Imagenes WHERE Id_Imagenes = ?', [idImagen]);
                    } catch (e) {
                        console.warn('Sync MySQL eliminarImagen:', e.message);
                    }
                }
                return true;
            }
        }
        return false;
    }

    // ========================================================================
    // RESEÑAS DE LA COMUNIDAD (Tabla Reseñas DER)
    // ========================================================================
    async obtenerResenasPorNegocio(idNegocio) {
        const negocio = this.state.negocios.find(n => Number(n.idNegocio) === Number(idNegocio));
        if (!negocio) return [];
        return [...(negocio.resenas || [])].sort((a, b) => new Date(b.fecha) - new Date(a.fecha));
    }

    async crearResena(datos) {
        const negocio = this.state.negocios.find(n => Number(n.idNegocio) === Number(datos.idNegocio));
        if (!negocio) return null;

        let maxId = 0;
        this.state.negocios.forEach(n => {
            (n.resenas || []).forEach(r => {
                if (r.idResena > maxId) maxId = r.idResena;
            });
        });

        const user = this.state.usuarios.find(u => Number(u.idUsuario) === Number(datos.idUsuario));
        const resenaObj = new Resena({
            idResena: maxId + 1,
            comentario: datos.comentario,
            puntuacion: Number(datos.puntuacion || 5),
            fecha: new Date().toISOString(),
            idUsuario: Number(datos.idUsuario || 1),
            idNegocio: Number(datos.idNegocio),
            usuarioNombre: datos.usuarioNombre || (user ? user.nombre : 'Miembro de la Comunidad'),
            usuarioVerificado: true,
            respuestaLocal: null,
            etiquetasComunidad: datos.etiquetasComunidad || ''
        });

        negocio.resenas = negocio.resenas || [];
        negocio.resenas.unshift(resenaObj);
        this.saveLocalState();

        if (this.mysqlConnected) {
            try {
                await this.pool.query(
                    `INSERT INTO Resenas (Id_Resena, comentario, puntuacion, Fecha, etiquetas_comunidad, Id_Usuario, Id_Negocio)
                     VALUES (?, ?, ?, NOW(), ?, ?, ?)`,
                    [resenaObj.idResena, resenaObj.comentario, resenaObj.puntuacion, resenaObj.etiquetasComunidad, resenaObj.idUsuario, resenaObj.idNegocio]
                );
            } catch (e) {
                console.warn('Sync MySQL crearResena:', e.message);
            }
        }

        return resenaObj;
    }

    async modificarResena(idResena, datos) {
        for (const n of this.state.negocios) {
            const res = (n.resenas || []).find(r => Number(r.idResena) === Number(idResena));
            if (res) {
                if (datos.comentario !== undefined) res.comentario = datos.comentario;
                if (datos.puntuacion !== undefined) res.puntuacion = Math.min(5, Math.max(1, Number(datos.puntuacion)));
                this.saveLocalState();
                if (this.mysqlConnected) {
                    try {
                        await this.pool.query(
                            'UPDATE Resenas SET comentario = ?, puntuacion = ? WHERE Id_Resena = ?',
                            [res.comentario, res.puntuacion, idResena]
                        );
                    } catch (e) {
                        console.warn('Sync MySQL modificarResena:', e.message);
                    }
                }
                return res;
            }
        }
        return null;
    }

    async responderResena(idResena, respuestaLocal) {
        for (const n of this.state.negocios) {
            const res = (n.resenas || []).find(r => Number(r.idResena) === Number(idResena));
            if (res) {
                res.respuestaLocal = respuestaLocal;
                this.saveLocalState();
                if (this.mysqlConnected) {
                    try {
                        await this.pool.query('UPDATE Resenas SET respuesta_local = ? WHERE Id_Resena = ?', [respuestaLocal, idResena]);
                    } catch (e) {
                        console.warn('Sync MySQL responderResena:', e.message);
                    }
                }
                return res;
            }
        }
        return null;
    }

    async eliminarResena(idResena) {
        for (const n of this.state.negocios) {
            const idx = (n.resenas || []).findIndex(r => Number(r.idResena) === Number(idResena));
            if (idx !== -1) {
                n.resenas.splice(idx, 1);
                this.saveLocalState();
                if (this.mysqlConnected) {
                    try {
                        await this.pool.query('DELETE FROM Resenas WHERE Id_Resena = ?', [idResena]);
                    } catch (e) {
                        console.warn('Sync MySQL eliminarResena:', e.message);
                    }
                }
                return true;
            }
        }
        return false;
    }

    // ========================================================================
    // FAVORITOS (Endpoints POST /api/favoritos y DELETE /api/favoritos/{id})
    // ========================================================================
    async obtenerFavoritos(idUsuario = 1) {
        const favs = this.state.favoritos.filter(f => Number(f.idUsuario) === Number(idUsuario));
        return favs.map(f => {
            const neg = this.state.negocios.find(n => Number(n.idNegocio) === Number(f.idNegocio));
            return {
                idFavorito: f.idFavorito,
                idUsuario: f.idUsuario,
                idNegocio: f.idNegocio,
                negocio: neg ? new Negocio(neg).obtenerInformacion() : null
            };
        }).filter(f => f.negocio !== null);
    }

    async agregarFavorito(idUsuario, idNegocio) {
        const existente = this.state.favoritos.find(
            f => Number(f.idUsuario) === Number(idUsuario) && Number(f.idNegocio) === Number(idNegocio)
        );
        if (existente) return existente;

        const nextId = this.state.favoritos.reduce((max, f) => Math.max(max, f.idFavorito), 0) + 1;
        const nuevo = {
            idFavorito: nextId,
            idUsuario: Number(idUsuario),
            idNegocio: Number(idNegocio)
        };
        this.state.favoritos.push(nuevo);
        this.saveLocalState();

        if (this.mysqlConnected) {
            try {
                await this.pool.query(
                    'INSERT IGNORE INTO Favoritos (Id_Favorito, Id_Usuario, Id_Negocio) VALUES (?, ?, ?)',
                    [nuevo.idFavorito, nuevo.idUsuario, nuevo.idNegocio]
                );
            } catch (e) {
                console.warn('Sync MySQL agregarFavorito:', e.message);
            }
        }
        return nuevo;
    }

    async eliminarFavorito(idFavoritoOrNegocio, idUsuario = null) {
        const idx = this.state.favoritos.findIndex(f => {
            if (Number(f.idFavorito) === Number(idFavoritoOrNegocio)) return true;
            if (idUsuario && Number(f.idUsuario) === Number(idUsuario) && Number(f.idNegocio) === Number(idFavoritoOrNegocio)) return true;
            if (!idUsuario && Number(f.idNegocio) === Number(idFavoritoOrNegocio)) return true;
            return false;
        });
        if (idx === -1) return false;
        const eliminado = this.state.favoritos[idx];
        this.state.favoritos.splice(idx, 1);
        this.saveLocalState();

        if (this.mysqlConnected) {
            try {
                await this.pool.query('DELETE FROM Favoritos WHERE Id_Favorito = ? OR Id_Negocio = ?', [eliminado.idFavorito, idFavoritoOrNegocio]);
            } catch (e) {
                console.warn('Sync MySQL eliminarFavorito:', e.message);
            }
        }
        return true;
    }
}

module.exports = new DataStore();

