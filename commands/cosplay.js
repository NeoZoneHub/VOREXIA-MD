import axios from 'axios';

export const meta = {
    name: 'cosplay',
    description: 'Envoie un média cosplay aléatoire (image ou vidéo)',
    usage: '.cosplay',
    category: 'Anime'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        await sock.sendMessage(from, { text: '🔍 Récupération d\'un média cosplay...' });

        const apiUrl = 'https://digix-core.vercel.app/random/cosplay';
        
        const response = await axios.get(apiUrl, {
            timeout: 60000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
        });

        const data = response.data;

        if (!data || !data.succes || !data.donnees) {
            await sock.sendMessage(from, { text: '❌ Réponse invalide de l\'API.' });
            return;
        }

        const mediaData = data.donnees;
        let mediaBuffer = null;
        let mediaType = null;
        let mimetype = null;

        if (mediaData.video && typeof mediaData.video === 'string') {
            const base64Data = mediaData.video.split(',')[1];
            if (base64Data) {
                mediaBuffer = Buffer.from(base64Data, 'base64');
                mediaType = 'video';
                mimetype = 'video/mp4';
            }
        } else if (mediaData.image && typeof mediaData.image === 'string') {
            const base64Data = mediaData.image.split(',')[1];
            if (base64Data) {
                mediaBuffer = Buffer.from(base64Data, 'base64');
                mediaType = 'image';
                mimetype = mediaData.image.includes('png') ? 'image/png' : 'image/jpeg';
            }
        } else if (mediaData.url && typeof mediaData.url === 'string') {
            const mediaRes = await axios.get(mediaData.url, {
                responseType: 'arraybuffer',
                timeout: 30000,
                headers: { 'User-Agent': 'Mozilla/5.0' }
            });
            mediaBuffer = Buffer.from(mediaRes.data);
            mediaType = 'image';
            mimetype = 'image/jpeg';
        }

        if (!mediaBuffer || mediaBuffer.length === 0) {
            await sock.sendMessage(from, { 
                text: `❌ Impossible de récupérer le média.\n\nRéponse brute:\n\`\`\`${JSON.stringify(data).substring(0, 300)}\`\`\`` 
            });
            return;
        }

        const maxSize = 50 * 1024 * 1024;
        if (mediaBuffer.length > maxSize) {
            await sock.sendMessage(from, { text: `❌ Média trop lourd : ${(mediaBuffer.length / 1024 / 1024).toFixed(2)} MB (max 50 MB)` });
            return;
        }

        if (mediaType === 'video') {
            await sock.sendMessage(from, {
                video: mediaBuffer,
                caption: '🎭 *Cosplay*',
                mimetype: mimetype
            });
        } else {
            await sock.sendMessage(from, {
                image: mediaBuffer,
                caption: '🎭 *Cosplay*'
            });
        }

    } catch (error) {
        console.error('Erreur cosplay:', error.message);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}