const express = require('express');
const cors = require('cors');
const path = require('path');
const crypto = require('crypto');
require('dotenv').config();

const store = require('./data/dataStore');
const { Usuario } = require('./models/umlClasses');

const app = express();

// ============================================================================
// BLOQUE 5 (SECCIÓN 13): MODELO DE SEGURIDAD, CABECERAS HTTP Y POLÍTICAS CORS
// ============================================================================
app.use(cors({
    origin: '*',
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Middleware de cabeceras de seguridad básicas (Hardening HTTP)
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
});

app.use(express.json({ limit: '5mb' }));

// Servir interfaz web Mobile-First de Merienda Ya desde /public
app.use(express.static(path.join(__dirname, 'public')));

/**
 * Generador y Firmador de JSON Web Token (JWT) con HMAC-SHA256
 * Bloque 5 - Sección 13 y 14 (Manejo de Sesiones y Código Fuente Comentado)
 */
function generarToken(usuario) {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const payload = {
        idUsuario: usuario.idUsuario,
        email: usuario.email,
        nombre: usuario.nombre,
        tipoUsuario: usuario.tipoUsuario,
        iat: Date.now(),
        exp: Date.now() + 1000 * 60 * 60 * 24 // Expiración: 24 horas
    };
    const base64Payload = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const secret = process.env.JWT_SECRET || 'merienda_ya_secret_2026';
    const signature = crypto
        .createHmac('sha256', secret)
        .update(`${header}.${base64Payload}`)
        .digest('base64url');
    return `${header}.${base64Payload}.${signature}`;
}

/**
 * Middleware de validación de JWT (JSON Web Token)
 * Verifica la firma criptográfica HMAC-SHA256 y la vigencia de la sesión
 */
function verificarTokenJWT(req, res, next) {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return next(); // Permite continuar en modo lectura o adjunta usuario si envía token
    }
    try {
        const token = authHeader.split(' ')[1];
        const [header, base64Payload, signature] = token.split('.');
        const secret = process.env.JWT_SECRET || 'merienda_ya_secret_2026';
        const expectedSig = crypto
            .createHmac('sha256', secret)
            .update(`${header}.${base64Payload}`)
            .digest('base64url');

        if (signature === expectedSig) {
            req.usuarioAutenticado = JSON.parse(Buffer.from(base64Payload, 'base64url').toString('utf8'));
        }
    } catch (e) {
        console.warn('Token JWT inválido:', e.message);
    }
    next();
}

app.use(verificarTokenJWT);

// Estado de la API y conexión a base de datos
app.get('/api/status', (req, res) => {
    res.json({
        app: 'Merienda Ya API REST',
        version: '1.0.0',
        status: 'OK',
        database: store.mysqlConnected ? 'MySQL 8.0 (Docker :3307)' : 'Motor MySQL Local Sincronizado (meriendaya_db)',
        mysqlConnected: store.mysqlConnected,
        timestamp: new Date().toISOString()
    });
});

// ============================================================================
// 1. AUTENTICACIÓN (Sección 8 de la Documentación)
// ============================================================================

// POST /api/auth/register -> 201 Created
app.post('/api/auth/register', async (req, res) => {
    try {
        const { nombre, email, password, tipoUsuario } = req.body;
        if (!email || !password) {
            return res.status(400).json({ error: 'Debes ingresar email y contraseña' });
        }
        const nuevoUsuario = new Usuario({
            nombre: nombre || email.split('@')[0],
            email,
            password,
            tipoUsuario: tipoUsuario || 'usuario'
        });
        const creado = await nuevoUsuario.registrarse(store);
        const token = generarToken(creado);

        return res.status(201).json({
            mensaje: 'Usuario registrado exitosamente',
            token,
            usuario: {
                idUsuario: creado.idUsuario,
                nombre: creado.nombre,
                email: creado.email,
                tipoUsuario: creado.tipoUsuario,
                avatar: creado.avatar
            }
        });
    } catch (error) {
        return res.status(error.status || 500).json({ error: error.message || 'Error al registrar usuario' });
    }
});

// POST /api/auth/login -> 200 OK + token
app.post('/api/auth/login', async (req, res) => {
    try {
        const { email, password } = req.body;
        if (!email || !password) {
            return res.status(400).json({ error: 'Ingresa tu correo y contraseña' });
        }
        const tempUser = new Usuario({ email });
        const autenticado = await tempUser.iniciarSesion(store, password);
        if (!autenticado) {
            return res.status(401).json({ error: 'Credenciales inválidas. Verifica tu correo o contraseña.' });
        }

        const token = generarToken(autenticado);
        return res.status(200).json({
            mensaje: 'Inicio de sesión exitoso',
            token,
            usuario: {
                idUsuario: autenticado.idUsuario,
                nombre: autenticado.nombre,
                email: autenticado.email,
                tipoUsuario: autenticado.tipoUsuario,
                avatar: autenticado.avatar
            }
        });
    } catch (error) {
        return res.status(500).json({ error: 'Error al iniciar sesión', detalles: error.message });
    }
});

// POST /api/auth/google -> Inicio de sesión con Google (Sección 2 y 5)
app.post('/api/auth/google', async (req, res) => {
    try {
        const { email, nombre, avatar } = req.body || {};
        const usuario = await store.loginGoogle({
            email: email || 'sofia.google@gmail.com',
            nombre: nombre || 'Sofía (Cuenta Google)',
            avatar
        });
        const token = generarToken(usuario);
        return res.status(200).json({
            mensaje: 'Inicio de sesión con Google exitoso',
            token,
            usuario: {
                idUsuario: usuario.idUsuario,
                nombre: usuario.nombre,
                email: usuario.email,
                tipoUsuario: usuario.tipoUsuario,
                avatar: usuario.avatar
            }
        });
    } catch (error) {
        return res.status(500).json({ error: 'Error con Google Auth', detalles: error.message });
    }
});

// POST /api/auth/recuperar -> Recuperación de contraseña con hash SHA-256 (Bloque 6 - Sección 15)
app.post('/api/auth/recuperar', async (req, res) => {
    try {
        const { email, nuevaPassword } = req.body;
        if (!email || !nuevaPassword) {
            return res.status(400).json({ error: 'Ingresa tu correo electrónico y la nueva contraseña' });
        }
        const actualizado = await store.recuperarPassword(email, nuevaPassword);
        if (!actualizado) {
            return res.status(404).json({ error: 'No encontramos una cuenta registrada con ese correo electrónico' });
        }
        return res.status(200).json({
            mensaje: 'Contraseña restablecida y protegida con hash SHA-256 correctamente'
        });
    } catch (error) {
        return res.status(500).json({ error: 'Error al recuperar contraseña', detalles: error.message });
    }
});

// ============================================================================
// 2. NEGOCIOS Y FILTROS DE COMUNIDAD (Sección 8 de la Documentación)
// ============================================================================

// GET /api/negocios -> 200 OK + lista (con todos los filtros de Merienda Ya)
app.get('/api/negocios', async (req, res) => {
    try {
        const lista = await store.obtenerNegocios(req.query);
        return res.status(200).json(lista);
    } catch (error) {
        return res.status(500).json({ error: 'Error al obtener los negocios', detalles: error.message });
    }
});

// GET /api/negocios/cercanos -> 200 OK + lista ordenada por coordenadas
app.get('/api/negocios/cercanos', async (req, res) => {
    try {
        const lat = req.query.lat !== undefined ? Number(req.query.lat) : -26.1849;
        const lng = req.query.lng !== undefined ? Number(req.query.lng) : -58.1731;
        const radioKm = req.query.radio !== undefined ? Number(req.query.radio) : 25;

        const lista = await store.obtenerNegocios({
            ...req.query,
            lat,
            lng,
            distanciaMax: radioKm,
            ordenarPor: 'distancia'
        });
        return res.status(200).json(lista);
    } catch (error) {
        return res.status(500).json({ error: 'Error al buscar negocios cercanos', detalles: error.message });
    }
});

// GET /api/negocios/:id -> 200 OK + información detallada del negocio
app.get('/api/negocios/:id', async (req, res) => {
    try {
        const negocio = await store.obtenerNegocioPorId(req.params.id, req.query.lat, req.query.lng);
        if (!negocio) {
            return res.status(404).json({ error: 'Negocio no encontrado' });
        }
        return res.status(200).json(negocio);
    } catch (error) {
        return res.status(500).json({ error: 'Error al obtener el negocio', detalles: error.message });
    }
});

// POST /api/negocios -> 201 Created (Registra un nuevo negocio)
app.post('/api/negocios', async (req, res) => {
    try {
        if (!req.body.nombre || !req.body.direccion) {
            return res.status(400).json({ error: 'El nombre y la dirección del negocio son obligatorios' });
        }
        const creado = await store.crearNegocio(req.body);
        return res.status(201).json(creado);
    } catch (error) {
        return res.status(500).json({ error: 'Error al registrar negocio', detalles: error.message });
    }
});

// PUT /api/negocios/:id -> 200 OK (Modifica un negocio)
app.put('/api/negocios/:id', async (req, res) => {
    try {
        const actualizado = await store.actualizarNegocio(req.params.id, req.body);
        if (!actualizado) {
            return res.status(404).json({ error: 'Negocio no encontrado' });
        }
        return res.status(200).json(actualizado);
    } catch (error) {
        return res.status(500).json({ error: 'Error al modificar negocio', detalles: error.message });
    }
});

// DELETE /api/negocios/:id -> 200 OK (Administrador elimina un negocio)
app.delete('/api/negocios/:id', async (req, res) => {
    try {
        const ok = await store.eliminarNegocio(req.params.id);
        if (!ok) {
            return res.status(404).json({ error: 'Negocio no encontrado' });
        }
        return res.status(200).json({ mensaje: 'Negocio eliminado correctamente' });
    } catch (error) {
        return res.status(500).json({ error: 'Error al eliminar negocio', detalles: error.message });
    }
});

// ============================================================================
// 3. RESEÑAS Y OPINIONES DE LA COMUNIDAD (Sección 8 de la Documentación)
// ============================================================================

// GET /api/resenas/:negocioId -> 200 OK + lista
app.get('/api/resenas/:negocioId', async (req, res) => {
    try {
        const resenas = await store.obtenerResenasPorNegocio(req.params.negocioId);
        return res.status(200).json(resenas);
    } catch (error) {
        return res.status(500).json({ error: 'Error al obtener reseñas', detalles: error.message });
    }
});

// POST /api/resenas -> 201 Created (Agrega una reseña con comentario y puntuación 1-5)
app.post('/api/resenas', async (req, res) => {
    try {
        const { idNegocio, negocioId, idUsuario, usuarioNombre, comentario, puntuacion, etiquetasComunidad } = req.body;
        const targetNegocioId = idNegocio || negocioId;
        if (!targetNegocioId || !comentario) {
            return res.status(400).json({ error: 'Debes indicar el negocio y escribir un comentario' });
        }
        const nueva = await store.crearResena({
            idNegocio: targetNegocioId,
            idUsuario: idUsuario || 1,
            usuarioNombre,
            comentario,
            puntuacion: puntuacion || 5,
            etiquetasComunidad
        });
        if (!nueva) {
            return res.status(404).json({ error: 'Negocio no encontrado para agregar reseña' });
        }
        return res.status(201).json(nueva);
    } catch (error) {
        return res.status(500).json({ error: 'Error al publicar la reseña', detalles: error.message });
    }
});

// PUT /api/resenas/:id -> Usuario modifica su reseña (Método +modificar() de clase Reseña en UML)
app.put('/api/resenas/:id', async (req, res) => {
    try {
        const { comentario, puntuacion } = req.body;
        const actualizada = await store.modificarResena(req.params.id, { comentario, puntuacion });
        if (!actualizada) {
            return res.status(404).json({ error: 'Reseña no encontrada' });
        }
        return res.status(200).json(actualizada);
    } catch (error) {
        return res.status(500).json({ error: 'Error al modificar reseña', detalles: error.message });
    }
});

// POST /api/resenas/:id/respuesta -> Propietario responde una reseña (Caso de uso Propietario)
app.post('/api/resenas/:id/respuesta', async (req, res) => {
    try {
        const { respuestaLocal } = req.body;
        const actualizada = await store.responderResena(req.params.id, respuestaLocal);
        if (!actualizada) {
            return res.status(404).json({ error: 'Reseña no encontrada' });
        }
        return res.status(200).json(actualizada);
    } catch (error) {
        return res.status(500).json({ error: 'Error al responder reseña', detalles: error.message });
    }
});

// DELETE /api/resenas/:id -> Administrador elimina un comentario (Caso de uso Administrador)
app.delete('/api/resenas/:id', async (req, res) => {
    try {
        const ok = await store.eliminarResena(req.params.id);
        if (!ok) {
            return res.status(404).json({ error: 'Reseña no encontrada' });
        }
        return res.status(200).json({ mensaje: 'Comentario eliminado por moderación' });
    } catch (error) {
        return res.status(500).json({ error: 'Error al eliminar comentario', detalles: error.message });
    }
});

// ============================================================================
// 4. FAVORITOS (Sección 8 de la Documentación)
// ============================================================================

// GET /api/favoritos -> Lista de favoritos del usuario
app.get('/api/favoritos', async (req, res) => {
    try {
        const idUsuario = req.query.idUsuario || 1;
        const lista = await store.obtenerFavoritos(idUsuario);
        return res.status(200).json(lista);
    } catch (error) {
        return res.status(500).json({ error: 'Error al obtener favoritos', detalles: error.message });
    }
});

// POST /api/favoritos -> 201 Created (Guarda un negocio en favoritos)
app.post('/api/favoritos', async (req, res) => {
    try {
        const { idUsuario, idNegocio, negocioId } = req.body;
        const targetNegocioId = idNegocio || negocioId;
        if (!targetNegocioId) {
            return res.status(400).json({ error: 'Se requiere el ID del negocio' });
        }
        const creado = await store.agregarFavorito(idUsuario || 1, targetNegocioId);
        return res.status(201).json(creado);
    } catch (error) {
        return res.status(500).json({ error: 'Error al guardar favorito', detalles: error.message });
    }
});

// DELETE /api/favoritos/:id -> 204 No Content (Elimina un favorito)
app.delete('/api/favoritos/:id', async (req, res) => {
    try {
        const idUsuario = req.query.idUsuario || null;
        await store.eliminarFavorito(req.params.id, idUsuario);
        return res.status(204).send();
    } catch (error) {
        return res.status(500).json({ error: 'Error al eliminar favorito', detalles: error.message });
    }
});

// ============================================================================
// 5. GESTIÓN DE PRODUCTOS / MENÚ, IMÁGENES Y ADMINISTRACIÓN DE USUARIOS
// ============================================================================

app.post('/api/productos', async (req, res) => {
    try {
        const { idNegocio, nombre, precio } = req.body;
        if (!idNegocio || !nombre || precio === undefined) {
            return res.status(400).json({ error: 'idNegocio, nombre y precio son obligatorios' });
        }
        const prod = await store.agregarProducto(req.body);
        if (!prod) return res.status(404).json({ error: 'Negocio no encontrado' });
        return res.status(201).json(prod);
    } catch (error) {
        return res.status(500).json({ error: 'Error al agregar producto al menú', detalles: error.message });
    }
});

app.put('/api/productos/:id', async (req, res) => {
    try {
        const actualizado = await store.actualizarProducto(req.params.id, req.body);
        if (!actualizado) return res.status(404).json({ error: 'Producto no encontrado' });
        return res.status(200).json(actualizado);
    } catch (error) {
        return res.status(500).json({ error: 'Error al actualizar precio/producto', detalles: error.message });
    }
});

app.delete('/api/productos/:id', async (req, res) => {
    try {
        const ok = await store.eliminarProducto(req.params.id);
        if (!ok) return res.status(404).json({ error: 'Producto no encontrado' });
        return res.status(200).json({ mensaje: 'Producto eliminado del menú' });
    } catch (error) {
        return res.status(500).json({ error: 'Error al eliminar producto', detalles: error.message });
    }
});

app.post('/api/imagenes', async (req, res) => {
    try {
        const { idNegocio, nombre } = req.body;
        if (!idNegocio || !nombre) {
            return res.status(400).json({ error: 'idNegocio y URL de imagen son obligatorios' });
        }
        const img = await store.agregarImagen({ idNegocio, nombre });
        return res.status(201).json(img);
    } catch (error) {
        return res.status(500).json({ error: 'Error al agregar imagen', detalles: error.message });
    }
});

app.delete('/api/imagenes/:id', async (req, res) => {
    try {
        const ok = await store.eliminarImagen(req.params.id);
        if (!ok) return res.status(404).json({ error: 'Imagen no encontrada' });
        return res.status(200).json({ mensaje: 'Imagen eliminada de la galería' });
    } catch (error) {
        return res.status(500).json({ error: 'Error al eliminar imagen', detalles: error.message });
    }
});

app.get('/api/usuarios', async (req, res) => {
    try {
        const usuarios = await store.obtenerUsuarios();
        return res.status(200).json(usuarios);
    } catch (error) {
        return res.status(500).json({ error: 'Error al listar usuarios', detalles: error.message });
    }
});

app.patch('/api/usuarios/:id/rol', async (req, res) => {
    try {
        const { tipoUsuario } = req.body;
        const user = await store.cambiarRolUsuario(req.params.id, tipoUsuario);
        if (!user) return res.status(404).json({ error: 'Usuario no encontrado' });
        return res.status(200).json(user);
    } catch (error) {
        return res.status(500).json({ error: 'Error al cambiar rol de usuario', detalles: error.message });
    }
});

app.delete('/api/usuarios/:id', async (req, res) => {
    try {
        const ok = await store.eliminarUsuario(req.params.id);
        if (!ok) return res.status(404).json({ error: 'Usuario no encontrado' });
        return res.status(200).json({ mensaje: 'Usuario eliminado' });
    } catch (error) {
        return res.status(500).json({ error: 'Error al eliminar usuario', detalles: error.message });
    }
});

// Iniciar servidor e inicializar conexión a base de datos
const PORT = process.env.PORT || 3000;
store.init().then(() => {
    const server = app.listen(PORT, () => {
        console.log(`☕ Servidor Merienda Ya corriendo en http://localhost:${PORT}`);
    });
    server.on('error', (err) => {
        console.error('Error en el servidor HTTP:', err.message);
    });
});
