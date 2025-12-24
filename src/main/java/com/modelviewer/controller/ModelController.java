package com.modelviewer.controller;

import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.http.*;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.*;

@RestController
@RequestMapping("/api/models")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:8080", "http://localhost:5500"})
public class ModelController {

    private final String UPLOAD_DIR = "uploads/";
    private List<Map<String, Object>> models = new ArrayList<>(); // Временное хранение в памяти

    @PostMapping("/upload")
    public Map<String, Object> uploadModel(
            @RequestParam("name") String name,
            @RequestParam("description") String description,
            @RequestParam("file") MultipartFile file) {

        System.out.println("=== НАЧАЛО ЗАГРУЗКИ ===");
        System.out.println("Имя: " + name);
        System.out.println("Файл: " + file.getOriginalFilename());
        System.out.println("Размер: " + file.getSize() + " байт");

        Map<String, Object> response = new HashMap<>();

        try {
            // 1. Проверки
            if (file.isEmpty()) {
                response.put("success", false);
                response.put("error", "Файл пустой");
                return response;
            }

            // Проверка формата файла
            String originalFilename = file.getOriginalFilename();
            if (originalFilename == null ||
                    (!originalFilename.toLowerCase().endsWith(".glb") &&
                            !originalFilename.toLowerCase().endsWith(".gltf"))) {
                response.put("success", false);
                response.put("error", "Поддерживаются только .glb и .gltf файлы");
                return response;
            }

            // 2. Создаем папку если нет
            Path uploadPath = Paths.get(UPLOAD_DIR);
            if (!Files.exists(uploadPath)) {
                Files.createDirectories(uploadPath);
                System.out.println("✅ Создана папка: " + uploadPath.toAbsolutePath());
            }

            // 3. Генерируем уникальное имя
            String fileExtension = originalFilename.substring(originalFilename.lastIndexOf("."));
            String uniqueFilename = UUID.randomUUID().toString() + fileExtension;

            // 4. Сохраняем файл
            Path filePath = uploadPath.resolve(uniqueFilename);
            Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

            System.out.println("✅ Файл сохранен: " + filePath.toAbsolutePath());
            System.out.println("✅ Полный путь: file:" + filePath.toAbsolutePath());

            // 5. Сохраняем информацию о модели
            Map<String, Object> model = new HashMap<>();
            model.put("id", models.size() + 1);
            model.put("name", name);
            model.put("description", description);
            model.put("filename", uniqueFilename);
            model.put("originalFilename", originalFilename);
            model.put("fileSize", file.getSize());
            model.put("createdAt", new Date());
            model.put("fileType", file.getContentType());
            model.put("fullPath", filePath.toAbsolutePath().toString());

            models.add(model);

            // 6. Формируем ответ
            response.put("success", true);
            response.put("message", "Модель успешно загружена");
            response.put("model", model);
            response.put("fileUrl", "/api/models/file/" + uniqueFilename);

            System.out.println("✅ Модель добавлена, всего: " + models.size());

        } catch (IOException e) {
            System.err.println("❌ Ошибка загрузки: " + e.getMessage());
            e.printStackTrace();

            response.put("success", false);
            response.put("error", "Ошибка сервера: " + e.getMessage());
        }

        return response;
    }

    @GetMapping
    public Map<String, Object> getAllModels() {
        System.out.println("✅ Запрос списка моделей, всего: " + models.size());

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("data", models);
        response.put("count", models.size());

        return response;
    }

    @GetMapping("/file/{filename:.+}")
    public ResponseEntity<Resource> getModelFile(@PathVariable String filename) {
        System.out.println("✅ Запрос файла: " + filename);

        try {
            Path filePath = Paths.get(UPLOAD_DIR).resolve(filename).normalize();
            Resource resource = new UrlResource(filePath.toUri());

            if (!resource.exists() || !resource.isReadable()) {
                System.out.println("❌ Файл не найден или недоступен: " + filePath);
                return ResponseEntity.status(HttpStatus.NOT_FOUND)
                        .body(null);
            }

            // Определяем Content-Type
            String contentType = "application/octet-stream";
            if (filename.toLowerCase().endsWith(".glb")) {
                contentType = "model/gltf-binary";
            } else if (filename.toLowerCase().endsWith(".gltf")) {
                contentType = "model/gltf+json";
            }

            System.out.println("✅ Файл найден: " + filePath);
            System.out.println("✅ Content-Type: " + contentType);
            System.out.println("✅ Размер файла: " + resource.contentLength() + " байт");

            return ResponseEntity.ok()
                    .contentType(MediaType.parseMediaType(contentType))
                    .header(HttpHeaders.CONTENT_DISPOSITION, "inline; filename=\"" + filename + "\"")
                    .body(resource);

        } catch (Exception e) {
            System.err.println("❌ Ошибка получения файла: " + e.getMessage());
            e.printStackTrace();
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(null);
        }
    }

    @GetMapping("/download/{filename:.+}")
    public ResponseEntity<Resource> downloadModelFile(@PathVariable String filename) {
        System.out.println("✅ Запрос скачивания файла: " + filename);

        try {
            Path filePath = Paths.get(UPLOAD_DIR).resolve(filename).normalize();
            Resource resource = new UrlResource(filePath.toUri());

            if (!resource.exists() || !resource.isReadable()) {
                System.out.println("❌ Файл не найден: " + filePath);
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(null);
            }

            return ResponseEntity.ok()
                    .contentType(MediaType.APPLICATION_OCTET_STREAM)
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                    .body(resource);

        } catch (Exception e) {
            System.err.println("❌ Ошибка: " + e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(null);
        }
    }

    @GetMapping("/test")
    public Map<String, String> test() {
        Map<String, String> response = new HashMap<>();
        response.put("status", "ok");
        response.put("message", "Spring Boot работает!");
        response.put("timestamp", String.valueOf(System.currentTimeMillis()));
        return response;
    }

    @GetMapping("/test-file/{filename}")
    public ResponseEntity<Map<String, Object>> testFileEndpoint(@PathVariable String filename) {
        System.out.println("🧪 Тест запроса файла: " + filename);

        Map<String, Object> response = new HashMap<>();

        try {
            Path filePath = Paths.get(UPLOAD_DIR).resolve(filename).normalize();

            if (!Files.exists(filePath)) {
                response.put("success", false);
                response.put("error", "Файл не существует");
                response.put("path", filePath.toString());
                return ResponseEntity.status(HttpStatus.NOT_FOUND).body(response);
            }

            response.put("success", true);
            response.put("filename", filename);
            response.put("path", filePath.toString());
            response.put("exists", Files.exists(filePath));
            response.put("size", Files.size(filePath));
            response.put("readable", Files.isReadable(filePath));

            return ResponseEntity.ok(response);

        } catch (Exception e) {
            response.put("success", false);
            response.put("error", e.getMessage());
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(response);
        }
    }
}