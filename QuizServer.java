import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;
import com.sun.net.httpserver.Headers; 

import java.io.*;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.*;

public class QuizServer {

    // Data Model for a Quiz Question
    static class Question {
        int id;
        String questionText;
        String[] options;
        int correctOptionIndex;

        public Question(int id, String questionText, String[] options, int correctOptionIndex) {
            this.id = id;
            this.questionText = questionText;
            this.options = options;
            this.correctOptionIndex = correctOptionIndex;
        }
    }

    private static final List<Question> questionBank = new ArrayList<>();

    public static void main(String[] args) throws IOException {
        loadQuestions();

        String envPort = System.getenv("PORT");
int port = (envPort != null) ? Integer.parseInt(envPort) : 8080;
        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);

        // API Endpoints
        server.createContext("/api/questions", new QuestionsHandler());
        server.createContext("/api/submit", new SubmitHandler());

        // Static File Handler (Serves index.html, style.css, script.js)
        server.createContext("/", new StaticFileHandler());

        server.setExecutor(null);
        System.out.println("==========================================");
        System.out.println("Quiz Server started successfully!");
        System.out.println("Open your browser and go to: http://localhost:" + port);
        System.out.println("==========================================");
        server.start();
    }

    private static void loadQuestions() {
        questionBank.add(new Question(1, "Which data structure uses LIFO (Last In, First Out) principle?",
                new String[]{"Queue", "Stack", "Linked List", "Binary Tree"}, 1));
        questionBank.add(new Question(2, "What is the time complexity of Binary Search in a sorted array?",
                new String[]{"O(n)", "O(n log n)", "O(log n)", "O(1)"}, 2));
        questionBank.add(new Question(3, "Which keyword is used to prevent method overriding in Java?",
                new String[]{"static", "abstract", "final", "const"}, 2));
        questionBank.add(new Question(4, "Which HTTP method is typically used to submit form data to a server?",
                new String[]{"GET", "POST", "DELETE", "HEAD"}, 1));
        questionBank.add(new Question(5, "In SQL, which clause is used to filter grouped records?",
                new String[]{"WHERE", "ORDER BY", "GROUP BY", "HAVING"}, 3));
        questionBank.add(new Question(6,
                "Which protocol resolves an IP address to a MAC address on a local network?",
                new String[]{"DNS", "ARP", "DHCP", "FTP"}, 1));
        questionBank.add(new Question(7,
                "Which sorting algorithm guarantees a worst-case time complexity of O(n log n)?",
                new String[]{"Bubble Sort", "Insertion Sort", "Merge Sort", "Selection Sort"}, 2));
        questionBank.add(new Question(8,
                "In OOP, what is the ability of a single method or interface to behave differently based on context?",
                new String[]{"Encapsulation", "Polymorphism", "Abstraction", "Serialization"}, 1));
        questionBank.add(new Question(9,
                "Which memory type is volatile and loses its stored data when power is turned off?",
                new String[]{"ROM", "SSD", "RAM", "Flash Drive"}, 2));
        questionBank.add(new Question(10,
                "Which layer of the OSI model is responsible for logical addressing and routing?",
                new String[]{"Data Link Layer", "Network Layer", "Transport Layer", "Session Layer"}, 1));
    
    }

    // Handler for GET /api/questions (Sends questions WITHOUT correct answers)
    static class QuestionsHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            if (!"GET".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(405, -1);
                return;
            }

            StringBuilder json = new StringBuilder("[");
            for (int i = 0; i < questionBank.size(); i++) {
                Question q = questionBank.get(i);
                json.append("{")
                    .append("\"id\":").append(q.id).append(",")
                    .append("\"question\":\"").append(escapeJson(q.questionText)).append("\",")
                    .append("\"options\":[");
                for (int j = 0; j < q.options.length; j++) {
                    json.append("\"").append(escapeJson(q.options[j])).append("\"");
                    if (j < q.options.length - 1) json.append(",");
                }
                json.append("]}");
                if (i < questionBank.size() - 1) json.append(",");
            }
            json.append("]");

            sendJsonResponse(exchange, 200, json.toString());
        }
    }

    // Handler for POST /api/submit (Evaluates user answers and returns result)
    static class SubmitHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
Headers headers = exchange.getResponseHeaders();
headers.set("Access-Control-Allow-Origin", "*");
headers.set("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
headers.set("Access-Control-Allow-Headers", "Content-Type");

if ("OPTIONS".equalsIgnoreCase(exchange.getRequestMethod())) {
    exchange.sendResponseHeaders(204, -1);
    exchange.close();
    return;
}
            if (!"POST".equalsIgnoreCase(exchange.getRequestMethod())) {
                exchange.sendResponseHeaders(405, -1);
                return;
            }

            String body = new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8);
            // Expected format: {"studentName":"Alice","answers":[1,2,0,1,3]}
            String studentName = extractString(body, "studentName");
            if (studentName.isEmpty()) studentName = "Student";

            List<Integer> userAnswers = extractIntArray(body, "answers");

            int score = 0;
            int total = questionBank.size();
            StringBuilder detailsJson = new StringBuilder("[");

            for (int i = 0; i < total; i++) {
                Question q = questionBank.get(i);
                int userChoice = (i < userAnswers.size()) ? userAnswers.get(i) : -1;
                boolean isCorrect = (userChoice == q.correctOptionIndex);
                if (isCorrect) score++;

                detailsJson.append("{")
                        .append("\"question\":\"").append(escapeJson(q.questionText)).append("\",")
                        .append("\"userAnswer\":\"").append(userChoice >= 0 && userChoice < q.options.length ? escapeJson(q.options[userChoice]) : "Not Answered").append("\",")
                        .append("\"correctAnswer\":\"").append(escapeJson(q.options[q.correctOptionIndex])).append("\",")
                        .append("\"isCorrect\":").append(isCorrect)
                        .append("}");
                if (i < total - 1) detailsJson.append(",");
            }
            detailsJson.append("]");

            double percentage = ((double) score / total) * 100;
            boolean passed = percentage >= 60.0;

            String responseJson = String.format(Locale.US,
                    "{\"studentName\":\"%s\",\"score\":%d,\"total\":%d,\"percentage\":%.1f,\"passed\":%b,\"details\":%s}",
                    escapeJson(studentName), score, total, percentage, passed, detailsJson.toString()
            );

            sendJsonResponse(exchange, 200, responseJson);
        }
    }

    // Handler for serving HTML, CSS, and JS files
    static class StaticFileHandler implements HttpHandler {
        @Override
        public void handle(HttpExchange exchange) throws IOException {
            String path = exchange.getRequestURI().getPath();
            if (path.equals("/")) path = "/index.html";

            Path filePath = Paths.get("." + path).normalize();
            if (!Files.exists(filePath) || Files.isDirectory(filePath)) {
                String notFound = "404 Not Found";
                exchange.sendResponseHeaders(404, notFound.length());
                try (OutputStream os = exchange.getResponseBody()) {
                    os.write(notFound.getBytes());
                }
                return;
            }

            String contentType = "text/plain";
            if (path.endsWith(".html")) contentType = "text/html; charset=UTF-8";
            else if (path.endsWith(".css")) contentType = "text/css; charset=UTF-8";
            else if (path.endsWith(".js")) contentType = "application/javascript; charset=UTF-8";

            byte[] bytes = Files.readAllBytes(filePath);
            exchange.getResponseHeaders().set("Content-Type", contentType);
            exchange.sendResponseHeaders(200, bytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(bytes);
            }
        }
    }

    // Utility Methods for JSON handling without external libraries
    private static void sendJsonResponse(HttpExchange exchange, int statusCode, String json) throws IOException {
        byte[] bytes = json.getBytes(StandardCharsets.UTF_8);
        exchange.getResponseHeaders().set("Content-Type", "application/json; charset=UTF-8");
        exchange.sendResponseHeaders(statusCode, bytes.length);
        try (OutputStream os = exchange.getResponseBody()) {
            os.write(bytes);
        }
    }

    private static String escapeJson(String text) {
        return text.replace("\\", "\\\\").replace("\"", "\\\"");
    }

    private static String extractString(String json, String key) {
        String search = "\"" + key + "\":\"";
        int start = json.indexOf(search);
        if (start == -1) return "";
        start += search.length();
        int end = json.indexOf("\"", start);
        return (end == -1) ? "" : json.substring(start, end);
    }

    private static List<Integer> extractIntArray(String json, String key) {
        List<Integer> list = new ArrayList<>();
        String search = "\"" + key + "\":[";
        int start = json.indexOf(search);
        if (start == -1) return list;
        start += search.length();
        int end = json.indexOf("]", start);
        if (end == -1) return list;

        String arrayContent = json.substring(start, end).trim();
        if (arrayContent.isEmpty()) return list;

        for (String item : arrayContent.split(",")) {
            try {
                list.add(Integer.parseInt(item.trim()));
            } catch (NumberFormatException e) {
                list.add(-1);
            }
        }
        return list;
    }
}
