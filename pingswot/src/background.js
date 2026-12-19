/*
  Чтение файла-фона по запросу property inspector.

  Движок инспектора не всегда отдаёт содержимое выбранного файла (FileReader
  падает с NotFoundError), поэтому путь можно прочитать здесь — у процесса
  плагина обычный доступ к файловой системе.
*/

import fs from 'node:fs';

const IMAGE_MAX_BYTES = 8 * 1024 * 1024;

// Тип определяется по содержимому, а не по расширению.
export function detectImageMime(buffer) {
  if (buffer.length > 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) return 'image/png';
  if (buffer.length > 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'image/jpeg';
  if (buffer.length > 6 && buffer.toString('latin1', 0, 4) === 'GIF8') return 'image/gif';
  if (buffer.length > 2 && buffer[0] === 0x42 && buffer[1] === 0x4d) return 'image/bmp';
  if (buffer.length > 12 && buffer.toString('latin1', 0, 4) === 'RIFF' && buffer.toString('latin1', 8, 12) === 'WEBP') return 'image/webp';
  const head = buffer.toString('utf8', 0, Math.min(1024, buffer.length)).trim().toLowerCase();
  if (head.startsWith('<') && head.includes('<svg')) return 'image/svg+xml';
  return '';
}

export async function readImageFile(filePath) {
  if (typeof filePath !== 'string' || !filePath.trim()) {
    return { error: 'empty path' };
  }
  const target = filePath.trim();

  let stat;
  try {
    stat = await fs.promises.stat(target);
  } catch (err) {
    return { error: 'not found' };
  }
  if (!stat.isFile()) return { error: 'not a file' };
  if (stat.size > IMAGE_MAX_BYTES) return { error: 'too large' };

  let buffer;
  try {
    buffer = await fs.promises.readFile(target);
  } catch (err) {
    return { error: 'read failed' };
  }

  const mime = detectImageMime(buffer);
  if (!mime) return { error: 'not an image' };

  return { dataUri: `data:${mime};base64,${buffer.toString('base64')}`, mime, size: stat.size };
}
