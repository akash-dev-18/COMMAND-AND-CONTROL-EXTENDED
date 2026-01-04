FROM python:3.11-slim

WORKDIR /app

# Install system dependencies (gcc might be needed for some python libs)
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    && rm -rf /var/lib/apt/lists/*

# Install dependencies
COPY pyproject.toml .
# If you have requirements.txt, use that. Assuming standard pip here.
# Generating requirements from pyproject.toml if needed, or installing directly.
# Since user uses `uv`, we can try installing uv.
RUN pip install uv
COPY . .
RUN uv pip install --system -r pyproject.toml || pip install fastapi uvicorn sqlalchemy python-multipart jinja2 websockets cjson

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
