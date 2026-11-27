FROM python:3.12-alpine
WORKDIR /app
COPY index.html style.css app.mjs engine.mjs ./
USER nobody
EXPOSE 3000
CMD ["python", "-m", "http.server", "3000", "--bind", "0.0.0.0"]
