import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { checkSender } from '../lib/owner.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const restartFlag = path.join(__dirname, '..', 'restart.flag');
const restartMessageFile = path.join(__dirname, '..', 'data', 'restart-message.json');

export const meta = {
    name: 'restar',
    description: 'Redémarre le bot',
    usage: '.restar',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const { isOwner, isSudoer } = await checkSender(sock, sender, from, isGroup);

        if (!isOwner && !isSudoer) {
            await sock.sendMessage(from, { text: '❌ Commande réservée au propriétaire ou aux sudoers.' });
            return;
        }

        await sock.sendMessage(from, {
            text: '🔄 *Redémarrage en cours...*\n\nLe bot va se reconnecter dans quelques secondes.'
        });

        fs.writeFileSync(restartMessageFile, JSON.stringify({
            chatId: from,
            text: '✅ *VØRΞXIA est de nouveau en ligne !*\n\n🔄 Redémarrage effectué avec succès.'
        }, null, 2));

        fs.writeFileSync(restartFlag, 'restart');
        setTimeout(() => process.exit(0), 1500);

    } catch (error) {
        console.error('Erreur restar:', error);
        await sock.sendMessage(from, { text: '❌ Erreur lors du redémarrage' });
    }
}