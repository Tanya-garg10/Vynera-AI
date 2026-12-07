FROM python:3.11-slim

WORKDIR /app

COPY superlinked_sie/requirements.txt ./requirements.txt
RUN pip install --no-cache-dir -r requirements.txt

COPY superlinked_sie/app.py ./app.py
COPY data/vynera-db.json ./data/vynera-db.json

ENV VYNERA_DB_PATH=/app/data/vynera-db.json
EXPOSE 8080

CMD ["uvicorn", "app:api", "--host", "0.0.0.0", "--port", "8080"]
