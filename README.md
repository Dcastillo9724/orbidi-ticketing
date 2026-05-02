# Orbidi Ticketing System

Sistema de ticketing colaborativo desarrollado como prueba técnica para Orbidi.

## Stack tecnológico

**Backend:** FastAPI (Python 3.12) + PostgreSQL + SQLAlchemy + Alembic  
**Frontend:** Next.js 14 (App Router) + TypeScript + Tailwind CSS  
**Auth:** Google OAuth 2.0 (NextAuth.js + JWT)  
**IA:** Anthropic Claude (tool use / function calling)  
**Infra:** Docker Compose  

## Funcionalidades implementadas

### Obligatorias 
- Autenticación con Google OAuth 2.0 — registro automático en primer login
- CRUD completo de tickets con número secuencial (#1, #2...)
- Campos: título, descripción, autor, asignado, estado, prioridad, fechas
- Estados: Abierto, En progreso, En revisión, Cerrado
- Vista lista (tabla filtrable) y vista Kanban con drag & drop
- Comentarios con autor y marca temporal
- Adjuntos: subida, descarga y eliminación (límite 10 MB)
- Reasignación de tickets con confirmación
- Notificaciones in-app con badge de no leídas

### Extras implementados 
- **Asistente IA conversacional** con tool use (Anthropic Claude) — puede consultar, crear, actualizar tickets y añadir comentarios en lenguaje natural
- **Módulo de auditoría** — historial completo de cambios por ticket

### Funcionalidades no implementadas
- Notificaciones por email
- WebSockets para tiempo real (las vistas refrescan por polling)

## Arquitectura
orbidi-ticketing/
├── backend/          # FastAPI REST API
│   ├── app/
│   │   ├── api/      # Endpoints (tickets, comments, attachments, notifications, audit, auth)
│   │   ├── core/     # Config, DB, seguridad
│   │   ├── models/   # SQLAlchemy models
│   │   └── schemas/  # Pydantic schemas
│   ├── alembic/      # Migraciones
│   └── tests/        # 14 tests, 82% cobertura
└── frontend/         # Next.js 14
└── src/
├── app/      # App Router (pages + API routes)
├── components/
├── hooks/
├── lib/      # API client, auth config
└── store/    # Zustand (estado UI)


## Decisiones técnicas

**FastAPI sobre NestJS:** La prueba lo valoraba explícitamente y tiene documentación automática en `/docs`.

**JWT propio además de Google OAuth:** Google confirma identidad, nosotros controlamos la sesión internamente con JWT — patrón estándar en sistemas empresariales.

**SQLAlchemy + Alembic:** ORM maduro con migraciones versionadas. Cada cambio de esquema queda trazado.

**React Query + Zustand:** React Query para estado del servidor (cache, refetch), Zustand para estado UI (filtros, modo de vista). Separación de responsabilidades clara.

**Número secuencial de tickets:** Los UUIDs son opacos para los usuarios. Un número secuencial (#42) es más natural para referenciar tickets en conversaciones y con el asistente IA.

**Auditoría en base de datos:** Cada cambio queda registrado con usuario, campo, valor anterior y nuevo. Útil para debugging y cumplimiento.

**Tool use en el asistente IA:** El asistente no solo responde texto — ejecuta acciones reales sobre la API (mismos endpoints, mismas validaciones que la UI).

## Uso de IA

- **Claude (Anthropic):** Scaffolding inicial de modelos y schemas, generación de tests, revisión de lógica de permisos, documentación
- **Asistente IA en la app:** Implementado con la API de Anthropic usando tool use / function calling

## Instalación local

### Requisitos
- Docker Desktop
- Node.js 22+
- Python 3.12+

### Pasos

1. Clona el repositorio:
```bash
git clone <repo-url>
cd orbidi-ticketing
```

2. Configura las variables de entorno:
```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local
```

3. Edita `backend/.env` y `frontend/.env.local` con tus credenciales:
   - `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` desde Google Cloud Console
   - `ANTHROPIC_API_KEY` desde console.anthropic.com
   - `NEXTAUTH_SECRET` — cualquier string aleatorio seguro

4. Levanta los servicios:
```bash
docker compose up --build
```

5. Corre las migraciones (primera vez):
```bash
docker exec -it orbidi-ticketing-backend-1 alembic upgrade head
```

6. Accede a:
   - Frontend: http://localhost:3000
   - API docs: http://localhost:8000/docs

### Correr tests
```bash
cd backend
poetry run pytest tests/ -v --cov=app --cov-report=term-missing
```

## Variables de entorno

### Backend (`backend/.env`)
| Variable | Descripción |
|---|---|
| `DATABASE_URL` | URL de conexión a PostgreSQL |
| `GOOGLE_CLIENT_ID` | Client ID de Google OAuth |
| `GOOGLE_CLIENT_SECRET` | Client Secret de Google OAuth |
| `SECRET_KEY` | Clave para firmar JWT |
| `FRONTEND_URL` | URL del frontend (CORS) |

### Frontend (`frontend/.env.local`)
| Variable | Descripción |
|---|---|
| `NEXTAUTH_URL` | URL del frontend |
| `NEXTAUTH_SECRET` | Clave para NextAuth |
| `GOOGLE_CLIENT_ID` | Client ID de Google OAuth |
| `GOOGLE_CLIENT_SECRET` | Client Secret de Google OAuth |
| `NEXT_PUBLIC_API_URL` | URL pública del backend |
| `BACKEND_INTERNAL_URL` | URL interna Docker del backend |
| `ANTHROPIC_API_KEY` | API key de Anthropic |