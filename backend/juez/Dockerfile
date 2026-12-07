FROM debian:bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends python3 g++ openjdk-17-jdk-headless && rm -rf /var/lib/apt/lists/*
COPY ejecutar.py /opt/juez/ejecutar.py
WORKDIR /work
USER 65534:65534
ENTRYPOINT ["python3", "-I", "/opt/juez/ejecutar.py"]