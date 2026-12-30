import axios from 'axios';
import archiver from 'archiver';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const tempDir = path.join(__dirname, '..', 'temp');

if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
}

export const meta = {
    name: 'getsrc',
    description: 'Récupère le code source d\'un site et l\'envoie en ZIP',
    usage: '.getsrc <url>',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (args.length === 0) {
            await sock.sendMessage(from, { text: '❌ Utilisation: *.getsrc <url>*' });
            return;
        }

        let url = args[0];
        if (!url.startsWith('http://') && !url.startsWith('https://')) {
            url = 'https://' + url;
        }

        await sock.sendMessage(from, { text: `🔍 Analyse de *${url}*...` });

        const domain = new URL(url).hostname;
        const zipPath = path.join(tempDir, `source_${domain}_${Date.now()}.zip`);
        const output = fs.createWriteStream(zipPath);
        const archive = archiver('zip', { zlib: { level: 9 } });

        const zipPromise = new Promise((resolve, reject) => {
            output.on('close', resolve);
            archive.on('error', reject);
            archive.pipe(output);
        });

        let html = '';
        try {
            const response = await axios.get(url, {
                timeout: 30000,
                headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
            });
            html = response.data;
        } catch (err) {
            await sock.sendMessage(from, { text: `❌ Impossible d'accéder au site: ${err.message}` });
            return;
        }

        archive.append(html, { name: 'index.html' });

        const linkRegex = /(?:href|src)="([^"]+)"/g;
        const matches = new Set();
        let match;

        while ((match = linkRegex.exec(html)) !== null) {
            let link = match[1];
            if (link.startsWith('#') || link.startsWith('javascript:') || link.startsWith('mailto:')) continue;
            
            if (link.startsWith('//')) link = 'https:' + link;
            else if (!link.startsWith('http')) link = new URL(link, url).href;
            
            if (link.match(/\.(css|js|png|jpg|jpeg|gif|svg|webp|json)$/i)) {
                matches.add(link);
            }
        }

        const uniqueLinks = Array.from(matches).slice(0, 20);

        if (uniqueLinks.length === 0) {
            await sock.sendMessage(from, { text: '⚠️ Aucun fichier secondaire détecté.' });
            archive.finalize();
            await zipPromise;
            fs.unlinkSync(zipPath);
            return;
        }

        await sock.sendMessage(from, { text: `📦 Téléchargement de ${uniqueLinks.length} fichiers...` });

        for (const fileUrl of uniqueLinks) {
            try {
                const fileRes = await axios.get(fileUrl, {
                    responseType: 'arraybuffer',
                    timeout: 20000,
                    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
                });

                const fileBuffer = Buffer.from(fileRes.data);
                if (fileBuffer.length > 10 * 1024 * 1024) continue;

                const urlObj = new URL(fileUrl);
                let fileName = urlObj.pathname.split('/').pop() || 'fichier';
                if (!fileName.includes('.')) fileName += '.txt';

                archive.append(fileBuffer, { name: fileName });

            } catch (e) {
                console.error(`Erreur ${fileUrl}:`, e.message);
            }
        }

        await sock.sendMessage(from, { text: '🗜️ Création de l\'archive ZIP...' });

        archive.finalize();
        await zipPromise;

        const zipBuffer = fs.readFileSync(zipPath);

        await sock.sendMessage(from, {
            document: zipBuffer,
            fileName: `${domain}_source.zip`,
            mimetype: 'application/zip',
            caption: `📄 *Code source de ${domain}*\n\n📦 Taille: ${(zipBuffer.length / 1024).toFixed(2)} KB\n⚠️ Note: Seul le frontend est inclus. Le code backend est inaccessible.`
        });

        fs.unlinkSync(zipPath);

    } catch (error) {
        console.error('Erreur getsrc:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}