/*
package com.modelviewer.service;

import com.modelviewer.model.Model;
import com.modelviewer.repository.ModelRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Service
public class ModelService {

    @Autowired
    private ModelRepository modelRepository;

    // Используем фиксированный путь
    private final String UPLOAD_DIR = "uploads/";

    public Model saveModel(Model model, MultipartFile file) throws IOException {
        System.out.println("Сохранение файла: " + file.getOriginalFilename());

        // Создаем папку если её нет
        Path uploadPath = Paths.get(UPLOAD_DIR);
        if (!Files.exists(uploadPath)) {
            Files.createDirectories(uploadPath);
            System.out.println("Создана папка: " + uploadPath.toAbsolutePath());
        }

        // Генерируем уникальное имя
        String originalFilename = file.getOriginalFilename();
        String fileExtension = originalFilename.substring(originalFilename.lastIndexOf("."));
        String uniqueFilename = UUID.randomUUID().toString() + fileExtension;

        // Сохраняем файл
        Path filePath = uploadPath.resolve(uniqueFilename);
        System.out.println("Путь сохранения: " + filePath.toAbsolutePath());

        Files.copy(file.getInputStream(), filePath, StandardCopyOption.REPLACE_EXISTING);

        // Сохраняем в БД
        model.setFilename(uniqueFilename);
        model.setFilePath(filePath.toAbsolutePath().toString());
        model.setFileType(file.getContentType());
        model.setFileSize(file.getSize());
        model.setUpdatedAt(LocalDateTime.now());

        Model saved = modelRepository.save(model);
        System.out.println("Модель сохранена в БД с ID: " + saved.getId());

        return saved;
    }

    public List<Model> getAllModels() {
        return modelRepository.findAll();
    }

    public Model getModelById(Long id) {
        return modelRepository.findById(id).orElse(null);
    }

    public void deleteModel(Long id) throws IOException {
        Model model = getModelById(id);
        if (model != null) {
            Files.deleteIfExists(Paths.get(model.getFilePath()));
            modelRepository.deleteById(id);
        }
    }
}

 */