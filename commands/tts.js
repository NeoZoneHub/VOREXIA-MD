import axios from 'axios';

export const meta = {
    name: 'tts',
    description: 'Convertit un texte en message audio',
    usage: '.tts <langue> <texte> | .tts <texte>',
    category: 'Général'
};

const LANGUAGES = {
    'en': 'Anglais', 'fr': 'Français', 'es': 'Espagnol', 'de': 'Allemand',
    'it': 'Italien', 'pt': 'Portugais', 'ru': 'Russe', 'ja': 'Japonais',
    'ko': 'Coréen', 'zh': 'Chinois', 'ar': 'Arabe', 'hi': 'Hindi',
    'nl': 'Néerlandais', 'tr': 'Turc', 'pl': 'Polonais', 'id': 'Indonésien'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (args.length === 0) {
            await sock.sendMessage(from, {
                text: `╔═════════════════════════════╗
   🔊 *TEXT-TO-SPEECH*
╚═════════════════════════════╝

📌 *Utilisation:*
*.tts <texte>* (Anglais par défaut)
*.tts <langue> <texte>*

🌍 *Langues:* en, fr, es, de, it, pt, ru, ja, ko, zh, ar, hi, nl, tr, pl, id

💡 *Exemples:*
.tts Hello world
.tts fr Bonjour tout le monde`
            });
            return;
        }

        let lang = 'en';
        let text = args.join(' ');

        if (args.length > 1 && LANGUAGES[args[0].toLowerCase()]) {
            lang = args[0].toLowerCase();
            text = args.slice(1).join(' ');
        }

        if (!text || text.trim() === '') {
            await sock.sendMessage(from, { text: '❌ Veuillez entrer un texte.' });
            return;
        }

        if (text.length > 500) {
            await sock.sendMessage(from, { text: '❌ Texte trop long (max 500 caractères).' });
            return;
        }

        await sock.sendMessage(from, { text: `🔊 Génération de l'audio en *${LANGUAGES[lang] || lang}*...` });

        const apiUrl = `https://knightbotapi.stream/api/tts?apikey=knight&lang=${lang}&text=${encodeURIComponent(text)}`;

        const response = await axios.get(apiUrl, {
            timeout: 60000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
        });

        const data = response.data;
        
        if (!data) {
            await sock.sendMessage(from, { text: '❌ Réponse vide de l\'API.' });
            return;
        }

        if (data.success === false || data.status === false) {
            await sock.sendMessage(from, { text: `❌ Erreur API: ${data.message || 'Impossible de générer l\'audio.'}` });
            return;
        }

        const result = data.result || data.data || data;
        const audioUrl = result.download || result.url || result.audio || result.audioUrl || result.download_url;

        if (!audioUrl || typeof audioUrl !== 'string') {
            await sock.sendMessage(from, { 
                text: `❌ Aucun lien audio trouvé.\n\nRéponse brute:\n\`\`\`${JSON.stringify(result).substring(0, 400)}\`\`\`` 
            });
            return;
        }

        await sock.sendMessage(from, { text: '📥 Téléchargement de l\'audio...' });

        try {
            const audioRes = await axios.get(audioUrl, {
                responseType: 'arraybuffer',
                timeout: 60000,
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

        } catch (downloadErr) {
            console.error('Erreur téléchargement audio:', downloadErr.message);
            await sock.sendMessage(from, { 
                text: `❌ Impossible de télécharger l'audio.\n\n🔗 Lien direct: ${audioUrl}` 
            });
        }

    } catch (error) {
        console.error('Erreur tts:', error.message);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}