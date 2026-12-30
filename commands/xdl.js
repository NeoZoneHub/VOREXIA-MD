import axios from 'axios';

export const meta = {
    name: 'xdl',
    description: 'Télécharge une vidéo depuis X (Twitter)',
    usage: '.x <lien>',
    category: 'Download'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (args.length === 0) {
            await sock.sendMessage(from, { 
                text: '❌ Utilisation: *.x <lien_tweet>*\n\n💡 Exemple: .x https://x.com/user/status/123456' 
            });
            return;
        }

        const url = args[0];
        if (!url.includes('x.com') && !url.includes('twitter.com')) {
            await sock.sendMessage(from, { text: '❌ Lien X/Twitter invalide.' });
            return;
        }

        await sock.sendMessage(from, { text: '⏳ Analyse du tweet en cours...' });

        const response = await axios.post('https://api.x-downloader.com/request', {
            url: url,
            type: ".mp4"
        }, {
            timeout: 30000,
            headers: {
                'sec-ch-ua': '"Chromium";v="137", "Not/A)Brand";v="24"',
                'sec-ch-ua-platform': '"Android"',
                'Referer': 'https://x-downloader.com/',
                'sec-ch-ua-mobile': '?1',
                'User-Agent': 'Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/137.0.0.0 Mobile Safari/537.36',
                'Content-Type': 'application/json'
            }
        });

        const data = response.data;

        if (!data || !data.filename || !data.host) {
            await sock.sendMessage(from, { text: '❌ Impossible de trouver le lien de la vidéo. Le tweet est peut-être privé ou sans vidéo.' });
            return;
        }

        const videoUrl = `https://${data.host}/${data.filename}`;

        await sock.sendMessage(from, { text: '📥 Envoi de la vidéo...' });

        try {
            await sock.sendMessage(from, {
                video: { url: videoUrl },
                caption: `✅ *Vidéo X téléchargée avec succès !*`,
                mimetype: 'video/mp4'
            });
        } catch (sendErr) {
            console.error('Erreur envoi X:', sendErr.message);
            
            let shortVideoUrl = videoUrl;
            try {
                const tinyRes = await axios.get(`https://tinyurl.com/api-create.php?url=${encodeURIComponent(videoUrl)}`);
                if (tinyRes.data && tinyRes.data.startsWith('http')) {
                    shortVideoUrl = tinyRes.data;
                }
            } catch (e) {}

            await sock.sendMessage(from, { 
                text: `❌ WhatsApp n'a pas pu télécharger la vidéo (fichier trop lourd ou lien expiré).\n\n🔗 Lien direct: ${shortVideoUrl}` 
            });
        }

    } catch (error) {
        console.error('Erreur x:', error.message);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}