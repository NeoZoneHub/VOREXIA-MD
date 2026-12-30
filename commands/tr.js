import axios from 'axios';

export const meta = {
    name: 'tr',
    description: 'Traduit un texte vers la langue de ton choix',
    usage: '.tr <langue> <texte> | .tr <texte> (répondre à un message)',
    category: 'Général'
};

const LANGUAGES = {
    'en': 'Anglais', 'fr': 'Français', 'es': 'Espagnol', 'de': 'Allemand',
    'it': 'Italien', 'pt': 'Portugais', 'ru': 'Russe', 'ja': 'Japonais',
    'ko': 'Coréen', 'zh': 'Chinois', 'ar': 'Arabe', 'hi': 'Hindi',
    'nl': 'Néerlandais', 'tr': 'Turc', 'pl': 'Polonais', 'sv': 'Suédois',
    'sw': 'Swahili', 'ln': 'Lingala', 'kg': 'Kikongo', 'lu': 'Tshiluba'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const ctx = messages.message?.extendedTextMessage?.contextInfo;
        const quotedMsg = ctx?.quotedMessage;
        
        let textToTranslate = '';
        let targetLang = 'en';

        if (quotedMsg) {
            textToTranslate = quotedMsg.conversation || quotedMsg.extendedTextMessage?.text || '';
            if (args.length > 0) targetLang = args[0].toLowerCase();
        } else {
            if (args.length < 2) {
                await sock.sendMessage(from, {
                    text: `╔════════════════════════╗
   🌐 *TRADUCTEUR*
╚═════════════════════════╝

📌 *Utilisation:*
*.tr <langue> <texte>*
*.tr <langue>* (en répondant à un message)

💡 *Exemples:*
.tr en Bonjour tout le monde
.tr fr Hello world

🌍 *Langues courantes:*
en, fr, es, de, it, pt, ru, ja, ko, zh, ar, sw, ln`
                });
                return;
            }
            targetLang = args[0].toLowerCase();
            textToTranslate = args.slice(1).join(' ');
        }

        if (!textToTranslate || textToTranslate.trim() === '') {
            await sock.sendMessage(from, { text: '❌ Aucun texte à traduire.' });
            return;
        }

        if (textToTranslate.length > 3000) {
            await sock.sendMessage(from, { text: '❌ Texte trop long (max 3000 caractères).' });
            return;
        }

        await sock.sendMessage(from, { text: '🌐 Traduction en cours...' });

        const url = `https://translate.googleapis.com/translate_a/single?client=dict-chrome-ex&sl=auto&tl=${targetLang}&dt=t&q=${encodeURIComponent(textToTranslate)}`;
        
        const response = await axios.get(url, { 
            timeout: 15000,
            headers: {
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
            }
        });
        
        const data = response.data;

        if (!Array.isArray(data) || !data[0] || !Array.isArray(data[0][0])) {
            await sock.sendMessage(from, { text: '❌ Impossible de traduire ce texte.' });
            return;
        }

        let translatedText = '';
        for (const part of data[0]) {
            if (part && part[0]) {
                translatedText += part[0];
            }
        }

        const detectedLang = data[2] || 'auto';
        const langName = LANGUAGES[targetLang] || targetLang.toUpperCase();

        const resultText = `╔════════════════════════╗
   🌐 *TRADUCTION*
╚════════════════════════╝

📝 *Original (${detectedLang}):*
${textToTranslate.substring(0, 200)}${textToTranslate.length > 200 ? '...' : ''}

✅ *Traduit en ${langName}:*
${translatedText}

💡 *Langue cible:* ${targetLang}`;

        await sock.sendMessage(from, { text: resultText });

    } catch (error) {
        console.error('Erreur tr:', error.message);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}