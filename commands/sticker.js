import { downloadMediaMessage } from '@whiskeysockets/baileys';
import { Sticker, StickerTypes } from 'wa-sticker-formatter';
import sharp from 'sharp';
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
    name: 'sticker',
    description: 'Convertit une image ou vidéo en sticker',
    usage: '.sticker (en répondant à une image/vidéo)',
    category: 'Général'
};

const QUOTES = [
    'Le plus fort est souvent celui qui se bat en silence',
    'J\'ai grandi dans la technologie et je mourrai en la créant',
    'Le succès appartient à ceux qui osent commencer',
    'Chaque ligne de code est une victoire silencieuse',
    'Innovate, Automate, Simplify'
];

function getRandomQuote() {
    return QUOTES[Math.floor(Math.random() * QUOTES.length)];
}

async function processImage(buffer, packName) {
    const sticker = new Sticker(buffer, {
        pack: packName,
        author: 'NEXORA MD',
        type: StickerTypes.FULL,
        quality: 70
    });
    let result = await sticker.toBuffer();
    
    if (result.length > 1024 * 1024) {
        const compressed = await sharp(buffer)
            .resize(512, 512, { fit: 'inside', withoutEnlargement: true })
            .webp({ quality: 50 })
            .toBuffer();
        const sticker2 = new Sticker(compressed, {
            pack: packName,
            author: 'NEXORA MD',
            type: StickerTypes.FULL,
            quality: 50
        });
        result = await sticker2.toBuffer();
    }
    
    return result;
}

async function processVideo(buffer, packName) {
    const inputPath = path.join(tempDir, `vid_in_${Date.now()}.mp4`);
    const outputPath = path.join(tempDir, `vid_out_${Date.now()}.webp`);

    fs.writeFileSync(inputPath, buffer);

    try {
        await new Promise((resolve, reject) => {
            ffmpeg(inputPath)
                .outputOptions([
                    '-vcodec libwebp',
                    '-vf scale=320:320:force_original_aspect_ratio=decrease,fps=12',
                    '-lossless 0',
                    '-compression_level 6',
                    '-q:v 50',
                    '-loop 0',
                    '-preset default',
                    '-an',
                    '-vsync 0',
                    '-t 3'
                ])
                .on('end', resolve)
                .on('error', reject)
                .save(outputPath);
        });

        let outputBuffer = fs.readFileSync(outputPath);

        if (outputBuffer.length > 1024 * 1024) {
            const outputPath2 = path.join(tempDir, `vid_out2_${Date.now()}.webp`);
            await new Promise((resolve, reject) => {
                ffmpeg(inputPath)
                    .outputOptions([
                        '-vcodec libwebp',
                        '-vf scale=240:240:force_original_aspect_ratio=decrease,fps=8',
                        '-lossless 0',
                        '-compression_level 6',
                        '-q:v 30',
                        '-loop 0',
                        '-preset default',
                        '-an',
                        '-vsync 0',
                        '-t 2'
                    ])
                    .on('end', resolve)
                    .on('error', reject)
                    .save(outputPath2);
            });
            outputBuffer = fs.readFileSync(outputPath2);
            fs.unlinkSync(outputPath2);
        }

        if (outputBuffer.length > 1024 * 1024) {
            const outputPath3 = path.join(tempDir, `vid_out3_${Date.now()}.webp`);
            await new Promise((resolve, reject) => {
                ffmpeg(inputPath)
                    .outputOptions([
                        '-vcodec libwebp',
                        '-vf scale=200:200:force_original_aspect_ratio=decrease,fps=6',
                        '-lossless 0',
                        '-compression_level 6',
                        '-q:v 20',
                        '-loop 0',
                        '-preset default',
                        '-an',
                        '-vsync 0',
                        '-t 2'
                    ])
                    .on('end', resolve)
                    .on('error', reject)
                    .save(outputPath3);
            });
            outputBuffer = fs.readFileSync(outputPath3);
            fs.unlinkSync(outputPath3);
        }

        return outputBuffer;
    } finally {
        if (fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
        if (fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
    }
}

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const ctx = messages.message?.extendedTextMessage?.contextInfo
                  || messages.message?.imageMessage?.contextInfo
                  || messages.message?.videoMessage?.contextInfo;
        const quotedMsg = ctx?.quotedMessage;

        let mediaMsg = null;
        let mediaType = null;

        if (quotedMsg) {
            if (quotedMsg.imageMessage) {
                mediaMsg = { key: messages.key, message: quotedMsg };
                mediaType = 'image';
            } else if (quotedMsg.videoMessage) {
                mediaMsg = { key: messages.key, message: quotedMsg };
                mediaType = 'video';
            }
        } else {
            if (messages.message.imageMessage) {
                mediaMsg = messages;
                mediaType = 'image';
            } else if (messages.message.videoMessage) {
                mediaMsg = messages;
                mediaType = 'video';
            }
        }

        if (!mediaMsg || !mediaType) {
            await sock.sendMessage(from, { text: '❌ Répondez à une image ou vidéo avec *.sticker*.' });
            return;
        }

        await sock.sendMessage(from, { text: '🎨 Création du sticker...' });

        const buffer = await downloadMediaMessage(
            mediaMsg,
            'buffer',
            { logger: console },
            { logger: console, reuploadRequest: sock.updateMediaMessage }
        );

        if (!buffer || buffer.length === 0) {
            await sock.sendMessage(from, { text: '❌ Impossible de télécharger le média.' });
            return;
        }

        const packName = getRandomQuote();
        let stickerBuffer;

        if (mediaType === 'image') {
            stickerBuffer = await processImage(buffer, packName);
        } else {
            stickerBuffer = await processVideo(buffer, packName);
        }

        if (!stickerBuffer || stickerBuffer.length > 1024 * 1024) {
            await sock.sendMessage(from, { text: '❌ Impossible de réduire sous 1 MB. Essayez avec un média plus léger.' });
            return;
        }

        await sock.sendMessage(from, { sticker: stickerBuffer });

    } catch (error) {
        console.error('Erreur sticker:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}