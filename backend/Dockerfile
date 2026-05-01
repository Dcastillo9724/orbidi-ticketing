FROM python:3.12-slim

WORKDIR /app

# Instalar Poetry
RUN pip install poetry==2.3.2

# Copiar archivos de dependencias
COPY pyproject.toml poetry.lock ./

# Instalar dependencias sin las de desarrollo
RUN poetry config virtualenvs.create false \
    && poetry install --without dev --no-interaction --no-ansi

# Copiar el código fuente
COPY . .

# Exponer el puerto
EXPOSE 8000

# Comando de arranque
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]