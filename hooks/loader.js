import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function loadHooks() {
    const hooks = [];
    try {
        const files = fs.readdirSync(__dirname).filter(f => f.endsWith('.js') && f !== 'loader.js');
        for (const file of files) {
            try {
                const mod = await import(`file://${path.join(__dirname, file)}`);
                if (mod.default) {
                    hooks.push({ file, execute: mod.default });
                    console.log(`🪝 Hook chargé: ${file}`);
                }
            } catch (err) {
                console.error(`❌ Erreur chargement hook ${file}:`, err.message);
            }
        }
    } catch (err) {
        console.error('Error loading hooks:', err);
    }
    return hooks;
}