import fs from 'fs/promises';
import path from 'path';

export async function getCombinedPrompt(folderPath) {
  try {
    const files = await fs.readdir(folderPath);
    let combinedPrompt = "";

    for (const file of files) {
      const filePath = path.join(folderPath, file);
      const stats = await fs.stat(filePath);

      if (stats.isFile() && path.extname(file) === '.txt') {
        const content = await fs.readFile(filePath, 'utf-8');
        combinedPrompt += `-- ${file} --\n${content}\n\n`;
      }
    }

    return combinedPrompt;
  } catch (err) {
    console.error("Error leyendo prompts:", err);
    return "";
  }
}