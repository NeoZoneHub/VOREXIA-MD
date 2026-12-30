export const meta = {
    name: 'newsletter',
    description: 'Obtient le JID de la chaîne WhatsApp',
    usage: '.newsletter',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (!isNewsletter) {
            await sock.sendMessage(from, { text: '❌ Cette commande ne peut être utilisée que dans une chaîne WhatsApp' });
            return;
        }
        const resultMessage = `
╔══════════════════════════════════╗
      📢 *INFORMATIONS DE LA CHAÎNE*
╠══════════════════════════════════╣
🆔 *JID:* \`\`\`${from}\`\`\`
╚══════════════════════════════════╝
💡 Copiez cet ID pour configurer votre projet
        `;
        await sock.sendMessage(from, { text: resultMessage });
    } catch (error) {
        console.error('Error:', error);
    }
}