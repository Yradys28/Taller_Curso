# SPEC.md — TallerPro

Especificación técnica para el sistema de gestión de órdenes de servicio técnico (celulares y electrónica) **TallerPro**, acordada tras el levantamiento de requisitos.

## 1. Resumen y contexto actual

- **Objetivo:** gestionar recepción de equipos, flujo controlado de estados con historial, presupuesto 1:N (`repuesto` / `mano_obra`) con abonos en USD, ticket imprimible (`80mm` y `A4/Carta`) y notificaciones vía `wa.me`.
- **Estado actual del repositorio:**
  - Frontend operativo con shell (`Sidebar`, `Navbar`, `Footer`), `ThemeContext` (claro/oscuro), rutas `/` y `/configuracion`; carpetas `src/services` y `src/utils` vacías.
  - Stack: React 19, Vite 8 (proxy `/api` → `http://localhost:3001`), Tailwind CSS v4 (`@tailwindcss/vite`), `react-router-dom` 7, `lucide-react`.
  - Backend: dependencias ya declaradas (`express` 5, `mysql2` 3, `dotenv`), `type: "module"` en `package.json`, pero `server/` aún no existe.
  - **Nota de entorno:** `.env` ya existe en la raíz (`PORT=3001`, `DB_HOST=127.0.0.1`, `DB_PORT=3306`, `DB_USER=root`, `DB_PASSWORD`, `DB_NAME=tallerjy`). No incluir credenciales reales en documentación ni commits.
- **Restricciones obligatorias:**
  - Backend en `server/` con Express 5 + MySQL vía `mysql2/promise` + `dotenv`; **sin ORM**.
  - **Exactamente 3 tablas InnoDB:** `clientes`, `ordenes_servicio`, `items_orden`.
  - Toda la API bajo `/api`.
  - Sin autenticación (herramienta interna de red local / monopuesto).
  - Transiciones de estado validadas server-side e historial persistido en cada cambio.

## 2. Arquitectura y estructura propuesta

```text
Taller/
├── server/
│   ├── schema.sql              # DDL InnoDB (3 tablas) + seed opcional comentado/separado
│   ├── db.js                   # Pool mysql2/promise leyendo .env
│   ├── index.js                # Bootstrap Express 5, JSON parser, rutas /api, error handler
│   ├── routes/
│   │   ├── clientes.routes.js  # CRUD y búsqueda de clientes
│   │   └── ordenes.routes.js   # Órdenes, transiciones, ítems, abonos y resumen KPI
│   └── utils/
│       └── estados.js          # Mapa de transiciones permitidas y validadores
└── src/
    ├── services/api.js         # Cliente HTTP fetch sobre /api
    ├── utils/
    │   ├── configTaller.js     # Lectura/escritura de datos del taller en localStorage
    │   ├── estados.js          # Etiquetas, colores semánticos y transiciones UI
    │   └── whatsapp.js         # Normalización telefónica (+58 default) y armado wa.me
    ├── components/             # Shell existente + badges, modal/selector de cliente, tabla ítems
    └── pages/
        ├── InicioPage.jsx          # / (KPIs y órdenes recientes)
        ├── OrdenesPage.jsx         # /ordenes (listado, búsqueda y filtro por estado)
        ├── NuevaOrdenPage.jsx      # /ordenes/nueva (recepción cliente + equipo)
        ├── OrdenDetallePage.jsx    # /ordenes/:id (estados, historial, presupuesto, abono)
        ├── TicketPage.jsx          # /ordenes/:id/ticket (impresión 80mm / A4-Carta)
        ├── ClientesPage.jsx        # /clientes (catálogo, búsqueda, edición)
        └── ConfiguracionPage.jsx   # /configuracion (datos del taller en localStorage)
```

Script a añadir en `package.json`: `"server": "node --watch server/index.js"`.

## 3. Modelo de datos MySQL (3 tablas InnoDB)

Motor `InnoDB`, charset `utf8mb4`, collation `utf8mb4_unicode_ci`. Montos en `DECIMAL(10,2)`.

### 3.1 `clientes`
| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | `INT UNSIGNED` | `PK`, `AUTO_INCREMENT` |
| `nombre` | `VARCHAR(120)` | `NOT NULL` |
| `telefono` | `VARCHAR(30)` | `NOT NULL`, índice `idx_clientes_telefono` |
| `cedula` | `VARCHAR(30)` | `NULL`, `UNIQUE` (`uq_clientes_cedula`; permite múltiples `NULL`) |
| `creado_en` | `DATETIME` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` |
| `actualizado_en` | `DATETIME` | `NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` |

### 3.2 `ordenes_servicio`
| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | `INT UNSIGNED` | `PK`, `AUTO_INCREMENT` |
| `codigo` | `VARCHAR(20)` | `NULL` (solo durante insert inicial), luego `UNIQUE` (`ORD-0001`) |
| `cliente_id` | `INT UNSIGNED` | `NOT NULL`, `FK → clientes(id) ON DELETE RESTRICT` |
| `equipo_tipo` | `VARCHAR(50)` | `NOT NULL` (ej. `Celular`, `Tablet`, `Laptop`, `Otro`) |
| `marca_modelo` | `VARCHAR(120)` | `NOT NULL` |
| `imei_serial` | `VARCHAR(60)` | `NULL`, índice `idx_ordenes_imei` |
| `clave_bloqueo` | `VARCHAR(60)` | `NULL` (texto interno; omitido del ticket y `wa.me`) |
| `accesorios` | `VARCHAR(255)` | `NULL` |
| `falla_reportada` | `TEXT` | `NOT NULL` |
| `diagnostico_tecnico` | `TEXT` | `NULL` |
| `estado` | `ENUM('recibido','diagnostico','aprobado','en_reparacion','listo','entregado','cancelado')` | `NOT NULL DEFAULT 'recibido'`, índice `idx_ordenes_estado` |
| `total_usd` | `DECIMAL(10,2)` | `NOT NULL DEFAULT 0.00` |
| `abono_usd` | `DECIMAL(10,2)` | `NOT NULL DEFAULT 0.00` |
| `historial` | `JSON` | `NOT NULL` — array de `{ estado_anterior, estado_nuevo, nota, fecha }` (ISO-8601) |
| `creado_en` | `DATETIME` | `NOT NULL DEFAULT CURRENT_TIMESTAMP`, índice `idx_ordenes_creado` |
| `actualizado_en` | `DATETIME` | `NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP` |

### 3.3 `items_orden`
| Columna | Tipo | Restricciones |
|---|---|---|
| `id` | `INT UNSIGNED` | `PK`, `AUTO_INCREMENT` |
| `orden_id` | `INT UNSIGNED` | `NOT NULL`, `FK → ordenes_servicio(id) ON DELETE CASCADE` |
| `tipo` | `ENUM('repuesto','mano_obra')` | `NOT NULL` |
| `descripcion` | `VARCHAR(180)` | `NOT NULL` |
| `cantidad` | `DECIMAL(10,2)` | `NOT NULL DEFAULT 1.00`, `CHECK (cantidad > 0)` |
| `precio_unitario_usd` | `DECIMAL(10,2)` | `NOT NULL`, `CHECK (precio_unitario_usd >= 0)` |
| `subtotal_usd` | `DECIMAL(10,2)` | `AS (ROUND(cantidad * precio_unitario_usd, 2)) STORED` |
| `creado_en` | `DATETIME` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` |

- **Saldo pendiente (calculado en respuesta/UI):** `saldo_usd = total_usd - abono_usd`. No se almacena para evitar inconsistencias.
- **Generación atómica de `codigo`:** dentro de transacción, `INSERT` en `ordenes_servicio` → obtener `insertId` → `UPDATE ordenes_servicio SET codigo = ?` usando `` `ORD-${String(insertId).padStart(4, '0')}` `` → `COMMIT`.

## 4. Flujo de estados (validación server-side)

| Estado actual | Transiciones permitidas |
|---|---|
| `recibido` | `diagnostico`, `cancelado` |
| `diagnostico` | `aprobado`, `cancelado` |
| `aprobado` | `en_reparacion`, `diagnostico`, `cancelado` |
| `en_reparacion` | `listo`, `diagnostico`, `cancelado` |
| `listo` | `entregado`, `cancelado` |
| `entregado` | *(terminal)* |
| `cancelado` | *(terminal)* |

- Al crear la orden, `historial` inicia con `[{ estado_anterior: null, estado_nuevo: "recibido", nota: "Recepción de equipo", fecha: "<ISO>" }]`.
- Cada transición valida dentro de transacción (`SELECT ... FOR UPDATE`), rechaza cambios inválidos con `409 Conflict`, actualiza `estado`, añade entrada al JSON `historial` y actualiza `actualizado_en`.
- **Bloqueo de presupuesto:** no se permite crear, editar ni eliminar `items_orden` si `estado` es `entregado` o `cancelado` (`409 Conflict`).
- **`abono_usd`:** debe ser `>= 0`; se permite registrar adelanto superior al `total_usd` inicial cuando aún no hay ítems cargados.

## 5. Contrato de la API (`/api`)

| Método | Endpoint | Descripción |
|---|---|---|
| `GET` | `/api/health` | Estado de API y ping a MySQL (`SELECT 1`). |
| `GET` | `/api/resumen` | KPIs: conteo por estado, órdenes del día/activas, saldo pendiente total y últimas 5 órdenes. |
| `GET` | `/api/clientes?q=` | Buscar clientes por `nombre`, `telefono` o `cedula`. |
| `POST` | `/api/clientes` | Crear cliente (`409` si `cedula` duplicada). |
| `PUT` | `/api/clientes/:id` | Actualizar datos del cliente (`409` si `cedula` duplicada). |
| `GET` | `/api/ordenes?q=&estado=` | Listar órdenes con cliente y `saldo_usd`; filtros por código/IMEI/cliente y estado. |
| `POST` | `/api/ordenes` | Transacción: reutiliza `cliente_id` o crea cliente nuevo, inserta orden, genera `ORD-XXXX` y crea entrada inicial en `historial`. |
| `GET` | `/api/ordenes/:id` | Detalle completo de orden + cliente + `items[]` + `saldo_usd` + `transiciones_permitidas[]`. |
| `PATCH` | `/api/ordenes/:id` | Editar `equipo_tipo`, `marca_modelo`, `imei_serial`, `clave_bloqueo`, `accesorios`, `falla_reportada`, `diagnostico_tecnico`. |
| `PATCH` | `/api/ordenes/:id/estado` | Cambiar estado `{ estado, nota? }` validando tabla de transiciones y persistiendo `historial`. |
| `PATCH` | `/api/ordenes/:id/abono` | Fijar o incrementar abono `{ modo: "set" \| "add", monto_usd }` (`>= 0`). |
| `POST` | `/api/ordenes/:id/items` | Transacción: valida estado no terminal, inserta ítem, recalcula `total_usd`. |
| `PUT` | `/api/ordenes/:id/items/:itemId` | Transacción: valida estado no terminal, actualiza ítem, recalcula `total_usd`. |
| `DELETE` | `/api/ordenes/:id/items/:itemId` | Transacción: valida estado no terminal, elimina ítem, recalcula `total_usd`. |

- **Errores JSON consistentes:** `{ error: string, detalles?: any }` con códigos `400`, `404`, `409` y `500`.
- **Recálculo de `total_usd`:** `UPDATE ordenes_servicio SET total_usd = COALESCE((SELECT SUM(subtotal_usd) FROM items_orden WHERE orden_id = ?), 0) WHERE id = ?` dentro de la misma transacción.
- **Compatibilidad Express 5:** no usar wildcards legacy de Express 4 y confiar en propagación nativa de errores async al middleware `(err, req, res, next)`.

## 6. Frontend, ticket imprimible, WhatsApp e identidad visual

- **Identidad visual (skill `identidad-visual`):** Tailwind v4, claro (`slate-50`/`zinc-50`) y oscuro (`zinc-950`/`zinc-900`), acento Samsung `#1428A0` (claro) / `#3B66F5` (oscuro), `font-mono tabular-nums` para `ORD-XXXX`, IMEI, modelos y montos USD, iconos `lucide-react` (`strokeWidth={1.75}`). Badges: `recibido` (`slate`), `diagnostico` (`amber`), `aprobado` (`indigo`/`sky` → usar `sky` o `blue` para evitar morado), `en_reparacion` (`blue`), `listo` (`emerald`), `entregado` (`teal`), `cancelado` (`rose`).
- **Configuración en `localStorage` (`tallerpro_config_v1`):** `nombre`, `rif`, `direccion`, `telefono`, `prefijoPais` (default `+58`), `pieTicket`, `formatoTicketDefault` (`80mm` | `a4`). Mantiene exactamente 3 tablas en MySQL.
- **Recepción (`/ordenes/nueva`):** autocomplete por cédula/teléfono/nombre para reutilizar cliente existente o crear nuevo; formulario de equipo y redirección al detalle o ticket al guardar.
- **Ticket imprimible (`/ordenes/:id/ticket`):** `@media print` oculta `Sidebar`, `Navbar`, `Footer` y controles; selector `80mm` (por defecto, monoespaciado/térmico) y `A4/Carta`. Incluye cabecera del taller, `ORD-XXXX`, fecha, cliente, equipo/IMEI, falla, tabla de ítems, `total_usd`, `abono_usd`, `saldo_usd` y pie de garantía. **Omite `clave_bloqueo`.**
- **WhatsApp (`wa.me`):** normaliza el teléfono quitando caracteres no numéricos y anteponiendo `prefijoPais` si no lo trae. Dos botones: **"Aviso de recepción"** y **"Equipo listo"** con `ORD-XXXX`, equipo, estado y `saldo_usd`.

## 7. Criterios de aceptación y verificación

- `server/schema.sql` crea limpiamente las 3 tablas InnoDB (`clientes`, `ordenes_servicio`, `items_orden`) en `tallerjy`.
- `GET /api/health` responde `200` con conexión MySQL activa.
- Crear 2+ órdenes concurrentes produce códigos únicos consecutivos (`ORD-0001`, `ORD-0002`, ...) sin colisiones.
- Una transición inválida (ej. `recibido` → `listo` o salir de `entregado`) responde `409` sin alterar `estado` ni `historial`.
- Alta/edición/baja de ítems actualiza `total_usd` atómicamente; intentar editar ítems en `entregado`/`cancelado` responde `409`.
- El ticket imprime limpio en `80mm` y `A4/Carta` sin shell visible y sin exponer `clave_bloqueo`.
- Los enlaces `wa.me` abren con el teléfono normalizado y los datos correctos de la orden.
