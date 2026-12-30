import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const meta = {
    name: 'alive',
    description: 'Affiche le statut et l\'uptime du bot avec style',
    usage: '.alive',
    category: 'Général'
};

function formatUptime(ms) {
    const s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    
    let result = '';
    if (d > 0) result += `${d}j `;
    if (h > 0 || d > 0) result += `${h}h `;
    if (m > 0 || h > 0 || d > 0) result += `${m}m `;
    result += `${sec}s`;
    return result.trim();
}

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const uptime = formatUptime(process.uptime() * 1000);
        
        const imagePathJpg = path.join(__dirname, '..', 'assets', 'alive.jpg');
        const imagePathPng = path.join(__dirname, '..', 'assets', 'alive.png');
        
        let imagePath = null;
        if (fs.existsSync(imagePathJpg)) imagePath = imagePathJpg;
        else if (fs.existsSync(imagePathPng)) imagePath = imagePathPng;

        const messageText = `
╔═══════════════════════════╗
       ✦ *VØRΞXIA EST EN LIGNE* ✦
╚═══════════════════════════╝

Salut ! 👋 Je suis **VØRΞXIA**, votre assistant numérique ultime.
L'aura est intacte, les circuits sont chauds et je suis prêt à dominer vos discussions. ⚡

⏱️ *Actif depuis:* ${uptime}
🚀 *Statut:* Opérationnel à 100%
💜 *Créé par:* DIGITAL CREW 243
> Innovate • Automate • Simplify

━━━━━━━━━━━━━━━━━━━━━━━━━━━━
*"Je ne suis pas juste un bot, je suis l'ère numérique."*
`;

        if (imagePath) {
            await sock.sendMessage(from, {
                image: { url: imagePath },
                caption: messageText
            });
        } else {
            await sock.sendMessage(from, { text: messageText });
        }

    } catch (error) {
        console.error('Erreur alive:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}