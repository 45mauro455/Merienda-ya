/**
 * Diagrama de Clases (UML) - Bloque 4 (Sección 10 de la Documentación)
 * Implementación de las clases del dominio de Merienda Ya
 */

class Usuario {
    constructor({ idUsuario = null, nombre = '', email = '', password = '', tipoUsuario = 'usuario', avatar = null, verificado = true }) {
        this.idUsuario = idUsuario;
        this.nombre = nombre;
        this.email = email;
        this.password = password;
        this.tipoUsuario = tipoUsuario; // 'usuario' | 'propietario' | 'admin'
        this.avatar = avatar;
        this.verificado = verificado;
    }

    async registrarse(store) {
        return await store.registrarUsuario(this);
    }

    async iniciarSesion(store, plainPassword) {
        return await store.autenticarUsuario(this.email, plainPassword);
    }
}

class Producto {
    constructor({ idProducto = null, nombre = '', descripcion = '', precio = 0, categoria = 'Especialidades', imagen = '', idNegocio = null }) {
        this.idProducto = idProducto;
        this.nombre = nombre;
        this.descripcion = descripcion;
        this.precio = Number(precio);
        this.categoria = categoria;
        this.imagen = imagen;
        this.idNegocio = idNegocio;
    }

    actualizarPrecio(nuevoPrecio) {
        this.precio = Number(nuevoPrecio);
        return this.precio;
    }

    obtenerInformacion() {
        return {
            idProducto: this.idProducto,
            nombre: this.nombre,
            descripcion: this.descripcion,
            precio: this.precio,
            categoria: this.categoria,
            imagen: this.imagen,
            idNegocio: this.idNegocio
        };
    }
}

class Imagen {
    constructor({ idImagen = null, nombre = '', idNegocio = null }) {
        this.idImagen = idImagen;
        this.nombre = nombre;
        this.idNegocio = idNegocio;
    }

    async cargar(store) {
        return await store.agregarImagen(this);
    }

    async eliminar(store) {
        return await store.eliminarImagen(this.idImagen);
    }
}

class Resena {
    constructor({
        idResena = null,
        comentario = '',
        puntuacion = 5,
        fecha = new Date(),
        idUsuario = null,
        idNegocio = null,
        usuarioNombre = '',
        usuarioVerificado = true,
        respuestaLocal = null,
        etiquetasComunidad = ''
    }) {
        this.idResena = idResena;
        this.comentario = comentario;
        this.puntuacion = Math.min(5, Math.max(1, Number(puntuacion)));
        this.fecha = fecha instanceof Date ? fecha.toISOString() : fecha;
        this.idUsuario = idUsuario;
        this.idNegocio = idNegocio;
        this.usuarioNombre = usuarioNombre;
        this.usuarioVerificado = usuarioVerificado;
        this.respuestaLocal = respuestaLocal;
        this.etiquetasComunidad = etiquetasComunidad;
    }

    async crear(store) {
        return await store.crearResena(this);
    }

    async modificar(store, nuevosDatos) {
        Object.assign(this, nuevosDatos);
        return await store.modificarResena(this.idResena, this);
    }

    async eliminar(store) {
        return await store.eliminarResena(this.idResena);
    }
}

class Negocio {
    constructor({
        idNegocio = null,
        nombre = '',
        descripcion = '',
        direccion = '',
        rangoPrecio = '$$',
        precioPromedio = 4500,
        tipo = 'Cafetería',
        tipoComida = 'Cafetería de Especialidad',
        sabores = ['dulce', 'salado'],
        temperaturas = ['caliente', 'frio'],
        preferenciaAlimentaria = ['tradicional'],
        vista = 'Interior Acogedor',
        espacio = 'Ideal para charlar',
        tieneWifi = true,
        enchufesMesa = true,
        ambienteSilencioso = false,
        zonaNinos = false,
        menuInfantil = false,
        petFriendly = true,
        aireLibre = false,
        sinTacc = false,
        horario = '08:00 - 20:30 hs',
        abiertoAhora = true,
        telefono = '',
        instagram = '',
        latitud = -26.1849,
        longitud = -58.1731,
        mostrarApartadoLocal = true,
        tieneCartaVirtual = true,
        mensajeLocal = '',
        promocion = '',
        destacadoPublicidad = false,
        ordenPublicidad = 99,
        subtituloPublicidad = '',
        extractoPublicidad = '',
        aprobado = true,
        visitasMes = 1240,
        idUsuario = 2,
        productos = [],
        imagenes = [],
        resenas = []
    }) {
        this.idNegocio = idNegocio;
        this.nombre = nombre;
        this.descripcion = descripcion;
        this.direccion = direccion;
        this.rangoPrecio = rangoPrecio;
        this.precioPromedio = Number(precioPromedio);
        this.tipo = tipo;
        this.tipoComida = tipoComida;
        this.sabores = Array.isArray(sabores) ? sabores : ['dulce', 'salado'];
        this.temperaturas = Array.isArray(temperaturas) ? temperaturas : ['caliente', 'frio'];
        this.preferenciaAlimentaria = Array.isArray(preferenciaAlimentaria) ? preferenciaAlimentaria : ['tradicional'];
        this.vista = vista;
        this.espacio = espacio;
        this.tieneWifi = Boolean(tieneWifi);
        this.enchufesMesa = Boolean(enchufesMesa);
        this.ambienteSilencioso = Boolean(ambienteSilencioso);
        this.zonaNinos = Boolean(zonaNinos);
        this.menuInfantil = Boolean(menuInfantil);
        this.petFriendly = Boolean(petFriendly);
        this.aireLibre = Boolean(aireLibre);
        this.sinTacc = Boolean(sinTacc);
        this.horario = horario;
        this.abiertoAhora = Boolean(abiertoAhora);
        this.telefono = telefono;
        this.instagram = instagram;
        this.latitud = Number(latitud);
        this.longitud = Number(longitud);
        this.mostrarApartadoLocal = Boolean(mostrarApartadoLocal);
        this.tieneCartaVirtual = Boolean(tieneCartaVirtual);
        this.mensajeLocal = mensajeLocal;
        this.promocion = promocion;
        this.destacadoPublicidad = Boolean(destacadoPublicidad);
        this.ordenPublicidad = Number(ordenPublicidad || 99);
        this.subtituloPublicidad = subtituloPublicidad || tipoComida.toUpperCase();
        this.extractoPublicidad = extractoPublicidad || descripcion;
        this.aprobado = Boolean(aprobado);
        this.visitasMes = Number(visitasMes);
        this.idUsuario = idUsuario;
        this.productos = productos.map(p => (p instanceof Producto ? p : new Producto(p)));
        this.imagenes = imagenes.map(i => (i instanceof Imagen ? i : new Imagen(i)));
        this.resenas = resenas.map(r => (r instanceof Resena ? r : new Resena(r)));
    }

    async registrar(store) {
        return await store.crearNegocio(this);
    }

    async editar(store, nuevosDatos) {
        Object.assign(this, nuevosDatos);
        return await store.actualizarNegocio(this.idNegocio, this);
    }

    calcularCalificacion() {
        if (!this.resenas || this.resenas.length === 0) {
            return 4.7;
        }
        const suma = this.resenas.reduce((acc, r) => acc + Number(r.puntuacion || 0), 0);
        return Number((suma / this.resenas.length).toFixed(1));
    }

    obtenerInformacion() {
        const calificacion = this.calcularCalificacion();
        return {
            idNegocio: this.idNegocio,
            nombre: this.nombre,
            descripcion: this.descripcion,
            direccion: this.direccion,
            rangoPrecio: this.rangoPrecio,
            precioPromedio: this.precioPromedio,
            tipo: this.tipo,
            tipoComida: this.tipoComida,
            sabores: this.sabores,
            temperaturas: this.temperaturas,
            preferenciaAlimentaria: this.preferenciaAlimentaria,
            vista: this.vista,
            espacio: this.espacio,
            tieneWifi: this.tieneWifi,
            enchufesMesa: this.enchufesMesa,
            ambienteSilencioso: this.ambienteSilencioso,
            zonaNinos: this.zonaNinos,
            menuInfantil: this.menuInfantil,
            petFriendly: this.petFriendly,
            aireLibre: this.aireLibre,
            sinTacc: this.sinTacc,
            horario: this.horario,
            abiertoAhora: this.abiertoAhora,
            telefono: this.telefono,
            instagram: this.instagram,
            latitud: this.latitud,
            longitud: this.longitud,
            mostrarApartadoLocal: this.mostrarApartadoLocal,
            tieneCartaVirtual: this.tieneCartaVirtual,
            mensajeLocal: this.mensajeLocal,
            promocion: this.promocion,
            destacadoPublicidad: this.destacadoPublicidad,
            ordenPublicidad: this.ordenPublicidad,
            subtituloPublicidad: this.subtituloPublicidad,
            extractoPublicidad: this.extractoPublicidad,
            aprobado: this.aprobado,
            visitasMes: this.visitasMes,
            idUsuario: this.idUsuario,
            calificacion,
            totalResenas: this.resenas ? this.resenas.length : 0,
            imagenPrincipal: this.imagenes && this.imagenes[0] ? this.imagenes[0].nombre : 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=80',
            imagenes: this.imagenes,
            productos: this.productos.map(p => (p.obtenerInformacion ? p.obtenerInformacion() : p)),
            resenas: this.resenas
        };
    }
}

module.exports = {
    Usuario,
    Negocio,
    Producto,
    Imagen,
    Resena
};
