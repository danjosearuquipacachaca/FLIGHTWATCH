# Flight Watch

Aplicación web interna para planificar, visualizar y monitorear vuelos de una
aerolínea mediante un diagrama tipo Gantt en tiempo real.

Stack: **React + TypeScript + Vite + React Router + Supabase (Auth, Postgres, RLS)**.
Hosting: **Netlify**. Sin backend adicional, sin `service_role`, sin Edge Functions.

---

## A. Resumen de lo implementado (Fase 3)

- Autenticación con Supabase Auth (`profiles` 1:1 con `auth.users`, roles `admin`/`staff`).
- Creación de usuarios desde `/admin/users` **sin perder la sesión del admin**,
  usando un segundo cliente Supabase (`persistSession: false`) exclusivo para `signUp()`.
- RLS en todas las tablas; función `is_admin()` para evitar recursión infinita;
  trigger que impide que un usuario cambie su propio `role`.
- Flight Watch: Gantt con aeronaves ordenadas por matrícula, eje temporal
  MES → DÍA → HORA UTC, línea roja de "ahora" que se mueve cada segundo
  (`setInterval` de 1000 ms, limpiado al desmontar), fases de vuelo
  (embarque / vuelo / llegada) con datos reales cuando existen y planificados
  cuando no, operaciones entre vuelos (pernocte, mantenimiento, etc.), y líneas
  de color (SVG) que conectan los vuelos de una misma rotación de tripulación,
  incluso al cambiar de aeronave.
- Cálculo automático de la hora de embarque = salida programada − 30 min,
  tanto en el frontend (previsualización) como en la base de datos (trigger),
  para evitar inconsistencias.
- CRUD de aeronaves, tipos de operación, tripulantes, vuelos, asignaciones de
  tripulación y rotaciones, todo protegido por rol tanto en el router como en RLS.
- Configuración SPA de Netlify (`netlify.toml` + `public/_redirects`) para que
  las rutas internas funcionen al entrar directo o refrescar.

---

## B. Estructura del proyecto

```text
flight-watch/
├── index.html
├── netlify.toml
├── package.json
├── tsconfig.json
├── tsconfig.node.json
├── vite.config.ts
├── .env.example
├── .gitignore
├── supabase_setup.sql
├── public/
│   └── _redirects
└── src/
    ├── main.tsx
    ├── App.tsx
    ├── index.css
    ├── lib/
    │   ├── supabase.ts                 # cliente principal
    │   ├── supabaseAdminCreation.ts    # cliente exclusivo para crear usuarios
    │   └── datetime.ts                 # utilidades de fecha/hora UTC
    ├── types/
    │   ├── database.ts
    │   └── index.ts
    ├── hooks/
    │   ├── useAuth.tsx                 # sesión + profile + rol
    │   └── useCurrentTime.ts           # tick de 1s para la línea roja
    ├── routes/
    │   ├── ProtectedRoute.tsx
    │   └── AdminRoute.tsx
    ├── components/
    │   ├── common/
    │   │   └── FullScreenLoader.tsx
    │   ├── layout/
    │   │   └── Layout.tsx
    │   └── gantt/
    │       ├── ganttScale.ts
    │       ├── GanttChart.tsx
    │       ├── GanttTimeline.tsx
    │       ├── CurrentTimeLine.tsx
    │       ├── FlightBlock.tsx
    │       ├── AircraftOperationBlock.tsx
    │       └── CrewRotationLines.tsx
    └── pages/
        ├── auth/
        │   └── Login.tsx
        ├── FlightWatch.tsx
        ├── FlightDetail.tsx
        └── admin/
            ├── AdminDashboard.tsx
            ├── AircraftAdmin.tsx
            ├── FlightsAdmin.tsx
            ├── UsersAdmin.tsx
            ├── OperationTypesAdmin.tsx
            ├── CrewAdmin.tsx
            └── CrewRotationsAdmin.tsx
```

---

## C. SQL

Todo el esquema, RLS y triggers están en [`supabase_setup.sql`](./supabase_setup.sql).
Pégalo completo, una sola vez, en Supabase → SQL Editor. El encabezado del
archivo indica el paso único manual (crear el primer admin).

---

## D–E. Frontend y archivos obligatorios

Todo el código fuente está en `src/`. Los archivos obligatorios (`.env.example`,
`.gitignore`, `netlify.toml`, `public/_redirects`) están en la raíz del proyecto.

Variables de entorno a configurar en Netlify (Site settings → Environment variables):

```env
VITE_SUPABASE_URL=
VITE_SUPABASE_ANON_KEY=
```

---

## F. Checklist de verificación (solo en la URL pública de Netlify)

### Rutas
- [ ] Entrar directamente a `/admin` (sesión admin) — carga bien.
- [ ] Refrescar `/admin` — no hay pantalla en blanco ni 404.
- [ ] Entrar directamente a `/admin/users` y refrescar.
- [ ] Entrar directamente a `/flight-watch` y refrescar.

### Roles
1. Iniciar sesión como admin.
2. Crear un usuario staff desde `/admin/users`.
3. Confirmar que el admin sigue con su sesión activa (no fue deslogueado).
4. Cerrar sesión → iniciar sesión como el nuevo staff.
5. Confirmar acceso a `/flight-watch` y a `/flights/:id`.
6. Intentar entrar directamente a `/admin` → debe redirigir a `/flight-watch`.
7. Confirmar que el staff no puede cambiar roles (no ve esa opción habilitada
   ni puede hacerlo vía RLS).

### Operación
- [ ] Crear una aeronave nueva → aparece ordenada alfanuméricamente por matrícula.
- [ ] Crear un vuelo → verificar que el embarque programado = salida − 30 min.
- [ ] Registrar datos operacionales reales en `/flights/:id` → se reflejan en el Gantt.
- [ ] Confirmar que la línea roja se mueve cada segundo sin recargar la página.
- [ ] Crear una operación entre vuelos (pernocte, mantenimiento, etc.) → se ve en el Gantt.
- [ ] Crear una rotación y asignar vuelos de distintas aeronaves → la línea de
      color cambia de fila correctamente.

---

## Notas de decisiones técnicas menores

- Los horarios se ingresan mediante `<input type="datetime-local">` y se
  interpretan directamente como UTC (se indica claramente "UTC" junto a cada
  campo), evitando ambigüedad de zona horaria del navegador del usuario.
- `flight_operations` tiene una policy de `select`/`insert`/`update` abierta a
  cualquier usuario autenticado (admin o staff), ya que el staff debe poder
  registrar y editar datos operacionales reales; sólo `delete` está restringido a admin.
- El color de una rotación se genera aleatoriamente de una paleta fija al
  crearla y se guarda en `crew_rotations.color`, por lo que permanece
  consistente en todas las vistas.
