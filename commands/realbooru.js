import axios from 'axios';

export const meta = {
    name: 'realbooru',
    description: 'Recherche et envoie des images NSFW depuis RealBooru',
    usage: '.realbooru <tags>',
    category: 'Anime'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const query = args.join(' ').trim();

        if (!query) {
            await sock.sendMessage(from, { 
                text: '❌ Utilisation: *.realbooru <tags>*\n\n💡 Exemple: .realbooru 1girl' 
            });
            return;
        }

        await sock.sendMessage(from, { 
            text: `🔍 Recherche d'images pour *${query}*...` 
        });

        const apiUrl = `https://christus-api.vercel.app/nsfw/RealBooru?query=${encodeURIComponent(query)}&limit=5`;
        const response = await axios.get(apiUrl, { timeout: 20000 });

        if (!response.data || !response.data.status || !Array.isArray(response.data.results) || response.data.results.length === 0) {
            await sock.sendMessage(from, { text: '❌ Aucune image trouvée.' });
            return;
        }

        const results = response.data.results.slice(0, 5);
        let sent = 0;

        for (const item of results) {
            if (!item.imageUrl) continue;

            try {
                const imageRes = await axios.get(item.imageUrl, {
                    responseType: 'arraybuffer',
                    timeout: 30000,
                    maxContentLength: 10 * 1024 * 1024,
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                        'Referer': 'https://realbooru.com/'
                    }
                });

                const imageBuffer = Buffer.from(imageRes.data);

                if (!imageBuffer || imageBuffer.length === 0) continue;

                const title = item.title ? item.title.substring(0, 100) : '';
                const caption = `🔞 *RealBooru*\n\n🔍 ${query}\n${title ? `📝 ${title}\n` : ''}🔗 ${item.postUrl || ''}`;

                await sock.sendMessage(from, {
                    image: imageBuffer,
                    caption: caption
                });

                sent++;
                await new Promise(r => setTimeout(r, 1500));
            } catch (err) {
                console.error('Erreur envoi image:', err.message);
                continue;
            }
        }

        if (sent === 0) {
            await sock.sendMessage(from, { text: '❌ Impossible d\'envoyer les images.' });
        }

    } catch (error) {
        console.error('Erreur realbooru:', error.message);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}