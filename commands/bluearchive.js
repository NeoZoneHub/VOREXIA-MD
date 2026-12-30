import axios from 'axios';

export const meta = {
    name: 'bluearchive',
    description: 'Envoie une image aléatoire de Blue Archive',
    usage: '.bluearchive',
    category: 'Anime'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        await sock.sendMessage(from, { text: '🔍 Récupération de l\'image...' });

        const apiUrl = 'https://digix-core.vercel.app/random/bluearchive';
        
        const response = await axios.get(apiUrl, {
            timeout: 30000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
        });

        const data = response.data;

        if (!data || !data.succes || !data.image) {
            await sock.sendMessage(from, { text: '❌ Réponse invalide de l\'API.' });
            return;
        }

        const base64Data = data.image.split(',')[1];

        if (!base64Data) {
            await sock.sendMessage(from, { text: '❌ Format Base64 invalide.' });
            return;
        }

        const imageBuffer = Buffer.from(base64Data, 'base64');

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
            caption: '📘 *Blue Archive*'
        });

    } catch (error) {
        console.error('Erreur bluearchive:', error.message);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}