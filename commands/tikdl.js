import axios from 'axios';

export const meta = {
    name: 'tiktok',
    description: 'Télécharge une vidéo TikTok ou son audio sans filigrane',
    usage: '.tiktok <lien> | .tiktok audio <lien>',
    category: 'Download'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (args.length === 0) {
            await sock.sendMessage(from, {
                text: `╔═════════════════════════════╗
   🎵 *TIKTOK DOWNLOADER*
╚═════════════════════════════╝

📌 *Utilisation:*

*.tiktok <lien>*
→ Télécharge la vidéo sans filigrane

*.tiktok audio <lien>*
→ Télécharge uniquement l'audio

💡 Exemple:
.tiktok https://vm.tiktok.com/xxxxx`
            });
            return;
        }

        let isAudio = false;
        let tiktokUrl = args[0];

        if (args[0].toLowerCase() === 'audio' && args[1]) {
            isAudio = true;
            tiktokUrl = args[1];
        }

        if (!tiktokUrl.includes('tiktok.com') && !tiktokUrl.includes('douyin.com')) {
            await sock.sendMessage(from, { text: '❌ Lien TikTok invalide.' });
            return;
        }

        await sock.sendMessage(from, { text: '⏳ Traitement en cours...' });

        const apiUrl = `https://www.tikwm.com/api/?url=${encodeURIComponent(tiktokUrl)}&hd=1`;
        const response = await axios.get(apiUrl, {
            timeout: 30000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
        });

        const data = response.data;

        if (data.code !== 0 || !data.data) {
            await sock.sendMessage(from, { text: `❌ Erreur API: ${data.msg || 'Impossible de récupérer la vidéo'}` });
            return;
        }

        const videoData = data.data;

        if (isAudio) {
            if (!videoData.music) {
                await sock.sendMessage(from, { text: '❌ Aucun audio disponible pour cette vidéo.' });
                return;
            }
            
            try {
                const audioRes = await axios.get(videoData.music, {
                    responseType: 'arraybuffer',
                    timeout: 60000
                });
                const audioBuffer = Buffer.from(audioRes.data);
                
                await sock.sendMessage(from, {
                    audio: audioBuffer,
                    mimetype: 'audio/mp4',
                    ptt: false
                });
                await sock.sendMessage(from, { 
                    text: `🎵 *Audio extrait avec succès*\n\n📝 ${videoData.music_info?.title || videoData.title || 'Sans titre'}` 
                });
            } catch (err) {
                console.error('Erreur téléchargement audio:', err.message);
                await sock.sendMessage(from, { text: '❌ Impossible de télécharger l\'audio.' });
            }
            return;
        }

        if (!videoData.play) {
            await sock.sendMessage(from, { text: '❌ Lien de téléchargement introuvable.' });
            return;
        }

        try {
            const videoRes = await axios.get(videoData.play, {
                responseType: 'arraybuffer',
                timeout: 120000
            });
            const videoBuffer = Buffer.from(videoRes.data);
            
            if (!videoBuffer || videoBuffer.length === 0) {
                await sock.sendMessage(from, { text: '❌ Vidéo vide.' });
                return;
            }

            const caption = `🎬 *TikTok Vidéo*

📝 *Titre:* ${(videoData.title || 'Sans titre').substring(0, 100)}${(videoData.title || '').length > 100 ? '...' : ''}
👤 *Auteur:* ${videoData.author?.nickname || 'Inconnu'}
⏱️ *Durée:* ${videoData.duration || '?'}s
👁️ *Vues:* ${videoData.play_count || 0}
❤️ *Likes:* ${videoData.digg_count || 0}

💡 *.tiktok audio <lien>* pour l'audio seul`;

            await sock.sendMessage(from, {
                video: videoBuffer,
                caption: caption,
                mimetype: 'video/mp4'
            });

        } catch (err) {
            console.error('Erreur téléchargement vidéo:', err.message);
            await sock.sendMessage(from, { text: '❌ Impossible de télécharger la vidéo. Le lien est peut-être expiré.' });
        }

    } catch (error) {
        console.error('Erreur tiktok:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}