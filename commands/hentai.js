import axios from 'axios';

export const meta = {
    name: 'hentai',
    description: 'Envoie une vidéo hentai aléatoire (NSFW)',
    usage: '.hentai',
    category: 'Anime'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const apiUrl = 'https://draculazyx-xyzdrac.hf.space/api/hentai';
        
        const response = await axios.get(apiUrl, {
            timeout: 30000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
                'Accept': 'application/json'
            }
        });

        const data = response.data;

        if (data && data.videoUrl) {
            const videoUrl = data.videoUrl;
            const title = data.title || 'Sans titre';
            const description = data.description || 'Aucune description';
            const resolution = data.resolution || 'Inconnue';
            const thumbnailUrl = data.thumbnailUrl;

            const caption = `
🎥 *Titre:* ${title}

📑 *Description:* ${description}

🖼️ *Résolution:* ${resolution}

⚠️ *AVERTISSEMENT:* Contenu pour adultes (NSFW).`;

            await sock.sendMessage(from, {
                video: { url: videoUrl },
                caption: caption,
                footer: 'VØRΞXIA | NSFW Content',
                mimetype: 'video/mp4'
            });

        } else {
            await sock.sendMessage(from, { 
                text: '❌ Impossible de récupérer la vidéo. L\'API n\'a pas renvoyé de lien valide.' 
            });
        }

    } catch (error) {
        console.error('Erreur hentai:', error.message);
        
        if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
            await sock.sendMessage(from, { text: '❌ Délai d\'attente dépassé. Réessayez.' });
        } else if (error.response && error.response.status === 404) {
            await sock.sendMessage(from, { text: '❌ API introuvable ou service indisponible.' });
        } else {
            await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
        }
    }
}