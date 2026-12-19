---
name: identidad-visual
description: Identidad visual técnica, limpia y orientada a precisión de TallerPro para órdenes de servicio de celulares y electrónica, adaptada a la paleta corporativa de Samsung.
---

# Identidad Visual del Proyecto

- **Estilo:** limpio, técnico y de alta precisión, diseñado para órdenes de servicio, diagnósticos y trazabilidad de reparación en celulares y electrónica.
- **Prohibido:** morado, violeta, neones saturados y degradados genéricos de IA.
- **Tailwind CSS v4:** usar clases utilitarias; para el tema manual, incluir `@custom-variant dark (&:where(.dark, .dark *));` en `src/index.css` y alternar la clase `dark` en `<html>`.
- **Modo claro:** fondo principal `bg-slate-50` (o `bg-zinc-50`), superficies de tarjeta `bg-white`, superficies secundarias `bg-slate-100`, bordes `border-slate-200`, texto principal `text-slate-900` y texto secundario `text-slate-600`.
- **Modo oscuro:** fondo principal `bg-zinc-950`, superficies de tarjeta `bg-zinc-900`, superficies secundarias `bg-zinc-800/70`, bordes `border-zinc-800`, texto principal `text-zinc-50` y texto secundario `text-zinc-400`.
- **Acentos corporativos Samsung:** azul cobalto Samsung `#1428A0` (o `bg-[#1428A0]` / `text-[#1428A0]` en modo claro y `#3B66F5` / `blue-500` en modo oscuro para garantizar contraste y legibilidad sobre superficies oscuras); usar `sky-500` / `sky-600` como apoyo técnico secundario y `amber-500` solo para alertas, presupuestos pendientes o detalles críticos.
- **Tipografía y datos técnicos:** usar sans-serif limpia para interfaz y `font-mono tabular-nums` para números de orden (OT), IMEI, modelos (ej. `SM-S928B`), voltajes, precios y tiempos estimados.
- **Iconos:** usar `lucide-react` con trazo consistente (`strokeWidth={1.75}`); no usar emojis ni ilustraciones/SVG complejos escritos a mano.
- **Estados semánticos:**
  - `recibido`: `slate` (ingreso registrado y equipo en espera)
  - `diagnostico`: `amber` (revisión técnica y cotización)
  - `en_reparacion`: `blue` / `sky` (intervención activa en taller)
  - `listo`: `emerald` (reparación completada y pruebas OK)
  - `entregado`: `teal` (cerrado y entregado al cliente)
  - `cancelado`: `rose` (anulado o no aprobado)