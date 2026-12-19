# Reglas del proyecto — TallerPro (Órdenes de Servicio · MySQL · Taller IA 2026)

Antes de editar código:
1. Responde siempre con un plan numerado y espera aprobación.
2. No instales paquetes nuevos sin permiso explícito (express, mysql2 y dotenv ya están instalados).
3. Respeta la arquitectura del frontend: src/pages/, src/components/, src/context/, src/services/ (toda llamada HTTP va aquí) y src/utils/.
4. Usa solo Tailwind CSS v4 (paleta claro/oscuro de identidad-visual, sin morado) y lucide-react para iconos.
5. No rompas el enrutamiento de src/App.jsx ni ThemeContext.
6. En server/, usa mysql2/promise con pool en server/db.js leyendo .env (DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME). Sin ORM.
7. Usa siempre consultas SQL parametrizadas (?). Nunca concatenes SQL.
8. Usa precisión DECIMAL(12,2) para precios, subtotales, abonos y totales en USD.
9. Para crear una orden con ítems de presupuesto y para agregar ítems recalculando total_usd, usa UNA sola conexión del pool (const conn = await pool.getConnection(); try { await conn.beginTransaction(); ... await conn.commit(); } catch (e) { await conn.rollback(); throw e; } finally { conn.release(); }).
10. Valida transiciones de estado en servidor: recibido -> diagnostico -> aprobado -> en_reparacion -> listo -> entregado (o cancelado).
11. Valida entradas y responde en español: 400 (JSON inválido), 404 (no existe), 409 (transición de estado inválida / código duplicado), 422 (regla de negocio), 500 (interno).
12. Al terminar cada bloque: lista los archivos creados/modificados y cómo probar el checkpoint.