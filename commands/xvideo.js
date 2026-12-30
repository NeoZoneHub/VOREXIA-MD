import axios from 'axios';

export const meta = {
    name: 'xvideos',
    description: 'Envoie une vidéo NSFW aléatoire',
    usage: '.xvideos',
    category: 'Anime'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        await sock.sendMessage(from, { text: '🔍 Récupération de la vidéo...' });

        const res = await axios.get('https://apis.prexzyvilla.site/random/anhvideonsfw', {
            timeout: 30000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
            }
        });

        const vidUrl = res.data?.message || res.data?.url || res.data?.video;

        if (!vidUrl || typeof vidUrl !== 'string') {
            await sock.sendMessage(from, { text: '❌ Impossible de récupérer la vidéo.' });
            return;
        }

        await sock.sendMessage(from, {
            video: { url: vidUrl },
            caption: '🔞 *Xvideo*\n\n⚠️ _Contenu réservé aux adultes (18+)._',
            mimetype: 'video/mp4'
        });

    } catch (error) {
        console.error('Erreur xvideos:', error.message);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}