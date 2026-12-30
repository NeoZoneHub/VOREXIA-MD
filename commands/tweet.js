import axios from 'axios';
import FormData from 'form-data';

export const meta = {
    name: 'tweet',
    description: 'Génère une fausse capture d\'écran de tweet',
    usage: '.tweet <texte> | .tweet <nom> | <texte> | .tweet @user <texte>',
    category: 'Général'
};

async function uploadToCatbox(buffer) {
    try {
        const form = new FormData();
        form.append('reqtype', 'fileupload');
        form.append('fileToUpload', buffer, {
            filename: `pp_${Date.now()}.jpg`,
            contentType: 'image/jpeg'
        });

        const response = await axios.post('https://catbox.moe/user/api.php', form, {
            headers: form.getHeaders(),
            maxBodyLength: Infinity,
            maxContentLength: Infinity,
            timeout: 30000
        });

        const url = typeof response.data === 'string' ? response.data.trim() : '';
        return url.startsWith('https://') ? url : null;
    } catch (error) {
        console.error('Erreur upload catbox:', error.message);
        return null;
    }
}

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (args.length === 0) {
            await sock.sendMessage(from, {
                text: `╔═════════════════════════════╗
   🐦 *FAKE TWEET GENERATOR*
╚═════════════════════════════╝

📌 *Utilisation:*
*.tweet <texte>*
Génère un tweet avec ta photo de profil.

*.tweet <nom> | <texte>*
Génère un tweet avec un nom spécifique.

*.tweet @user <texte>*
Génère un tweet avec le nom et la photo de l'utilisateur mentionné.

💡 *Exemples:*
.tweet Je suis un bot puissant
.tweet Elon Musk | J'achète Twitter
.tweet @Jean Salut frère !`
            });
            return;
        }

        const ctx = messages.message?.extendedTextMessage?.contextInfo;
        const mentioned = ctx?.mentionedJid || [];
        
        let targetJid = sender;
        let tweetName = messages.pushName || sender.split('@')[0];
        let tweetText = args.join(' ');

        if (mentioned.length > 0) {
            targetJid = mentioned[0];
            try {
                const nameInfo = await sock.getName(targetJid);
                if (nameInfo) tweetName = nameInfo;
            } catch (e) {
                tweetName = targetJid.split('@')[0];
            }
            tweetText = tweetText.replace(/@\S+/g, '').trim();
        } else if (tweetText.includes('|')) {
            const parts = tweetText.split('|');
            tweetName = parts[0].trim();
            tweetText = parts.slice(1).join('|').trim();
        }

        if (!tweetText) {
            await sock.sendMessage(from, { text: '❌ Le texte du tweet ne peut pas être vide.' });
            return;
        }

        await sock.sendMessage(from, { text: '🐦 Génération du tweet en cours...' });

        let avatarUrl = null;

        try {
            const ppUrl = await sock.profilePictureUrl(targetJid, 'image');
            if (ppUrl) {
                const ppResponse = await axios.get(ppUrl, {
                    responseType: 'arraybuffer',
                    timeout: 15000
                });
                const ppBuffer = Buffer.from(ppResponse.data);
                avatarUrl = await uploadToCatbox(ppBuffer);
            }
        } catch (ppErr) {
            console.log('Photo de profil non disponible, utilisation de l\'avatar par défaut.');
        }

        if (!avatarUrl) {
            avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(tweetName)}&background=random&size=400`;
        }

        const username = tweetName.toLowerCase().replace(/[^a-z0-9]/g, '');
        
        const params = new URLSearchParams({
            apikey: 'knight',
            name: tweetName,
            username: username,
            text: tweetText,
            pic: avatarUrl,
            verified: 'true',
            likes: Math.floor(Math.random() * 5000) + 10,
            retweets: Math.floor(Math.random() * 1000) + 5,
            replies: Math.floor(Math.random() * 500) + 2,
            time: '2h',
            theme: 'dim'
        });

        const apiUrl = `https://knightbotapi.stream/api/fake/tweet?${params.toString()}`;

        const response = await axios.get(apiUrl, {
            responseType: 'arraybuffer',
            timeout: 30000
        });

        if (!response.data || response.data.length === 0) {
            await sock.sendMessage(from, { text: '❌ Impossible de générer l\'image.' });
            return;
        }

        const imageBuffer = Buffer.from(response.data);

        await sock.sendMessage(from, {
            image: imageBuffer,
            caption: `✅ *Tweet généré avec succès !*\n\n👤 Auteur: *${tweetName}*\n📝 Texte: ${tweetText.substring(0, 50)}${tweetText.length > 50 ? '...' : ''}`
        });

    } catch (error) {
        console.error('Erreur tweet:', error.message);
        await sock.sendMessage(from, { 
            text: `❌ Erreur lors de la génération du tweet. L'API est peut-être indisponible.` 
        });
    }
}