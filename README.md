# Orbidi Ticketing System

Sistema de ticketing colaborativo desarrollado como prueba técnica para Orbidi. Permite crear, gestionar y hacer seguimiento de incidencias de forma colaborativa, con autenticación externa, interfaz interactiva y actualizaciones en tiempo real.

**Repositorio:** https://github.com/Dcastillo9724/orbidi-ticketing

---

## Instalación local

### Requisitos

- Docker Desktop
- Node.js 22+
- Python 3.12+ y Poetry

### Pasos

```bash
git clone https://github.com/Dcastillo9724/orbidi-ticketing
cd orbidi-ticketing

cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
# Completar las credenciales en ambos archivos (ver sección Variables de entorno)

docker compose up --build

# Primera vez — aplicar migraciones
docker exec -it orbidi-ticketing-backend-1 alembic upgrade head
```

- Frontend: http://localhost:3000
- API Docs: http://localhost:8000/docs

### Tests

```bash
cd backend
poetry run pytest tests/ -v --cov=app --cov-report=term-missing
```

14 tests, 82% de cobertura de código.

---

## Funcionalidades

### Obligatorias 

- Login con Google OAuth 2.0. El usuario queda registrado automáticamente en el primer acceso.
- CRUD completo de tickets con título, descripción, autor, asignado, estado, prioridad y fechas.
- Estados: Abierto, En progreso, En revisión, Cerrado.
- Vista lista con filtros por estado y prioridad.
- Vista Kanban con drag & drop para cambiar el estado del ticket.
- Comentarios con autor y marca temporal.
- Adjuntos: subir, descargar y eliminar archivos (límite 10 MB por archivo).
- Reasignación de tickets desde la vista de detalle.
- Notificaciones in-app con badge de no leídas.

### Extras 

- **Asistente IA** — chat integrado que ejecuta acciones reales sobre la API: crear tickets, cambiar estados, reasignar y añadir comentarios en lenguaje natural. Respeta los mismos permisos que la interfaz.
- **Historial de cambios** — registro de quién modificó qué y cuándo en cada ticket, con el valor anterior y el nuevo.
- **Número secuencial de tickets** — cada ticket tiene un número (#1, #2...) más cómodo que los UUIDs para referenciar en conversaciones y con el asistente.
- **Confirmación de cambios** — diálogo de confirmación antes de cambiar estado, prioridad o asignado.
- **Permisos granulares** — solo el autor puede eliminar su propio ticket o comentario.

### Fuera del alcance

- Notificaciones por email.
- WebSockets (las notificaciones usan polling cada 30 segundos).

---

## Stack tecnológico

| Capa | Tecnología | Motivo |
|---|---|---|
| Backend | FastAPI + Python 3.12 | Recomendado en la prueba. Validación automática, documentación Swagger integrada. |
| Frontend | Next.js 14 + TypeScript + Tailwind | App Router moderno, integración nativa con NextAuth para OAuth. |
| Base de datos | PostgreSQL 16 | Soporte nativo de UUIDs y enums, robusto y ampliamente adoptado. |
| ORM | SQLAlchemy + Alembic | Migraciones versionadas con posibilidad de rollback. |
| Autenticación | NextAuth.js + JWT propio | NextAuth gestiona el flujo con Google; el backend emite su propio JWT para controlar la sesión de forma independiente. |
| Estado | React Query + Zustand | React Query para datos del servidor (cache y refetch automático). Zustand para estado de la UI (filtros, modo de vista). |
| IA | Anthropic Claude | Tool use sobre la propia API del sistema. |
| Infraestructura | Docker Compose | Un comando para levantar toda la aplicación. |

---

## Arquitectura

```
orbidi-ticketing/
├── backend/
│   ├── app/
│   │   ├── api/          # Endpoints (tickets, comments, attachments, notifications, audit, auth)
│   │   ├── core/         # Configuración, conexión a BD, seguridad JWT
│   │   ├── models/       # Modelos SQLAlchemy
│   │   └── schemas/      # Schemas Pydantic — definen qué entra y sale de la API
│   ├── alembic/          # Migraciones de base de datos
│   └── tests/
└── frontend/
    └── src/
        ├── app/          # Rutas (App Router de Next.js)
        │   ├── dashboard/tickets/
        │   ├── dashboard/tickets/[id]/
        │   ├── api/auth/[...nextauth]/
        │   └── api/ai/chat/    # Proxy hacia Anthropic — la API key nunca llega al navegador
        ├── components/
        ├── hooks/
        ├── lib/           # Cliente HTTP con interceptor JWT, configuración de NextAuth
        ├── store/         # Estado de UI con Zustand
        └── types/         # Tipos TypeScript compartidos
```

---

## Decisiones técnicas

**JWT propio además de Google OAuth**
Google confirma la identidad del usuario, pero la sesión la gestiona nuestro backend con su propio JWT. Esto permite definir la expiración, incluir el ID interno del usuario y no depender de Google en cada request.

**React Query + Zustand**
React Query gestiona los datos del servidor con cache automático. Zustand gestiona el estado de la UI. Separar ambas responsabilidades evita la complejidad de un store monolítico.

**Proxy para el asistente IA**
La API key de Anthropic nunca llega al navegador. El frontend habla con un endpoint de Next.js que corre en el servidor, y ese es el que llama a Anthropic.

**Número secuencial generado en Python**
Se usa `MAX(ticket_number) + 1` en lugar de una secuencia de PostgreSQL, lo que permite que los tests corran con SQLite sin cambios.

**Historial de cambios inmutable**
Cada modificación relevante queda registrada con usuario, campo, valor anterior y nuevo. Los registros no se eliminan.

**Polling en notificaciones**
WebSockets requeriría infraestructura adicional. Polling cada 30 segundos es suficiente para este caso de uso.

---

## Variables de entorno

**`backend/.env`**

| Variable | Descripción |
|---|---|
| `DATABASE_URL` | URL de conexión a PostgreSQL |
| `GOOGLE_CLIENT_ID` | Desde Google Cloud Console |
| `GOOGLE_CLIENT_SECRET` | Desde Google Cloud Console |
| `SECRET_KEY` | String aleatorio, mínimo 32 caracteres |
| `FRONTEND_URL` | URL del frontend para CORS |

**`frontend/.env.local`**

| Variable | Descripción |
|---|---|
| `NEXTAUTH_URL` | URL del frontend |
| `NEXTAUTH_SECRET` | String aleatorio seguro |
| `GOOGLE_CLIENT_ID` | Igual que en el backend |
| `GOOGLE_CLIENT_SECRET` | Igual que en el backend |
| `NEXT_PUBLIC_API_URL` | URL del backend (desde el navegador) |
| `BACKEND_INTERNAL_URL` | URL del backend (desde el servidor de Next.js dentro de Docker) |
| `ANTHROPIC_API_KEY` | Desde console.anthropic.com |

---

## Uso de IA en el desarrollo

Se utilizó Claude durante el desarrollo para generar la estructura inicial del proyecto, crear los tests base y revisar decisiones de arquitectura.

El asistente conversacional integrado en la aplicación también usa la API de Anthropic con tool use.