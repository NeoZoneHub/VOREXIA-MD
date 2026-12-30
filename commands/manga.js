import axios from 'axios';

export const meta = {
    name: 'manga',
    description: 'Recherche les informations d\'un manga',
    usage: '.manga <nom_du_manga>',
    category: 'Anime'
};

async function fetchWithRetry(url, attempts = 3) {
    let lastError;
    for (let i = 1; i <= attempts; i++) {
        try {
            const res = await axios.get(url, {
                timeout: 30000,
                headers: {
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
                }
            });
            return res;
        } catch (err) {
            lastError = err;
            if (i < attempts) {
                await new Promise(r => setTimeout(r, 2000 * i));
            }
        }
    }
    throw lastError;
}

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const text = args.join(' ').trim();

        if (!text) {
            await sock.sendMessage(from, { 
                text: '❌ Utilisation: *.manga <nom_du_manga>*\n\n💡 Exemple: .manga naruto' 
            });
            return;
        }

        await sock.sendMessage(from, { text: `🔍 Recherche de *${text}*...` });

        const res = await fetchWithRetry(`https://api.tenrai.org/v1/manga?q=${encodeURIComponent(text)}&limit=1`);

        const data = res.data?.data?.[0] || res.data?.[0];

        if (!data) {
            await sock.sendMessage(from, { text: '❌ Manga introuvable.' });
            return;
        }

        const title = data.title || data.titles?.[0]?.title || 'N/A';
        const type = data.type || 'N/A';
        const published = data.published?.string || data.start_date || 'N/A';
        const score = data.score || 'N/A';
        const volumes = data.volumes || 'N/A';
        const chapters = data.chapters || 'N/A';
        const status = data.status || 'N/A';
        const synopsis = data.synopsis ? data.synopsis.substring(0, 500) + '...' : 'N/A';
        const url = data.url || data.link || 'N/A';
        const imageUrl = data.images?.jpg?.large_image_url || data.main_picture?.large || data.image_url;

        const mangaInfo = `╔════════════════════════╗
   📖 *INFORMATIONS MANGA*
╚════════════════════════╝

📌 *Titre:* ${title}
🗂️ *Type:* ${type}
📅 *Publication:* ${published}
📊 *Score:* ${score}
📦 *Volumes:* ${volumes}
📑 *Chapitres:* ${chapters}
📖 *Statut:* ${status}

📝 *Synopsis:*
${synopsis}

🔗 *Plus d'infos:* ${url}`;

        if (imageUrl) {
            try {
                await sock.sendMessage(from, {
                    image: { url: imageUrl },
                    caption: mangaInfo
                });
            } catch {
                await sock.sendMessage(from, { text: mangaInfo });
            }
        } else {
            await sock.sendMessage(from, { text: mangaInfo });
        }

    } catch (error) {
        console.error('Erreur manga:', error.message);

        const status = error.response?.status;

        if (status === 429) {
            await sock.sendMessage(from, { 
                text: '❌ Limite de requêtes atteinte sur l\'API. Réessayez dans quelques secondes.' 
            });
        } else if (status === 404) {
            await sock.sendMessage(from, { text: '❌ Manga introuvable.' });
        } else if (error.code === 'ECONNABORTED' || error.message.includes('timeout')) {
            await sock.sendMessage(from, { 
                text: '❌ Le serveur de l\'API met trop de temps à répondre. Réessayez plus tard.' 
            });
        } else {
            await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
        }
    }
}