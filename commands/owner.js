export const meta = {
    name: 'owner',
    description: 'Affiche le contact du propriétaire du bot',
    usage: '.owner',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const vcard = 'BEGIN:VCARD\nVERSION:3.0\nFN:Digital Crew 243\nTEL;type=CELL;type=VOICE;waid=998771529519:+998 77 152 95 19\nEND:VCARD';
        await sock.sendMessage(from, {
            contacts: {
                displayName: 'Digital Crew 243',
                contacts: [{ vcard }]
            }
        });
    } catch (error) {
        console.error('Erreur owner:', error);
    }
}