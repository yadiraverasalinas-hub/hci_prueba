# VOLTGO – Plataforma Inteligente de Intercambio de Baterías (Fase 2 – EB1)

Aplicación web responsive desarrollada en **HTML5, CSS3 y JavaScript puro** (sin frameworks ni librerías externas) para la Fase 2 del Examen Final (EB1) del curso **HCI for UX Design (1ASI0784 – UPC)**.

## Problema que resuelve

En Lima, los conductores de motos eléctricas (repartidores y commuters) pierden entre 4 y 6 horas recargando sus baterías, lo que reduce sus ingresos diarios y genera ansiedad por autonomía. Al mismo tiempo, pequeños comercios locales buscan atraer tráfico peatonal recurrente aprovechando su espacio eléctrico. **VOLTGO** conecta a ambos segmentos mediante estaciones modulares de intercambio rápido de baterías en menos de 90 segundos.

## Estructura del proyecto

```text
proyecto-eb1/
├── index.html
├── css/
│   └── styles.css
├── js/
│   └── app.js
├── img/
│   ├── logo-voltgo.svg
│   └── mapa-lima.svg
└── README.md
```

## Trazabilidad resumida con la Fase 1

| Segmento | Sección IA (Fase 1) | Implementación en el código |
| :--- | :--- | :--- |
| Conductor (Móvil) | Inicio / Autonomía | Nivel de batería actual (16 %), alerta de batería baja, acceso rápido a estación cercana y botón principal de búsqueda. |
| Conductor (Móvil) | Mapa / Estaciones | Búsqueda por distrito/estación, filtro de módulos disponibles, mapa esquemático interactivo, ficha de estación y validación de error cuando una estación tiene 0 módulos disponibles. |
| Conductor (Móvil) | Reserva / Intercambio | Reserva de módulo cargado con temporizador de 15:00 min, validación por QR/código con control de errores y pantalla de confirmación de intercambio exitoso (< 90 s). |
| Conductor (Móvil) | Historial / Suscripción | Plan activo y saldo, historial dinámico de intercambios y soporte con preguntas frecuentes. |
| Comercio Aliado (Web) | Dashboard | Resumen de gabinetes, intercambios del día sincronizados con el flujo móvil y alertas activas. |
| Comercio Aliado (Web) | Estado de Módulos | Filtro e inventario visual de las 8 ranuras (cargados, en carga, reservados y falla técnica). |
| Comercio Aliado (Web) | Incidencias / Soporte | Formulario accesible para reportar fallas del gabinete e historial de reportes. |
| Comercio Aliado (Web) | Comisiones / Cuenta | Cálculo mensual de comisiones sincronizado, historial de pagos y datos del comercio. |

## Alcance y datos simulados

Esta entrega es una interfaz demostrativa estática para GitHub Pages. Los niveles de batería, ubicaciones de estaciones en Lima, temporizador de reserva, códigos QR, incidencias técnicas y comisiones son datos simulados en el navegador (con persistencia local en `localStorage`).

## Enlaces de entrega

- **Prototipo en Figma (modo prototipo público):** `[Pegar aquí tu enlace de Figma]`
- **Sitio desplegado en GitHub Pages:** `[Pegar aquí tu URL de GitHub Pages]`
