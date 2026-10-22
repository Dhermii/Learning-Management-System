package com.LMS.submission;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardOpenOption;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

@Service
public class SubmissionFileStorageService {

    private static final long MAX_FILE_SIZE =
            10L * 1024 * 1024; // 10 MB

    private static final Set<String> ALLOWED_EXTENSIONS = Set.of(
            "pdf", "doc", "docx", "ppt", "pptx",
            "txt", "zip", "java", "py", "c", "cpp",
            "jpg", "jpeg", "png"
    );

    private final Path uploadDirectory;

    public SubmissionFileStorageService(
            @Value("${lms.upload-dir:uploads/assignments}")
            String uploadDirectory) {

        this.uploadDirectory =
                Paths.get(uploadDirectory)
                        .toAbsolutePath()
                        .normalize();
    }


    public StoredFile store(MultipartFile file) throws IOException {

        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException(
                    "Please select a file");
        }

        if (file.getSize() > MAX_FILE_SIZE) {
            throw new IllegalArgumentException(
                    "File size must not exceed 10 MB");
        }

        String originalName = file.getOriginalFilename();

        if (originalName == null || originalName.isBlank()) {
            throw new IllegalArgumentException(
                    "Invalid filename");
        }


        originalName = originalName.replace('\\', '/');

        originalName = originalName.substring(
                originalName.lastIndexOf('/') + 1
        );

        if (originalName.isBlank()
                || originalName.equals(".")
                || originalName.equals("..")
                || originalName.length() > 255
                || originalName.chars().anyMatch(
                Character::isISOControl)) {

            throw new IllegalArgumentException(
                    "Invalid filename");
        }

        int dot = originalName.lastIndexOf('.');

        if (dot <= 0 || dot == originalName.length() - 1) {
            throw new IllegalArgumentException(
                    "The file must have an allowed extension");
        }

        String extension = originalName.substring(dot + 1)
                .toLowerCase(Locale.ROOT);

        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new IllegalArgumentException(
                    "File type not allowed: " + extension);
        }


        Files.createDirectories(uploadDirectory);


        String storedName = UUID.randomUUID() + "." + extension;

        Path destination = getFilePath(storedName);


        try (InputStream inputStream = file.getInputStream();
             OutputStream outputStream = Files.newOutputStream(
                     destination,
                     StandardOpenOption.CREATE_NEW,
                     StandardOpenOption.WRITE)) {

            inputStream.transferTo(outputStream);

        } catch (IOException | RuntimeException exception) {


            try {
                Files.deleteIfExists(destination);
            } catch (IOException cleanupException) {
                exception.addSuppressed(cleanupException);
            }

            throw exception;
        }


        String contentType = file.getContentType();

        if (contentType == null || contentType.isBlank()) {
            contentType = "application/octet-stream";
        }

        return new StoredFile(
                originalName,
                storedName,
                contentType,
                Files.size(destination)
        );
    }


    public Path getFilePath(String storedName) {

        if (storedName == null) {
            throw new IllegalArgumentException(
                    "Invalid stored filename");
        }

        int dot = storedName.lastIndexOf('.');

        if (dot <= 0 || dot == storedName.length() - 1) {
            throw new IllegalArgumentException(
                    "Invalid stored filename");
        }

        String uuidPart = storedName.substring(0, dot);
        String extension = storedName.substring(dot + 1);

        try {
            UUID uuid = UUID.fromString(uuidPart);


            if (!uuid.toString().equalsIgnoreCase(uuidPart)) {
                throw new IllegalArgumentException(
                        "Invalid stored filename");
            }

        } catch (IllegalArgumentException exception) {
            throw new IllegalArgumentException(
                    "Invalid stored filename", exception);
        }

        if (!ALLOWED_EXTENSIONS.contains(extension)) {
            throw new IllegalArgumentException(
                    "Invalid stored filename extension");
        }

        Path path = uploadDirectory.resolve(storedName).normalize();

        if (!path.startsWith(uploadDirectory)) {
            throw new IllegalArgumentException(
                    "Invalid file path");
        }

        return path;
    }


    public void delete(String storedName) throws IOException {

        if (storedName != null) {
            Files.deleteIfExists(getFilePath(storedName));
        }
    }

    public record StoredFile(
            String originalName,
            String storedName,
            String contentType,
            long size
    ) {
    }
}
