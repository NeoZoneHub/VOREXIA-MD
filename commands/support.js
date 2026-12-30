export const meta = {
    name: 'support',
    description: 'Affiche les liens de support (groupe et chaîne)',
    usage: '.support',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const text = `
╔══════════════════════════════════╗
       🆘 *SUPPORT*
╚══════════════════════════════════╝

💬 *Groupe de support:*
https://chat.whatsapp.com/Kiz7Rx4ncndCaPStWmhhh5

📢 *Chaîne officielle:*
https://whatsapp.com/channel/0029VbBT7FdLCoX1TDyQQb1B

📱 *Contact développeur:*
https://wa.me/998771529519

💻 *Digital Crew 243*
`;
        await sock.sendMessage(from, { text });
    } catch (error) {
        console.error('Erreur support:', error);
    }
}