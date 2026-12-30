import axios from 'axios';

export const meta = {
    name: 'yt',
    description: 'Télécharge une vidéo YouTube en MP4',
    usage: '.yt <lien> | .yt <qualité> <lien>',
    category: 'Download'
};

const API_KEY = "ef10f12ba2f1d8d9a7faab45b481e1feb66010b4eb16e3efd5d36f6b6edcbdea"; 
const API_BASE_URL = "https://back.asitha.top/api";
const ENDPOINT = "/ytapi";

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (args.length === 0) {
            await sock.sendMessage(from, { 
                text: `╔═════════════════════════════╗
   📺 *YOUTUBE DOWNLOADER*
╚═════════════════════════════╝

📌 *Utilisation:*
*.yt <lien>*
Télécharge en 360p par défaut.

*.yt <qualité> <lien>*
Qualités: 144, 360, 480, 720, 1080

💡 *Exemples:*
.yt https://youtu.be/xxxxx
.yt 720 https://youtu.be/xxxxx` 
            });
            return;
        }

        let quality = "360";
        let ytUrl = args[0];

        if (['144', '360', '480', '720', '1080'].includes(args[0])) {
            quality = args[0];
            ytUrl = args[1];
        }

        if (!ytUrl || (!ytUrl.includes('youtube.com') && !ytUrl.includes('youtu.be'))) {
            await sock.sendMessage(from, { text: '❌ Lien YouTube invalide.' });
            return;
        }

        await sock.sendMessage(from, { text: `⏳ Récupération de la vidéo en *${quality}p*...` });

        const params = {
            url: ytUrl,
            fo: "1",
            qu: quality
        };

        const response = await axios.get(`${API_BASE_URL}${ENDPOINT}`, {
            params: params,
            headers: {
                'Authorization': `Bearer ${API_KEY}`
            },
            timeout: 30000
        });

        const data = response.data;
        
        if (!data) {
            await sock.sendMessage(from, { text: '❌ Réponse vide de l\'API.' });
            return;
        }

        let downloadUrl = null;
        let title = 'Vidéo YouTube';

        if (data.downloadData && data.downloadData.url) {
            downloadUrl = data.downloadData.url;
        } else if (data.download_url) {
            downloadUrl = data.download_url;
        } else if (data.url && data.url.startsWith('http')) {
            downloadUrl = data.url;
        }

        if (!downloadUrl) {
            await sock.sendMessage(from, { 
                text: `❌ Impossible de trouver le lien de téléchargement.\n\nRéponse brute:\n\`\`\`${JSON.stringify(data).substring(0, 400)}\`\`\`` 
            });
            return;
        }

        await sock.sendMessage(from, { text: '📥 Téléchargement du fichier en cours...' });

        try {
            const videoRes = await axios.get(downloadUrl, {
                responseType: 'arraybuffer',
                timeout: 180000,
                maxContentLength: 100 * 1024 * 1024,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
                }
            });

            const videoBuffer = Buffer.from(videoRes.data);

            if (!videoBuffer || videoBuffer.length === 0) {
                await sock.sendMessage(from, { text: '❌ Vidéo vide reçue.' });
                return;
            }

            const sizeMb = (videoBuffer.length / (1024 * 1024)).toFixed(2);

            await sock.sendMessage(from, {
                video: videoBuffer,
                caption: `📺 *${title}*\n\n🎬 Qualité: ${quality}p\n📦 Taille: ${sizeMb} MB\n✅ Téléchargé avec succès !`,
                mimetype: 'video/mp4'
            });

        } catch (downloadErr) {
            console.error('Erreur téléchargement YT:', downloadErr.message);
            await sock.sendMessage(from, { 
                text: `❌ Impossible de télécharger la vidéo.\n\n🔗 Lien direct: ${downloadUrl}` 
            });
        }

    } catch (error) {
        console.error('Erreur yt:', error.message);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}