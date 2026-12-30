import axios from 'axios';

export const meta = {
    name: 'konachan',
    description: 'Envoie une image anime Konachan aléatoire (SFW)',
    usage: '.konachan',
    category: 'Anime'
};

const API_URL = 'https://konachan.net/post.json?limit=1&tags=rating:safe&order:random';

const HEADERS = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
    'Accept': 'application/json, text/plain, */*',
    'Referer': 'https://konachan.net/',
    'Origin': 'https://konachan.net'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const response = await axios.get(API_URL, {
            headers: HEADERS,
            timeout: 30000
        });

        if (!response.data || !Array.isArray(response.data) || response.data.length === 0) {
            await sock.sendMessage(from, { text: '❌ Aucune image trouvée.' });
            return;
        }

        const post = response.data[0];
        
        const imageUrl = post.sample_url || post.jpeg_url || post.preview_url;

        if (!imageUrl || typeof imageUrl !== 'string') {
            await sock.sendMessage(from, { text: '❌ URL de l\'image invalide.' });
            return;
        }

        await sock.sendMessage(from, { text: '🔍 Récupération de l\'image...' });

        const imageResponse = await axios.get(imageUrl, {
            responseType: 'arraybuffer',
            headers: {
                'User-Agent': HEADERS['User-Agent'],
                'Accept': 'image/avif,image/webp,image/apng,image/svg+xml,image/*,*/*;q=0.8',
                'Referer': 'https://konachan.net/'
            },
            timeout: 45000
        });

        const imageBuffer = Buffer.from(imageResponse.data);

        if (!imageBuffer || imageBuffer.length === 0) {
            await sock.sendMessage(from, { text: '❌ Image vide reçue.' });
            return;
        }

        const maxImageSize = 5 * 1024 * 1024;
        if (imageBuffer.length > maxImageSize) {
            await sock.sendMessage(from, { text: `❌ Image trop lourde : ${(imageBuffer.length / 1024 / 1024).toFixed(2)} MB (max 5 MB)` });
            return;
        }

        await sock.sendMessage(from, {
            image: imageBuffer,
            caption: '🌸 *Konachan*'
        });

    } catch (error) {
        console.error('Erreur konachan:', error.message);

        if (error.response?.status === 403) {
            await sock.sendMessage(from, { text: '❌ Accès refusé par Konachan (protection Cloudflare). Réessayez plus tard.' });
        } else if (error.response?.status === 404) {
            await sock.sendMessage(from, { text: '❌ Image introuvable sur le serveur de Konachan.' });
        } else if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
            await sock.sendMessage(from, { text: '❌ Délai d\'attente dépassé. L\'image est peut-être trop lourde. Réessayez.' });
        } else {
            await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
        }
    }
}