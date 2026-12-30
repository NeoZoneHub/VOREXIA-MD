import { downloadMediaMessage } from '@whiskeysockets/baileys';
import axios from 'axios';
import FormData from 'form-data';

export const meta = {
    name: 'url',
    description: 'Convertit un média en lien catbox.moe',
    usage: '.url (en répondant à un média)',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const ctx = messages.message?.extendedTextMessage?.contextInfo
                  || messages.message?.imageMessage?.contextInfo
                  || messages.message?.videoMessage?.contextInfo
                  || messages.message?.audioMessage?.contextInfo;
        const quotedMsg = ctx?.quotedMessage;

        let mediaMsg = null;
        let mediaType = null;

        if (quotedMsg) {
            const types = ['imageMessage', 'videoMessage', 'audioMessage', 'documentMessage'];
            const found = Object.keys(quotedMsg).find(k => types.includes(k));
            if (found) {
                mediaMsg = { message: quotedMsg };
                mediaType = found.replace('Message', '');
            }
        } else {
            const currentTypes = ['imageMessage', 'videoMessage', 'audioMessage', 'documentMessage'];
            const found = currentTypes.find(k => messages.message[k]);
            if (found) {
                mediaMsg = messages;
                mediaType = found.replace('Message', '');
            }
        }

        if (!mediaMsg || !mediaType) {
            await sock.sendMessage(from, { text: '❌ Répondez à un média avec *.url*.' });
            return;
        }

        await sock.sendMessage(from, { text: '📥 Téléchargement...' });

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

        const ext = mediaType === 'image' ? 'jpg'
                  : mediaType === 'video' ? 'mp4'
                  : mediaType === 'audio' ? 'mp3' : 'bin';

        await sock.sendMessage(from, { text: '☁️ Envoi vers Litterbox...' });

        const form = new FormData();
        form.append('reqtype', 'fileupload');
        form.append('time', '72h');
        form.append('fileToUpload', buffer, {
            filename: `media_${Date.now()}.${ext}`,
            contentType: mediaType === 'image' ? 'image/jpeg'
                      : mediaType === 'video' ? 'video/mp4'
                      : mediaType === 'audio' ? 'audio/mpeg'
                      : 'application/octet-stream'
        });

        const response = await axios.post(
            'https://litterbox.catbox.moe/resources/internals/api.php',
            form,
            {
                headers: form.getHeaders(),
                maxBodyLength: Infinity,
                maxContentLength: Infinity,
                timeout: 120000
            }
        );

        const url = typeof response.data === 'string' ? response.data.trim() : '';

        if (!url || !url.startsWith('https://')) {
            await sock.sendMessage(from, { text: `❌ Échec. Réponse: ${url || 'vide'}` });
            return;
        }

        const sizeMb = (buffer.length / (1024 * 1024)).toFixed(2);

        await sock.sendMessage(from, {
            text: `✅ *Lien généré !*\n\n📎 ${mediaType}\n📦 ${sizeMb} MB\n⏳ Expire dans 72h\n\n🔗 ${url}`
        });

    } catch (error) {
        console.error('Erreur url:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}