# Build stage
FROM eclipse-temurin:17-jdk AS build
WORKDIR /app

COPY gradlew settings.gradle build.gradle ./
COPY gradle gradle
RUN chmod +x gradlew && ./gradlew --no-daemon dependencies > /dev/null

COPY src src
RUN ./gradlew --no-daemon bootJar -x test

# Runtime stage
FROM eclipse-temurin:17-jre
WORKDIR /app

RUN useradd --system --uid 1001 spring
USER spring

COPY --from=build /app/build/libs/learning-0.0.1-SNAPSHOT.jar app.jar

# Tuned to fit into 512 MB RAM (e.g. Render free plan); override via env vars if needed
ENV JAVA_TOOL_OPTIONS="-Xmx200m -Xss512k -XX:+UseSerialGC -XX:MaxMetaspaceSize=150m -XX:ReservedCodeCacheSize=48m -XX:TieredStopAtLevel=1" \
    SERVER_TOMCAT_THREADS_MAX=20 \
    SPRING_DATASOURCE_HIKARI_MAXIMUM_POOL_SIZE=3

EXPOSE 8080
ENTRYPOINT ["java", "-jar", "/app/app.jar"]
