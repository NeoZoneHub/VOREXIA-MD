import { downloadMediaMessage } from '@whiskeysockets/baileys';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegPath from 'ffmpeg-static';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const tempDir = path.join(__dirname, '..', 'temp');

if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
}

if (ffmpegPath) {
    ffmpeg.setFfmpegPath(ffmpegPath);
}

export const meta = {
    name: 'toimg',
    description: 'Convertit un sticker (statique ou animé) en image ou vidéo',
    usage: '.toimg (en répondant à un sticker)',
    category: 'Général'
};

async function convertStickerToMedia(inputPath, isAnimated) {
    if (!isAnimated) {
        const outputPath = path.join(tempDir, `out_${Date.now()}.png`);
        await new Promise((resolve, reject) => {
            ffmpeg(inputPath)
                .outputOptions(['-vframes 1'])
                .on('end', resolve)
                .on('error', reject)
                .save(outputPath);
        });
        return { type: 'image', path: outputPath };
    } else {
        const outputPath = path.join(tempDir, `out_${Date.now()}.mp4`);
        await new Promise((resolve, reject) => {
            ffmpeg(inputPath)
                .inputOptions(['-vcodec libwebp'])
                .outputOptions([
                    '-movflags faststart',
                    '-pix_fmt yuv420p',
                    '-vf scale=trunc(iw/2)*2:trunc(ih/2)*2',
                    '-vcodec libx264'
                ])
                .on('end', resolve)
                .on('error', reject)
                .save(outputPath);
        });
        return { type: 'video', path: outputPath };
    }
}

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const ctx = messages.message?.extendedTextMessage?.contextInfo;
        const quotedMsg = ctx?.quotedMessage;

        if (!quotedMsg || !quotedMsg.stickerMessage) {
            await sock.sendMessage(from, { text: '❌ Répondez à un sticker avec *.toimg*.' });
            return;
        }

        const stickerMsg = quotedMsg.stickerMessage;
        const isAnimated = stickerMsg.isAnimated || false;

        await sock.sendMessage(from, { text: '🔄 Conversion en cours...' });

        const buffer = await downloadMediaMessage(
            { key: messages.key, message: quotedMsg },
            'buffer',
            { logger: console },
            { logger: console, reuploadRequest: sock.updateMediaMessage }
        );

        if (!buffer || buffer.length === 0) {
            await sock.sendMessage(from, { text: '❌ Impossible de télécharger le sticker.' });
            return;
        }

        const inputPath = path.join(tempDir, `in_${Date.now()}.webp`);
        fs.writeFileSync(inputPath, buffer);

        try {
            const result = await convertStickerToMedia(inputPath, isAnimated);

            if (result.type === 'image') {
                const imgBuffer = fs.readFileSync(result.path);
                await sock.sendMessage(from, {
                    image: imgBuffer,
                    caption: '✅ Sticker converti en image'
                });
                fs.unlinkSync(result.path);
            } else {
                const vidBuffer = fs.readFileSync(result.path);
                await sock.sendMessage(from, {
                    video: vidBuffer,
                    caption: '✅ Sticker animé converti en vidéo',
                    mimetype: 'video/mp4'
                });
                fs.unlinkSync(result.path);
            }
        } finally {
            if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
        }

    } catch (error) {
        console.error('Erreur toimg:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}