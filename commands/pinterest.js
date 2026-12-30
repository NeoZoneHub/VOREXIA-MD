import axios from 'axios';

export const meta = {
    name: 'pinterest',
    description: 'Télécharge une image ou une vidéo depuis un lien Pinterest',
    usage: '.pinterest <lien>',
    category: 'Download'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (args.length === 0) {
            await sock.sendMessage(from, { 
                text: '❌ Utilisation: *.pinterest <lien Pinterest>*\n\n💡 Exemple: .pinterest https://pin.it/xxxxx' 
            });
            return;
        }

        const pinUrl = args[0];
        if (!pinUrl.includes('pinterest.com') && !pinUrl.includes('pin.it')) {
            await sock.sendMessage(from, { text: '❌ Lien Pinterest invalide.' });
            return;
        }

        await sock.sendMessage(from, { text: '📥 Analyse du lien Pinterest...' });

        let mediaUrl = null;
        let isVideo = false;
        let title = 'Pinterest Media';

        try {
            const apiUrl = `https://api.siputzx.my.id/api/d/pinterest?url=${encodeURIComponent(pinUrl)}`;
            const response = await axios.get(apiUrl, { 
                timeout: 30000,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                }
            });

            const data = response.data;

            if (data && data.data) {
                const result = data.data;
                mediaUrl = result.video || result.image || result.url;
                isVideo = !!result.video;
                if (result.title) title = result.title;
            } else if (data && data.result) {
                mediaUrl = data.result.url || data.result.video;
                isVideo = !!data.result.video;
                if (data.result.title) title = data.result.title;
            }
        } catch (apiErr) {
            console.log('API Siputzx échouée, tentative de scraping direct...');
        }

        if (!mediaUrl) {
            try {
                const response = await axios.get(pinUrl, {
                    timeout: 30000,
                    headers: {
                        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
                        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8'
                    }
                });

                const html = response.data;

                const videoMatch = html.match(/"url":"(https:\/\/v1\.pinimg\.com\/videos\/[^"]+\.mp4)"/);
                const imageMatch = html.match(/"url":"(https:\/\/i\.pinimg\.com\/originals\/[^"]+\.(?:jpg|png|jpeg|gif))"/);
                const titleMatch = html.match(/<meta property="og:title" content="([^"]+)"/);

                if (titleMatch) title = titleMatch[1];

                if (videoMatch) {
                    mediaUrl = videoMatch[1].replace(/\\u002F/g, '/');
                    isVideo = true;
                } else if (imageMatch) {
                    mediaUrl = imageMatch[1].replace(/\\u002F/g, '/');
                    isVideo = false;
                }
            } catch (scrapeErr) {
                console.log('Scraping direct échoué aussi.');
            }
        }

        if (!mediaUrl) {
            await sock.sendMessage(from, { text: '❌ Impossible de trouver le média. Le lien est peut-être privé ou invalide.' });
            return;
        }

        await sock.sendMessage(from, { text: '📥 Téléchargement du fichier...' });

        try {
            const mediaRes = await axios.get(mediaUrl, {
                responseType: 'arraybuffer',
                timeout: 120000,
                maxContentLength: 100 * 1024 * 1024,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                }
            });

            const mediaBuffer = Buffer.from(mediaRes.data);
            const contentType = mediaRes.headers['content-type'] || '';

            if (!mediaBuffer || mediaBuffer.length === 0) {
                await sock.sendMessage(from, { text: '❌ Média vide reçu.' });
                return;
            }

            if (!contentType.includes('image') && !contentType.includes('video') && !contentType.includes('octet-stream')) {
                await sock.sendMessage(from, { text: '❌ Le lien ne pointe pas vers un fichier média valide.' });
                return;
            }

            const caption = `📌 *Pinterest*\n\n📝 ${title.substring(0, 100)}\n✅ Média téléchargé !`;

            if (isVideo) {
                await sock.sendMessage(from, {
                    video: mediaBuffer,
                    caption: caption,
                    mimetype: 'video/mp4'
                });
            } else {
                await sock.sendMessage(from, {
                    image: mediaBuffer,
                    caption: caption
                });
            }

        } catch (downloadErr) {
            console.error('Erreur téléchargement média:', downloadErr.message);
            await sock.sendMessage(from, { 
                text: `❌ Impossible de télécharger le fichier.\n\n🔗 Lien direct: ${mediaUrl}` 
            });
        }

    } catch (error) {
        console.error('Erreur pinterest:', error.message);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}