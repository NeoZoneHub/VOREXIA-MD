import axios from 'axios';

export const meta = {
    name: 'neko',
    description: 'Envoie une image anime Neko aléatoire (SFW)',
    usage: '.neko',
    category: 'Anime'
};

const API_URL = 'https://nekos.best/api/v2/neko';

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const response = await axios.get(API_URL, {
            proxy: false,
            headers: {
                'User-Agent': 'VorexiaBot/1.0 (https://github.com/digital-crew-243)',
                'Accept': 'application/json'
            },
            timeout: 30000
        });

        if (!response.data || !response.data.results || !response.data.results[0] || !response.data.results[0].url) {
            await sock.sendMessage(from, { text: '❌ Réponse invalide de l\'API.' });
            return;
        }

        const imageUrl = response.data.results[0].url;

        await sock.sendMessage(from, { text: '🔍 Récupération de l\'image...' });

        const imageResponse = await axios.get(imageUrl, {
            proxy: false,
            responseType: 'arraybuffer',
            headers: {
                'User-Agent': 'VorexiaBot/1.0 (https://github.com/digital-crew-243)',
                'Accept': 'image/*'
            },
            timeout: 30000
        });

        const imageBuffer = Buffer.from(imageResponse.data);

        if (!imageBuffer || imageBuffer.length === 0) {
            await sock.sendMessage(from, { text: '❌ Image vide reçue.' });
            return;
        }

        const maxImageSize = 5 * 1024 * 1024;
        if (imageBuffer.length > maxImageSize) {
            await sock.sendMessage(from, { text: `❌ Image trop lourde : ${(imageBuffer.length / 1024 / 1024).toFixed(2)} MB` });
            return;
        }

        await sock.sendMessage(from, {
            image: imageBuffer,
            caption: '🐱 *Neko*'
        });

    } catch (error) {
        console.error('Erreur neko:', error.message);
        
        if (error.response?.status === 407) {
            await sock.sendMessage(from, { text: '❌ Erreur de proxy sur le serveur. Impossible de contacter l\'API.' });
        } else if (error.response?.status === 403) {
            await sock.sendMessage(from, { text: '❌ Accès refusé par Nekos.best (User-Agent bloqué).' });
        } else {
            await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
        }
    }
}