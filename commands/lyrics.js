import axios from 'axios';

export const meta = {
    name: 'lyrics',
    description: 'Recherche les paroles d\'une chanson',
    usage: '.lyrics <titre>',
    category: 'Général'
};

function cleanLyrics(text) {
    if (!text) return '';
    return text
        .replace(/\[\d{2}:\d{2}\.\d{2}\]/g, '')
        .replace(/\[\d{2}:\d{2}\]/g, '')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
}

function splitMessage(text, maxLength = 3500) {
    const parts = [];
    let current = '';
    
    const lines = text.split('\n');
    for (const line of lines) {
        if ((current + line + '\n').length > maxLength) {
            parts.push(current.trim());
            current = line + '\n';
        } else {
            current += line + '\n';
        }
    }
    if (current.trim()) parts.push(current.trim());
    return parts;
}

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (args.length === 0) {
            await sock.sendMessage(from, { 
                text: '❌ Utilisation: *.lyrics <titre de la chanson>*\n\n💡 Exemple: .lyrics Bulong' 
            });
            return;
        }

        const query = args.join(' ');
        await sock.sendMessage(from, { text: `🎵 Recherche des paroles de *${query}*...` });

        const apiUrl = `https://digix-core.vercel.app/search/lyricsv2?title=${encodeURIComponent(query)}`;
        const response = await axios.get(apiUrl, { timeout: 30000 });
        const data = response.data;

        if (!data || !data.succes || !Array.isArray(data.donnees) || data.donnees.length === 0) {
            await sock.sendMessage(from, { text: `❌ Aucune parole trouvée pour *${query}*.` });
            return;
        }

        const firstResult = data.donnees[0];
        const artist = firstResult.artiste || 'Artiste inconnu';
        const title = firstResult.titre || query;
        const album = firstResult.album || 'Album inconnu';
        const duration = firstResult.duree ? `${Math.floor(firstResult.duree / 60)}m ${firstResult.duree % 60}s` : 'Inconnue';

        const lyricsClean = cleanLyrics(firstResult.paroles);
        
        if (!lyricsClean) {
            await sock.sendMessage(from, { text: '❌ Les paroles sont vides pour cette chanson.' });
            return;
        }

        const header = `╔═════════════════════════════╗
   🎵 *PAROLES DE CHANSON*
╚═════════════════════════════╝

🎤 *Titre:* ${title}
👤 *Artiste:* ${artist}
💿 *Album:* ${album}
⏱️ *Durée:* ${duration}

─────────────────────────────

`;

        const parts = splitMessage(lyricsClean, 3000);
        
        await sock.sendMessage(from, { text: header + parts[0] });

        for (let i = 1; i < parts.length; i++) {
            await sock.sendMessage(from, { text: parts[i] });
            await new Promise(r => setTimeout(r, 1000));
        }

        await sock.sendMessage(from, { 
            text: `✅ *Fin des paroles* (${parts.length} partie${parts.length > 1 ? 's' : ''})` 
        });

    } catch (error) {
        console.error('Erreur lyrics:', error.message);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}