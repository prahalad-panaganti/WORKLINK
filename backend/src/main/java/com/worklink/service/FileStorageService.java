package com.worklink.service;

import com.worklink.error.ApiException;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.security.SecureRandom;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

/**
 * Saves uploaded images/PDFs on disk (never in the database); the DB keeps only the file name.
 *   work photos -> {upload-dir}/uploads/work          (public once approved)
 *   documents   -> {upload-dir}/private_uploads/docs  (admin only)
 */
@Service
public class FileStorageService {
  public record FileType(String ext, String mime) {}

  private final Path workDir;
  private final Path docDir;
  private final SecureRandom random = new SecureRandom();

  public FileStorageService(@Value("${worklink.upload-dir}") String uploadDir) throws IOException {
    this.workDir = Path.of(uploadDir, "uploads", "work").toAbsolutePath();
    this.docDir = Path.of(uploadDir, "private_uploads", "docs").toAbsolutePath();
    Files.createDirectories(workDir);
    Files.createDirectories(docDir);
  }

  /** Identify the real type from the first bytes (a renamed .exe fails). */
  public static FileType sniff(byte[] b) {
    if (b.length > 3 && (b[0] & 0xff) == 0xff && (b[1] & 0xff) == 0xd8 && (b[2] & 0xff) == 0xff) return new FileType("jpg", "image/jpeg");
    if (b.length > 8 && (b[0] & 0xff) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') return new FileType("png", "image/png");
    if (b.length > 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F' && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') return new FileType("webp", "image/webp");
    if (b.length > 5 && b[0] == '%' && b[1] == 'P' && b[2] == 'D' && b[3] == 'F' && b[4] == '-') return new FileType("pdf", "application/pdf");
    return null;
  }

  public Path dirFor(String kind) { return "work_photo".equals(kind) ? workDir : docDir; }

  /** dataUrl like "data:image/jpeg;base64,...." -> stored file name. */
  public String saveDataUrl(String dataUrl, String kind, int maxBytes) {
    if (dataUrl == null || !dataUrl.startsWith("data:")) throw ApiException.badRequest("Invalid file upload.");
    int comma = dataUrl.indexOf(',');
    if (comma < 0 || !dataUrl.substring(0, comma).contains(";base64")) throw ApiException.badRequest("Invalid file upload.");

    String b64 = dataUrl.substring(comma + 1);
    String tooLarge = "A file is too large (max " + (maxBytes / 1024) + " KB).";
    if (b64.length() > maxBytes * 1.4) throw ApiException.badRequest(tooLarge);

    byte[] bytes;
    try { bytes = Base64.getDecoder().decode(b64); } catch (IllegalArgumentException e) { throw ApiException.badRequest("Invalid file upload."); }
    if (bytes.length > maxBytes) throw ApiException.badRequest(tooLarge);

    FileType type = sniff(bytes);
    List<String> allowed = "work_photo".equals(kind) ? List.of("jpg", "png", "webp") : List.of("jpg", "png", "webp", "pdf");
    if (type == null || !allowed.contains(type.ext())) {
      throw ApiException.badRequest("work_photo".equals(kind)
          ? "Work samples must be JPG, PNG or WEBP images."
          : "Documents must be JPG, PNG, WEBP or PDF files.");
    }

    byte[] rnd = new byte[6];
    random.nextBytes(rnd);
    String name = System.currentTimeMillis() + "-" + HexFormat.of().formatHex(rnd) + "." + type.ext();
    try { Files.write(dirFor(kind).resolve(name), bytes); } catch (IOException e) { throw new IllegalStateException(e); }
    return name;
  }

  public void delete(String kind, String fileName) {
    try { Files.deleteIfExists(dirFor(kind).resolve(Path.of(fileName).getFileName().toString())); } catch (IOException ignored) { /* already gone */ }
  }

  public Path resolve(String kind, String fileName) {
    return dirFor(kind).resolve(Path.of(fileName).getFileName().toString());
  }
}
