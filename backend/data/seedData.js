/**
 * Datos iniciales (Seed) para Merienda Ya — Ubicados en FORMOSA CAPITAL, Argentina
 * Centro de referencia: Plaza San Martín / Av. 25 de Mayo (-26.1849, -58.1731)
 * Incluye:
 * - imagenes: Galería de fotos reales del espacio/local
 * - comidasEstrella: Galería breve de platos reales estrella para llamar la atención en Inicio
 * - tieneCartaVirtual y cartaVirtualUrl: Servicio de Carta Virtual Interactiva (monetizable por Merienda Ya)
 */

const initialUsers = [
    {
        idUsuario: 1,
        nombre: 'Sofía Rodríguez',
        email: 'usuario@meriendaya.com',
        password: '123456',
        tipoUsuario: 'usuario',
        avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
        verificado: true
    },
    {
        idUsuario: 2,
        nombre: 'Carlos Gómez',
        email: 'local@meriendaya.com',
        password: '123456',
        tipoUsuario: 'propietario',
        avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
        verificado: true
    },
    {
        idUsuario: 3,
        nombre: 'Administrador General',
        email: 'admin@meriendaya.com',
        password: 'admin123',
        tipoUsuario: 'admin',
        avatar: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80',
        verificado: true
    },
    {
        idUsuario: 4,
        nombre: 'Mateo Morales',
        email: 'mateo@gmail.com',
        password: '123456',
        tipoUsuario: 'usuario',
        avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
        verificado: true
    },
    {
        idUsuario: 5,
        nombre: 'Valentina Paz',
        email: 'valen@gmail.com',
        password: '123456',
        tipoUsuario: 'usuario',
        avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=200&q=80',
        verificado: true
    }
];

const initialNegocios = [
    {
        idNegocio: 1,
        nombre: 'Café El Solar',
        descripcion: 'Cafetería de especialidad sobre el boulevard de la Av. 25 de Mayo con patio interno arbolado y pastelería artesanal recién horneada.',
        direccion: 'Av. 25 de Mayo 450, Centro, Formosa Capital',
        rangoPrecio: '$$',
        precioPromedio: 5200,
        tipo: 'Cafetería',
        tipoComida: 'Cafetería de Especialidad',
        sabores: ['dulce', 'salado'],
        temperaturas: ['caliente', 'frio'],
        preferenciaAlimentaria: ['tradicional', 'sintacc'],
        vista: 'Jardín / Patio Arbolado',
        espacio: 'Cowork & Estudio',
        tieneWifi: true,
        enchufesMesa: true,
        ambienteSilencioso: true,
        zonaNinos: false,
        menuInfantil: false,
        petFriendly: true,
        aireLibre: true,
        sinTacc: true,
        horario: '08:00 - 22:00 hs',
        abiertoAhora: true,
        telefono: '+54 370 442-1190',
        instagram: '@cafe.elsolar.fsa',
        latitud: -26.1835,
        longitud: -58.1705,
        mostrarApartadoLocal: true,
        tieneCartaVirtual: true,
        mensajeLocal: 'Espacio diseñado para disfrutar café de origen trazable en pleno centro de Formosa. Conectividad WiFi de fibra óptica, enchufes en cada mesa y patio climatizado.',
        promocion: '2x1 en Flat White y Roll de Canela de lunes a viernes de 16:30 a 18:30 hs',
        destacadoPublicidad: true,
        ordenPublicidad: 1,
        subtituloPublicidad: 'TOSTADORES DE ESPECIALIDAD • AV. 25 DE MAYO',
        extractoPublicidad: 'Granos seleccionados de origen único, pastelería de manteca francesa y un patio arbolado en el corazón de Formosa Capital.',
        aprobado: true,
        visitasMes: 1480,
        idUsuario: 2,
        // 3 fotos reales del espacio físico del local
        imagenes: [
            { idImagen: 101, nombre: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=1200&q=85', idNegocio: 1 },
            { idImagen: 102, nombre: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=900&q=80', idNegocio: 1 },
            { idImagen: 103, nombre: 'https://images.unsplash.com/photo-1521017432531-fbd92d768814?auto=format&fit=crop&w=900&q=80', idNegocio: 1 }
        ],
        productos: [
            { idProducto: 1, nombre: 'Flat White de Especialidad', descripcion: 'Doble ristretto de grano colombiano con microespuma sedosa.', precio: 3600, categoria: 'Cafetería Caliente', imagen: 'https://images.unsplash.com/photo-1541167760496-1628856ab772?auto=format&fit=crop&w=500&q=80', idNegocio: 1 },
            { idProducto: 2, nombre: 'Panini Caprese en Ciabatta', descripcion: 'Pesto artesanal, tomates confitados, mozzarella fior di latte y albahaca.', precio: 6900, categoria: 'Salados & Brunch', imagen: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=500&q=80', idNegocio: 1 },
            { idProducto: 3, nombre: 'Cheesecake de Maracuyá y Mango', descripcion: 'Base crocante, crema de queso horneada y pulpa natural de maracuyá.', precio: 5400, categoria: 'Pastelería & Dulces', imagen: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=500&q=80', idNegocio: 1 },
            { idProducto: 4, nombre: 'Cold Brew Tonic con Naranja', descripcion: 'Extracción en frío por 18 horas con agua tónica botánica y piel cítrica.', precio: 4400, categoria: 'Bebidas Frías', imagen: 'https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=500&q=80', idNegocio: 1 },
            { idProducto: 5, nombre: 'Cinnamon Roll con Frosting', descripcion: 'Rol de canela tibio glaseado con crema de queso.', precio: 4200, categoria: 'Pastelería & Dulces', imagen: 'https://images.unsplash.com/photo-1509365465985-25d11c17e812?auto=format&fit=crop&w=500&q=80', idNegocio: 1 },
            { idProducto: 6, nombre: 'Avocado Toast en Masa Madre', descripcion: 'Tostón de pan de campo, palta cremosa, huevos poché y semillas.', precio: 6400, categoria: 'Salados & Brunch', imagen: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=500&q=80', idNegocio: 1 }
        ],
        resenas: [
            {
                idResena: 1,
                comentario: 'El panini caprese es excelente y el flat white sale a la temperatura justa. Mi cafetería favorita en la 25 de Mayo.',
                puntuacion: 5,
                fecha: '2026-11-16T17:30:00.000Z',
                idUsuario: 1,
                idNegocio: 1,
                usuarioNombre: 'Sofía Rodríguez',
                usuarioVerificado: true,
                respuestaLocal: 'Muchas gracias Sofía. Te esperamos nuevamente en el patio para probar el nuevo lote de café frío.',
                etiquetasComunidad: 'Excelente WiFi • Café de especialidad • Patio fresco'
            },
            {
                idResena: 2,
                comentario: 'Muy buen ambiente para ir con la notebook a trabajar en el centro de Formosa. Tiene enchufes en todas las mesas.',
                puntuacion: 5,
                fecha: '2026-11-12T15:10:00.000Z',
                idUsuario: 4,
                idNegocio: 1,
                usuarioNombre: 'Mateo Morales',
                usuarioVerificado: true,
                respuestaLocal: null,
                etiquetasComunidad: 'Ideal para trabajar • Enchufes en mesa'
            }
        ]
    },
    {
        idNegocio: 2,
        nombre: 'Mirador del Río Tea & Brunch',
        descripcion: 'Terraza panorámica en el Paseo Costanera Vuelta Fermosa frente al Río Paraguay, con brunch para compartir, licuados fríos y zona de juegos para niños.',
        direccion: 'Paseo Costanera Vuelta Fermosa, Formosa Capital',
        rangoPrecio: '$$$',
        precioPromedio: 9200,
        tipo: 'Restaurante',
        tipoComida: 'Brunch & Salados',
        sabores: ['dulce', 'salado'],
        temperaturas: ['caliente', 'frio'],
        preferenciaAlimentaria: ['tradicional', 'sintacc', 'vegano'],
        vista: 'Vista al Río / Lago',
        espacio: 'Familiar con Patio',
        tieneWifi: true,
        enchufesMesa: false,
        ambienteSilencioso: false,
        zonaNinos: true,
        menuInfantil: true,
        petFriendly: true,
        aireLibre: true,
        sinTacc: true,
        horario: '09:00 - 22:30 hs',
        abiertoAhora: true,
        telefono: '+54 370 443-2300',
        instagram: '@miradordelrio.fsa',
        latitud: -26.1812,
        longitud: -58.1638,
        mostrarApartadoLocal: true,
        tieneCartaVirtual: true,
        mensajeLocal: 'Disfrutá la brisa del Río Paraguay en nuestra terraza de la Costanera. Contamos con sector infantil seguro a la vista de las mesas.',
        promocion: 'Brunch Costanera para 2 personas con 15% de descuento de martes a jueves',
        destacadoPublicidad: true,
        ordenPublicidad: 2,
        subtituloPublicidad: 'COSTANERA VUELTA FERMOSA • VISTA AL RÍO PARAGUAY',
        extractoPublicidad: 'Atardeceres frente al río, mesas al aire libre, waffles tibios, jugos naturales fríos y espacio recreativo para niños.',
        aprobado: true,
        visitasMes: 2150,
        idUsuario: 2,
        imagenes: [
            { idImagen: 201, nombre: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1200&q=85', idNegocio: 2 },
            { idImagen: 202, nombre: 'https://images.unsplash.com/photo-1533777857889-4be7c70b33f7?auto=format&fit=crop&w=900&q=80', idNegocio: 2 },
            { idImagen: 203, nombre: 'https://images.unsplash.com/photo-1466978913421-dad2ebd01d17?auto=format&fit=crop&w=900&q=80', idNegocio: 2 }
        ],
        productos: [
            { idProducto: 7, nombre: 'Torre de Merienda Costanera (Para 2)', descripcion: '2 infusiones o iced coffees, 2 exprimidos, tostón de palta, chipá relleno y mini cheesecake.', precio: 18500, categoria: 'Salados & Brunch', imagen: 'https://images.unsplash.com/photo-1504754524776-8f4f37790ca0?auto=format&fit=crop&w=500&q=80', idNegocio: 2 },
            { idProducto: 8, nombre: 'Waffles Belgas con Frutos Rojos', descripcion: 'Waffle tibio con crema chantilly, frutillas frescas, arándanos y miel.', precio: 7200, categoria: 'Pastelería & Dulces', imagen: 'https://images.unsplash.com/photo-1562376552-0d160a2f238d?auto=format&fit=crop&w=500&q=80', idNegocio: 2 },
            { idProducto: 9, nombre: 'Frappé Helado de Dulce de Leche', descripcion: 'Café espresso batido con hielo, dulce de leche artesanal y crema.', precio: 4900, categoria: 'Bebidas Frías', imagen: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?auto=format&fit=crop&w=500&q=80', idNegocio: 2 },
            { idProducto: 10, nombre: 'Menú Merienda Kids', descripcion: 'Chocolatada o jugo natural, 2 medialunas con jamón y queso y cookie con chips.', precio: 5300, categoria: 'Sin TACC / Infantil', imagen: 'https://images.unsplash.com/photo-1558961363-fa8fdf82db35?auto=format&fit=crop&w=500&q=80', idNegocio: 2 }
        ],
        resenas: [
            {
                idResena: 3,
                comentario: 'La vista al río en la Costanera de Formosa al atardecer es hermosa. Fuimos con los chicos y la zona de juegos es súper cómoda.',
                puntuacion: 5,
                fecha: '2026-11-15T18:45:00.000Z',
                idUsuario: 5,
                idNegocio: 2,
                usuarioNombre: 'Valentina Paz',
                usuarioVerificado: true,
                respuestaLocal: 'Gracias por visitarnos Valentina. Los atardeceres frente al Río Paraguay son únicos.',
                etiquetasComunidad: 'Vista al Río • Zona de niños cuidada • Ideal tardes cálidas'
            }
        ]
    },
    {
        idNegocio: 4,
        nombre: 'Botánica Rooftop & Patisserie',
        descripcion: 'Terraza jardín en altura con pastelería francesa de autor, croissants de pistacho, tortas húmedas y blends de té frío y caliente.',
        direccion: 'Av. Napoleón Uriburu 180, Formosa Capital',
        rangoPrecio: '$$$',
        precioPromedio: 8400,
        tipo: 'Pastelería',
        tipoComida: 'Pastelería & Tortas',
        sabores: ['dulce'],
        temperaturas: ['caliente', 'frio'],
        preferenciaAlimentaria: ['tradicional', 'sintacc'],
        vista: 'Terraza / Rooftop',
        espacio: 'Romántico / Citas',
        tieneWifi: true,
        enchufesMesa: false,
        ambienteSilencioso: true,
        zonaNinos: false,
        menuInfantil: false,
        petFriendly: false,
        aireLibre: true,
        sinTacc: true,
        horario: '09:30 - 22:00 hs',
        abiertoAhora: true,
        telefono: '+54 370 445-7788',
        instagram: '@botanica.rooftop.fsa',
        latitud: -26.1895,
        longitud: -58.1690,
        mostrarApartadoLocal: true,
        tieneCartaVirtual: true,
        mensajeLocal: 'Terraza climatizada y salón botánico. Elaboramos nuestra pastelería con manteca y chocolate belga todos los días.',
        promocion: 'Degustación de 3 mini tortas de autor + 2 infusiones frías o calientes a precio promocional',
        destacadoPublicidad: true,
        ordenPublicidad: 3,
        subtituloPublicidad: 'ALTA PASTELERÍA & TERRAZA JARDÍN EN FORMOSA',
        extractoPublicidad: 'Laminados artesanales de pistacho, tortas de chocolate belga y una terraza rodeada de vegetación.',
        aprobado: true,
        visitasMes: 1730,
        idUsuario: 2,
        imagenes: [
            { idImagen: 401, nombre: 'https://images.unsplash.com/photo-1559925393-8be0ec4767c8?auto=format&fit=crop&w=1200&q=85', idNegocio: 4 },
            { idImagen: 402, nombre: 'https://images.unsplash.com/photo-1445116572660-236099ec97a0?auto=format&fit=crop&w=900&q=80', idNegocio: 4 },
            { idImagen: 403, nombre: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?auto=format&fit=crop&w=900&q=80', idNegocio: 4 }
        ],
        productos: [
            { idProducto: 11, nombre: 'Marquise de Cacao 70% (Sin TACC)', descripcion: 'Base húmeda de chocolate intenso, dulce de leche repostero, crema y frutos rojos.', precio: 6800, categoria: 'Pastelería & Dulces', imagen: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=500&q=80', idNegocio: 4 },
            { idProducto: 12, nombre: 'Croissant Relleno de Pistacho', descripcion: 'Laminado francés crocante relleno de crema pastelera de pistacho tostado.', precio: 5800, categoria: 'Pastelería & Dulces', imagen: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=500&q=80', idNegocio: 4 },
            { idProducto: 13, nombre: 'Iced Matcha Latte con Vainilla', descripcion: 'Té verde matcha ceremonial japonés batido con leche fría y vainilla.', precio: 4600, categoria: 'Bebidas Frías', imagen: 'https://images.unsplash.com/photo-1536256263959-770b48d82b0a?auto=format&fit=crop&w=500&q=80', idNegocio: 4 },
            { idProducto: 14, nombre: 'Tetera en Hebras Earl Grey', descripcion: 'Blend de té negro aromático con bergamota cítrica.', precio: 4300, categoria: 'Cafetería Caliente', imagen: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=500&q=80', idNegocio: 4 }
        ],
        resenas: [
            {
                idResena: 6,
                comentario: 'El croissant de pistacho y la torta marquise son increíbles. Sin dudas la pastelería más linda de Formosa.',
                puntuacion: 5,
                fecha: '2026-11-17T19:00:00.000Z',
                idUsuario: 5,
                idNegocio: 4,
                usuarioNombre: 'Valentina Paz',
                usuarioVerificado: true,
                respuestaLocal: 'Muchas gracias Valentina. Te esperamos pronto en la terraza.',
                etiquetasComunidad: 'Terraza hermosa • Pastelería de autor • Ideal para citas'
            }
        ]
    },
    {
        idNegocio: 3,
        nombre: 'La Medialuna de Abuela',
        descripcion: 'Panadería tradicional a pasos de la Plaza San Martín, famosa por sus medialunas de manteca tibias, chipá casero y precios económicos.',
        direccion: 'España 640 (esq. Moreno), Centro, Formosa Capital',
        rangoPrecio: '$',
        precioPromedio: 3100,
        tipo: 'Pastelería',
        tipoComida: 'Panadería Artesanal',
        sabores: ['dulce', 'salado'],
        temperaturas: ['caliente'],
        preferenciaAlimentaria: ['tradicional'],
        vista: 'Balcón & Vereda',
        espacio: 'Grupos & Amigos',
        tieneWifi: true,
        enchufesMesa: false,
        ambienteSilencioso: false,
        zonaNinos: false,
        menuInfantil: false,
        petFriendly: true,
        aireLibre: true,
        sinTacc: false,
        horario: '06:30 - 21:00 hs',
        abiertoAhora: true,
        telefono: '+54 370 442-9012',
        instagram: '@medialunadeabuela.fsa',
        latitud: -26.1818,
        longitud: -58.1755,
        mostrarApartadoLocal: true,
        // Ejemplo de local que aún NO contrató la Carta Virtual completa (para mostrar el servicio cobrable)
        tieneCartaVirtual: false,
        mensajeLocal: 'Horneamos medialunas de manteca y chipá tradicional formoseño cada 30 minutos durante toda la tarde.',
        promocion: 'Tazón de café con leche + 3 medialunas de manteca recién salidas del horno a $3.100',
        destacadoPublicidad: false,
        ordenPublicidad: 99,
        subtituloPublicidad: 'PANADERÍA TRADICIONAL • PLAZA SAN MARTÍN',
        extractoPublicidad: 'Recetas clásicas de manteca, chipá caliente y precios accesibles todos los días.',
        aprobado: true,
        visitasMes: 960,
        idUsuario: 2,
        imagenes: [
            { idImagen: 301, nombre: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=1000&q=80', idNegocio: 3 },
            { idImagen: 302, nombre: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=900&q=80', idNegocio: 3 }
        ],
        productos: [
            { idProducto: 15, nombre: 'Combo Clásico Económico', descripcion: 'Café con leche doble + 3 medialunas de manteca tibias con almíbar.', precio: 3100, categoria: 'Pastelería & Dulces', imagen: 'https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=500&q=80', idNegocio: 3 },
            { idProducto: 16, nombre: 'Porción de Chipá Formoseño Caliente', descripcion: '6 unidades de chipá de almidón con mucho queso recién horneados.', precio: 2900, categoria: 'Salados & Brunch', imagen: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=500&q=80', idNegocio: 3 }
        ],
        resenas: [
            {
                idResena: 4,
                comentario: 'El mejor lugar cerca de la Plaza San Martín para merendar rico y barato. El chipá y las medialunas salen calentitos.',
                puntuacion: 5,
                fecha: '2026-11-14T16:20:00.000Z',
                idUsuario: 1,
                idNegocio: 3,
                usuarioNombre: 'Sofía Rodríguez',
                usuarioVerificado: true,
                respuestaLocal: null,
                etiquetasComunidad: 'Súper económico • Chipá y medialunas top'
            }
        ]
    },
    {
        idNegocio: 5,
        nombre: 'Bosque de Té & Juegos',
        descripcion: 'Casa de té familiar sobre Av. Gutnisky con jardín cerrado, salón de juegos didácticos para niños y cocina 100% libre de gluten (Sin TACC).',
        direccion: 'Av. Gobernador Gutnisky 2450, Formosa Capital',
        rangoPrecio: '$$',
        precioPromedio: 5600,
        tipo: 'Casa de Té',
        tipoComida: 'Sin TACC / Celíacos',
        sabores: ['dulce', 'salado'],
        temperaturas: ['caliente', 'frio'],
        preferenciaAlimentaria: ['sintacc'],
        vista: 'Vista al Parque',
        espacio: 'Familiar con Patio',
        tieneWifi: true,
        enchufesMesa: true,
        ambienteSilencioso: false,
        zonaNinos: true,
        menuInfantil: true,
        petFriendly: true,
        aireLibre: true,
        sinTacc: true,
        horario: '09:00 - 21:00 hs',
        abiertoAhora: true,
        telefono: '+54 370 446-8811',
        instagram: '@bosquedete.fsa',
        latitud: -26.1920,
        longitud: -58.1885,
        mostrarApartadoLocal: true,
        tieneCartaVirtual: true,
        mensajeLocal: 'Cocina 100% libre de gluten certificada y rincón infantil supervisado con juegos de madera para niños de 2 a 9 años.',
        promocion: 'Merienda Familiar: con dos meriendas de adulto, la chocolatada infantil va sin cargo',
        destacadoPublicidad: false,
        ordenPublicidad: 99,
        subtituloPublicidad: 'CASA DE TÉ FAMILIAR & 100% SIN TACC',
        extractoPublicidad: 'Patio arbolado sobre Av. Gutnisky, rincón infantil seguro y pastelería libre de gluten.',
        aprobado: true,
        visitasMes: 1320,
        idUsuario: 2,
        imagenes: [
            { idImagen: 501, nombre: 'https://images.unsplash.com/photo-1521017432531-fbd92d768814?auto=format&fit=crop&w=1000&q=80', idNegocio: 5 }
        ],
        productos: [
            { idProducto: 17, nombre: 'Waffle de Chipá Prensado con Palta', descripcion: 'Waffle crocante de chipá sin gluten con palta, huevo soft y cherrys.', precio: 6100, categoria: 'Salados & Brunch', imagen: 'https://images.unsplash.com/photo-1525351484163-7529414344d8?auto=format&fit=crop&w=500&q=80', idNegocio: 5 },
            { idProducto: 18, nombre: 'Lemon Pie Artesanal Sin TACC', descripcion: 'Masa sablée libre de gluten, curd de limón natural y merengue.', precio: 5200, categoria: 'Pastelería & Dulces', imagen: 'https://images.unsplash.com/photo-1519915028121-7d3463d20b13?auto=format&fit=crop&w=500&q=80', idNegocio: 5 }
        ],
        resenas: [
            {
                idResena: 7,
                comentario: 'Una tranquilidad enorme tener un lugar 100% Sin TACC en Formosa y con pelotero para ir con los chicos.',
                puntuacion: 5,
                fecha: '2026-11-16T11:30:00.000Z',
                idUsuario: 1,
                idNegocio: 5,
                usuarioNombre: 'Sofía Rodríguez',
                usuarioVerificado: true,
                respuestaLocal: 'Gracias Sofía. Pensamos cada detalle para las familias de Formosa.',
                etiquetasComunidad: '100% Sin TACC • Zona de niños • Amplio estacionamiento'
            }
        ]
    },
    {
        idNegocio: 6,
        nombre: 'Biblioteca Café & Silencio',
        descripcion: 'Cafetería literaria y espacio de estudio en el centro de Formosa, con salas silenciosas climatizadas, WiFi rápido y chocolates artesanales.',
        direccion: 'Rivadavia 820, Centro, Formosa Capital',
        rangoPrecio: '$',
        precioPromedio: 3800,
        tipo: 'Cafetería',
        tipoComida: 'Churrería & Chocolatería',
        sabores: ['dulce', 'salado'],
        temperaturas: ['caliente', 'frio'],
        preferenciaAlimentaria: ['tradicional'],
        vista: 'Interior Acogedor / Vintage',
        espacio: 'Silencioso / Lectura',
        tieneWifi: true,
        enchufesMesa: true,
        ambienteSilencioso: true,
        zonaNinos: false,
        menuInfantil: false,
        petFriendly: false,
        aireLibre: false,
        sinTacc: false,
        horario: '08:00 - 21:30 hs',
        abiertoAhora: true,
        telefono: '+54 370 441-3344',
        instagram: '@bibliotecacafe.fsa',
        latitud: -26.1790,
        longitud: -58.1742,
        mostrarApartadoLocal: true,
        tieneCartaVirtual: false,
        mensajeLocal: 'Ambiente silencioso pensado para estudiantes universitarios, lectura y teletrabajo con más de 600 libros disponibles en sala.',
        promocion: '15% de descuento a estudiantes universitarios de la UNaF e institutos',
        destacadoPublicidad: false,
        ordenPublicidad: 99,
        subtituloPublicidad: 'CAFÉ DE ESTUDIO & LECTURA EN EL CENTRO',
        extractoPublicidad: 'Salón silencioso climatizado, enchufes en cada escritorio y café recién molido.',
        aprobado: true,
        visitasMes: 1110,
        idUsuario: 2,
        imagenes: [
            { idImagen: 601, nombre: 'https://images.unsplash.com/photo-1507133750040-4a8f57021571?auto=format&fit=crop&w=1000&q=80', idNegocio: 6 }
        ],
        productos: [
            { idProducto: 19, nombre: 'Submarino Artesanal + 3 Churros', descripcion: 'Leche espumada con barra de chocolate semiamargo y churros tibios.', precio: 4200, categoria: 'Cafetería Caliente', imagen: 'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=500&q=80', idNegocio: 6 },
            { idProducto: 20, nombre: 'Tostado en Pan de Campo', descripcion: 'Jamón natural, queso danbo fundido y manteca de hierbas.', precio: 4500, categoria: 'Salados & Brunch', imagen: 'https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=500&q=80', idNegocio: 6 }
        ],
        resenas: [
            {
                idResena: 8,
                comentario: 'El mejor lugar de Formosa para estudiar tranquilo con aire acondicionado, buen WiFi y excelente café.',
                puntuacion: 5,
                fecha: '2026-11-13T14:15:00.000Z',
                idUsuario: 4,
                idNegocio: 6,
                usuarioNombre: 'Mateo Morales',
                usuarioVerificado: true,
                respuestaLocal: 'Éxitos con los exámenes Mateo. Siempre bienvenido.',
                etiquetasComunidad: 'Silencio total • WiFi veloz • Descuento estudiantes'
            }
        ]
    }
];

const initialFavoritos = [
    { idFavorito: 1, idUsuario: 1, idNegocio: 1 },
    { idFavorito: 2, idUsuario: 1, idNegocio: 2 }
];

module.exports = {
    initialUsers,
    initialNegocios,
    initialFavoritos
};
