FROM eclipse-temurin:17-jdk-alpine
WORKDIR /app
COPY . .
RUN javac QuizServer.java
EXPOSE 8080
CMD ["java", "QuizServer"]
