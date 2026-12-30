export const meta = {
    name: 'aura',
    description: 'Calcule un score d\'aura aléatoire pour un utilisateur',
    usage: '.aura @user | .aura (en répondant à un message)',
    category: 'Fun'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (!isGroup) {
            await sock.sendMessage(from, { text: '❌ Cette commande ne peut être utilisée que dans un groupe.' });
            return;
        }

        const ctx = messages.message?.extendedTextMessage?.contextInfo;
        const mentioned = ctx?.mentionedJid || [];
        const quotedParticipant = ctx?.participant;

        let target = null;

        if (mentioned.length > 0) {
            target = mentioned[0];
        } else if (quotedParticipant) {
            target = quotedParticipant;
        } else {
            target = sender;
        }

        if (!target) {
            await sock.sendMessage(from, { text: '❌ Mentionnez quelqu\'un ou répondez à son message pour calculer son aura.' });
            return;
        }

        const auraScore = Math.floor(Math.random() * 1000) + 1;

        const auraDescriptions = [
            { range: [1, 200], text: '⚫ Sombre et chaotique… reste loin de moi ! 👀' },
            { range: [201, 400], text: '🌫️ Nuageux et mystérieux… on ne peut pas totalement te faire confiance. 🤔' },
            { range: [401, 600], text: '🌊 Calme et équilibré… des vibrations paisibles t\'entourent. 🕊️' },
            { range: [601, 800], text: '🔥 Ardent et puissant… tu illumines la pièce ! ⚡' },
            { range: [801, 1000], text: '🌟 Divin et légendaire… tu es vraiment unique en ton genre ! 👑' }
        ];

        const auraText = auraDescriptions.find(d => auraScore >= d.range[0] && auraScore <= d.range[1])?.text || '✨ Énergie indéfinie… âme mystérieuse.';

        await sock.sendMessage(from, {
            text: `💀 *Aura de @${target.split('@')[0]}:* ${auraScore}/1000\n\n${auraText}`,
            mentions: [target]
        });

    } catch (error) {
        console.error('Erreur aura:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}