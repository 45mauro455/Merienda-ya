# ☕ Merienda Ya — Mapa Comunitario de Cafeterías, Pastelerías y Meriendas

Proyecto desarrollado siguiendo la documentación oficial de **Programación 3** (Bloques 1, 2, 3 y 4: Objetivos SMART, Casos de Uso, Especificaciones Técnicas DET, Contrato de Endpoints API REST, Diseño UI, Diagrama Entidad-Relación DER y Diagrama de Clases UML).

---

## 🚀 Cómo ejecutar el proyecto

### 1. Servidor Backend API REST + Aplicación Interactiva (Ya iniciado en puerto 3000)
```bash
cd backend
npm start
```
Abrí en tu navegador: **[http://localhost:3000](http://localhost:3000)**

> 💡 **Base de datos lista sin configuración manual**:
> - Si tienes **Docker Desktop** abierto, ejecuta `docker compose up -d` en la raíz del proyecto para levantar el contenedor MySQL 8.0 (`meriendaya_mysql` en el puerto `3307`), el cual ejecuta automáticamente [database/init.sql](file:///A:/Programas/PROYECTO%20PROGRAMACION%203/database/init.sql) y se sincroniza con el backend.
> - Si **Docker Desktop** está cerrado, el backend utiliza automáticamente su motor persistente local sincronizado ([backend/data/meriendaya_local_db.json](file:///A:/Programas/PROYECTO%20PROGRAMACION%203/backend/data/meriendaya_local_db.json)) con el mismo esquema del DER y todos los datos iniciales cargados.

### 2. Aplicación Móvil React Native / Expo (`mobile/`)
Si deseas correr el cliente móvil nativo en Expo / Android:
```bash
cd mobile
npm install
npx expo start
```

---

## 🔑 Cuentas de Prueba (Inicio de Sesión Normal, Local y Administrador)

| Rol | Correo Electrónico | Contraseña | Permisos |
| :--- | :--- | :--- | :--- |
| **👤 Usuario Normal** | `usuario@meriendaya.com` | `123456` | Explorar mapa, usar todos los filtros, guardar favoritos, calificar (1 a 5 ★), escribir reseñas y abrir rutas en Google Maps. También incluye botón **Continuar con Google**. |
| **🛡️ Administrador** | `admin@meriendaya.com` | `admin123` | Panel General de Administración: crear/editar/aprobar/eliminar locales en el mapa, activar/ocultar apartados de locales, moderar/eliminar comentarios de la comunidad y administrar roles de usuarios. |
| **🏪 Propietario de Local** | `local@meriendaya.com` | `123456` | Portal de Comerciantes: activar o desactivar el **Apartado Oficial del Local**, publicar promociones, gestionar productos y precios del menú y responder reseñas de clientes. |

---

## 🎛️ Fortaleza Principal: Sistema de Filtros de Comunidad
1. **Presupuesto**: Por rango (`$` Económico, `$$` Moderado, `$$$` Premium) y control deslizable de tope máximo en pesos por persona.
2. **Tipo de Establecimiento**: `Cafetería`, `Restaurante`, `Pastelería`, `Casa de Té`.
3. **Tipos de Comidas y Merienda**: `Cafetería de Especialidad`, `Pastelería & Tortas`, `Brunch & Salados`, `Panadería Artesanal`, `Sin TACC / Celíacos`, `Churrería & Chocolatería`.
4. **Tipo de Vista**: `Vista al Río / Lago`, `Terraza / Rooftop`, `Jardín / Patio Arbolado`, `Vista al Parque`, `Balcón & Vereda`, `Interior Acogedor / Vintage`.
5. **Mejores Espacios y Ambiente**: `Cowork & Estudio`, `Silencioso / Lectura`, `Romántico / Citas`, `Familiar con Patio`, `Grupos & Amigos`.
6. **Servicios y Comodidades**:
   - 📶 **Tiene WiFi rápido y enchufes**
   - 🧸 **Zona de Niños / Pelotero**
   - 🐾 **Pet Friendly**
   - 🌤️ **Mesas al Aire Libre**
   - 🌾 **Opciones Sin TACC**
7. **Calificación Mínima y Distancia / Cercanía**.

---

## 🗺️ Ventana del Lugar al Apretar en el Mapa
Al presionar sobre cualquier marcador del mapa se abre la ventana detallada con:
1. **Botón "Ir a la ubicación (Abrir en Google Maps)"**: Abre directamente Google Maps (`https://www.google.com/maps/dir/?api=1&destination=LAT,LNG`) con las indicaciones hacia el local.
2. **Apartado Oficial para el Local (si el local lo quiere)**: Muestra su mensaje de bienvenida, promoción activa del día, horarios, contacto y su **Menú Oficial de Productos con fotos y precios** (puede activarse o desactivarse en cualquier momento).
3. **Debajo: Todo lo que dice la gente (Comunidad)**: Formulario para calificar de **1 a 5 estrellas** con etiquetas comunitarias, listado de reseñas de usuarios verificados y respuestas oficiales del comercio.

---

## 📡 Contrato de Endpoints de la API REST (Sección 8 de la Documentación)

| Método | Endpoint | Descripción | Respuesta |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Registra un usuario | `201 Created` |
| `POST` | `/api/auth/login` | Inicia sesión (Normal, Local o Admin) | `200 OK + token` |
| `POST` | `/api/auth/google` | Inicia sesión con Google | `200 OK + token` |
| `GET` | `/api/negocios` | Obtiene los negocios (con filtros combinables) | `200 OK + lista` |
| `GET` | `/api/negocios/{id}` | Obtiene un negocio específico con menú y reseñas | `200 OK + información` |
| `GET` | `/api/negocios/cercanos` | Busca negocios cercanos por coordenadas | `200 OK + lista` |
| `POST` | `/api/negocios` | Registra un nuevo negocio en el mapa | `201 Created` |
| `PUT` | `/api/negocios/{id}` | Modifica un negocio o su apartado oficial | `200 OK` |
| `DELETE` | `/api/negocios/{id}` | Elimina un negocio (Administrador) | `200 OK` |
| `GET` | `/api/resenas/{negocioId}` | Obtiene las reseñas de la comunidad | `200 OK + lista` |
| `POST` | `/api/resenas` | Agrega una reseña y puntuación (1-5 ★) | `201 Created` |
| `POST` | `/api/resenas/{id}/respuesta` | El local responde a una reseña | `200 OK` |
| `DELETE` | `/api/resenas/{id}` | Elimina un comentario (Administrador) | `200 OK` |
| `GET` | `/api/favoritos` | Lista los favoritos del usuario | `200 OK + lista` |
| `POST` | `/api/favoritos` | Guarda un negocio en favoritos | `201 Created` |
| `DELETE` | `/api/favoritos/{id}` | Elimina un favorito | `204 No Content` |

