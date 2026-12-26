FROM python:3.12-slim
WORKDIR /app
RUN pip install --no-cache-dir torch --index-url https://download.pytorch.org/whl/cpu
COPY pyproject.toml README.md ./
COPY syntaprompt_compressor ./syntaprompt_compressor
RUN pip install --no-cache-dir ".[model]"
EXPOSE 8765
# Inside a container 0.0.0.0 is needed; publish the port only to localhost: docker run -p 127.0.0.1:8765:8765 …
CMD ["python", "-m", "syntaprompt_compressor", "--host", "0.0.0.0", "--port", "8765"]
