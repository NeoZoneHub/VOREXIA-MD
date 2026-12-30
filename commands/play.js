import axios from 'axios';
import yt from '@denzy-official/youtube_scraper';

export const meta = {
    name: 'play',
    description: 'Recherche et envoie une musique depuis YouTube',
    usage: '.play <recherche>',
    category: 'Download'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const query = args.join(' ').trim();

        if (!query) {
            await sock.sendMessage(from, { 
                text: '❌ Utilisation: *.play <nom_du_titre_ou_artiste>*\n\n💡 Exemple: .play Faded Alan Walker' 
            });
            return;
        }

        await sock.sendMessage(from, { text: `🔍 Recherche de *${query}*...` });

        let result = null;

        try {
            result = await yt.ytmp3(query);
        } catch (searchErr) {
            console.error('Erreur recherche ytmp3:', searchErr.message);
        }

        if (!result || !result.status || !result.download || !result.download.url) {
            await sock.sendMessage(from, { 
                text: `❌ Impossible de trouver ou télécharger *${query}*.\n\n💡 Essayez avec un autre titre ou un lien direct.` 
            });
            return;
        }

        const downloadUrl = result.download.url;
        const title = result.metadata?.title || result.download?.title || query;

        await sock.sendMessage(from, { text: `📥 Téléchargement de *${title}*...` });

        try {
            const audioRes = await axios.get(downloadUrl, {
                responseType: 'arraybuffer',
                timeout: 180000,
                maxContentLength: 100 * 1024 * 1024,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
                }
            });

            const audioBuffer = Buffer.from(audioRes.data);

            if (!audioBuffer || audioBuffer.length === 0) {
                await sock.sendMessage(from, { text: '❌ Audio vide reçu.' });
                return;
            }

            await sock.sendMessage(from, {
                audio: audioBuffer,
                mimetype: 'audio/mp4',
                ptt: false
            });

            await sock.sendMessage(from, {
                text: `🎵 *${title}*\n\n✅ Audio téléchargé avec succès !`
            });

        } catch (downloadErr) {
            console.error('Erreur téléchargement audio:', downloadErr.message);
            await sock.sendMessage(from, { 
                text: `❌ Impossible de télécharger l'audio.\n\n🔗 Lien direct: ${downloadUrl}` 
            });
        }

    } catch (error) {
        console.error('Erreur play:', error.message);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}