-- ============================================================================
-- BASE DE DATOS: MERIENDA YA (meriendaya_db)
-- Basado en el DER (Bloque 4 - Sección 10) + Filtros de Comunidad
-- ============================================================================

-- están las sentencias SQL que crean la base `meriendaya_db` y las **6 tablas relacionales 
-- de nuestro Diagrama DER**: `Usuarios`, `Negocios`, `Productos`, `Imagenes`, `Resenas` y 
-- `Favoritos`, unidas mediante Claves Primarias (`PRIMARY KEY`) y Claves Foráneas (`FOREIGN KEY`)
--  con borrado en cascada."*

CREATE DATABASE IF NOT EXISTS meriendaya_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE meriendaya_db;

-- 1. Tabla Usuarios (DER: Id_Usuario PK, nombre, email, password, tipo_usuario)
CREATE TABLE IF NOT EXISTS Usuarios (
    Id_Usuario INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(120) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    tipo_usuario ENUM('usuario', 'propietario', 'admin') NOT NULL DEFAULT 'usuario',
    avatar VARCHAR(300) DEFAULT NULL,
    verificado TINYINT(1) DEFAULT 1,
    fecha_registro DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 2. Tabla Negocios (DER: Id_Negocio PK, nombre, Descripcion, direccion, rango_precio, Tipo, Id_Usuario FK + filtros comunidad)
CREATE TABLE IF NOT EXISTS Negocios (
    Id_Negocio INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    Descripcion TEXT NOT NULL,
    direccion VARCHAR(255) NOT NULL,
    rango_precio ENUM('$', '$$', '$$$') NOT NULL DEFAULT '$$',
    precio_promedio DOUBLE NOT NULL DEFAULT 4500,
    Tipo ENUM('Cafetería', 'Restaurante', 'Pastelería', 'Casa de Té') NOT NULL DEFAULT 'Cafetería',
    tipo_comida VARCHAR(120) NOT NULL DEFAULT 'Cafetería de Especialidad',
    vista VARCHAR(100) NOT NULL DEFAULT 'Interior Acogedor',
    espacio VARCHAR(100) NOT NULL DEFAULT 'Ideal para charlar',
    tiene_wifi TINYINT(1) NOT NULL DEFAULT 1,
    zona_ninos TINYINT(1) NOT NULL DEFAULT 0,
    pet_friendly TINYINT(1) NOT NULL DEFAULT 1,
    aire_libre TINYINT(1) NOT NULL DEFAULT 0,
    sin_tacc TINYINT(1) NOT NULL DEFAULT 0,
    horario VARCHAR(120) NOT NULL DEFAULT '08:00 - 21:00 hs',
    abierto_ahora TINYINT(1) NOT NULL DEFAULT 1,
    telefono VARCHAR(50) DEFAULT '+54 11 4555-0100',
    instagram VARCHAR(100) DEFAULT '@meriendaya',
    latitud DOUBLE NOT NULL,
    longitud DOUBLE NOT NULL,
    mostrar_apartado_local TINYINT(1) NOT NULL DEFAULT 1,
    mensaje_local TEXT DEFAULT NULL,
    promocion VARCHAR(255) DEFAULT NULL,
    aprobado TINYINT(1) NOT NULL DEFAULT 1,
    visitas_mes INT NOT NULL DEFAULT 1240,
    Id_Usuario INT NOT NULL,
    CONSTRAINT fk_negocio_usuario FOREIGN KEY (Id_Usuario) REFERENCES Usuarios(Id_Usuario) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 3. Tabla Productos (DER: Id_Productos PK, nombre, precio, Id_Negocios FK)
CREATE TABLE IF NOT EXISTS Productos (
    Id_Productos INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    descripcion VARCHAR(300) DEFAULT '',
    precio DOUBLE NOT NULL,
    categoria VARCHAR(80) NOT NULL DEFAULT 'Especialidades',
    imagen VARCHAR(400) DEFAULT NULL,
    Id_Negocios INT NOT NULL,
    CONSTRAINT fk_producto_negocio FOREIGN KEY (Id_Negocios) REFERENCES Negocios(Id_Negocio) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 4. Tabla Imagenes (DER: Id_Imagenes PK, nombre, Id_Negocios FK)
CREATE TABLE IF NOT EXISTS Imagenes (
    Id_Imagenes INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(400) NOT NULL,
    Id_Negocios INT NOT NULL,
    CONSTRAINT fk_imagen_negocio FOREIGN KEY (Id_Negocios) REFERENCES Negocios(Id_Negocio) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 5. Tabla Reseñas (DER: Id_Reseña PK, comentario, puntuacion, Fecha, Id_Usuario FK, Id_Negocio FK)
CREATE TABLE IF NOT EXISTS Resenas (
    Id_Resena INT AUTO_INCREMENT PRIMARY KEY,
    comentario TEXT NOT NULL,
    puntuacion INT NOT NULL CHECK (puntuacion BETWEEN 1 AND 5),
    Fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    respuesta_local TEXT DEFAULT NULL,
    etiquetas_comunidad VARCHAR(255) DEFAULT NULL,
    Id_Usuario INT NOT NULL,
    Id_Negocio INT NOT NULL,
    CONSTRAINT fk_resena_usuario FOREIGN KEY (Id_Usuario) REFERENCES Usuarios(Id_Usuario) ON DELETE CASCADE,
    CONSTRAINT fk_resena_negocio FOREIGN KEY (Id_Negocio) REFERENCES Negocios(Id_Negocio) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- 6. Tabla Favoritos (Para endpoints POST /api/favoritos y DELETE /api/favoritos/{id})
CREATE TABLE IF NOT EXISTS Favoritos (
    Id_Favorito INT AUTO_INCREMENT PRIMARY KEY,
    Id_Usuario INT NOT NULL,
    Id_Negocio INT NOT NULL,
    fecha_guardado DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uq_usuario_negocio (Id_Usuario, Id_Negocio),
    CONSTRAINT fk_favorito_usuario FOREIGN KEY (Id_Usuario) REFERENCES Usuarios(Id_Usuario) ON DELETE CASCADE,
    CONSTRAINT fk_favorito_negocio FOREIGN KEY (Id_Negocio) REFERENCES Negocios(Id_Negocio) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

