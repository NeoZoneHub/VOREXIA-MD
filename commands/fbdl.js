import axios from 'axios';

export const meta = {
    name: 'fbdl',
    description: 'Télécharge une vidéo depuis Facebook',
    usage: '.fbdl <lien>',
    category: 'Download'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (args.length === 0) {
            await sock.sendMessage(from, { 
                text: '❌ Utilisation: *.fb <lien Facebook>*\n\n💡 Exemple: .fb https://www.facebook.com/watch/?v=123456789' 
            });
            return;
        }

        const fbUrl = args[0];
        if (!fbUrl.includes('facebook.com') && !fbUrl.includes('fb.watch')) {
            await sock.sendMessage(from, { text: '❌ Lien Facebook invalide.' });
            return;
        }

        await sock.sendMessage(from, { text: '⏳ Récupération de la vidéo...' });

        const apiUrl = `https://digix-core.vercel.app/downloader/fbdl?url=${encodeURIComponent(fbUrl)}`;
        
        const response = await axios.get(apiUrl, {
            timeout: 30000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
        });

        const data = response.data;

        if (!data || !data.succes || !data.donnees || !data.donnees.qualites) {
            await sock.sendMessage(from, { text: '❌ Impossible de récupérer la vidéo. Le lien est peut-être privé ou invalide.' });
            return;
        }

        const titre = data.donnees.titre || 'Vidéo Facebook';
        const videoUrl = data.donnees.qualites.HD || data.donnees.qualites.SD;

        if (!videoUrl) {
            await sock.sendMessage(from, { text: '❌ Aucun lien de téléchargement trouvé dans la réponse.' });
            return;
        }

        await sock.sendMessage(from, { text: '📥 Téléchargement du fichier...' });

        try {
            const videoRes = await axios.get(videoUrl, {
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
                caption: `📘 *${titre}*\n\n📦 Taille: ${sizeMb} MB\n✅ Vidéo téléchargée avec succès !`,
                mimetype: 'video/mp4'
            });

        } catch (downloadErr) {
            console.error('Erreur téléchargement FB:', downloadErr.message);
            await sock.sendMessage(from, { 
                text: `❌ Impossible de télécharger la vidéo.\n\n🔗 Lien direct: ${videoUrl}` 
            });
        }

    } catch (error) {
        console.error('Erreur fb:', error.message);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}