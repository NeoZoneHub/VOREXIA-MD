import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const menuImagePath = path.join(__dirname, '..', 'assets', 'menu.jpg');
const botConfigFile = path.join(__dirname, '..', 'data', 'bot-config.json');

function getPrefix() {
    try {
        return JSON.parse(fs.readFileSync(botConfigFile, 'utf8')).prefix || '.';
    } catch {
        return '.';
    }
}

export const meta = {
    name: 'menupost',
    description: 'Affiche le menu des commandes de publication',
    usage: '.menu post',
    category: 'Menu'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const prefix = getPrefix();
        const allCommands = Object.values(commands);
        const postCommands = allCommands.filter(c => c.meta.category === 'Publication');

        const menu = `
╔══════════════════════════╗
       📝 *VØRΞXIA MD* 📝
╠══════════════════════════╣
   📋 *MENU PUBLICATIONS*
╚══════════════════════════╝

${postCommands.length > 0 ? postCommands.map(c => `  ▪️ *${prefix}${c.meta.name}*`).join('\n') : '  Aucune commande de publication disponible'}

╔══════════════════════════╗
💡 *${prefix}help <commande>* pour plus de détails
╚══════════════════════════╝

💻 *Digital Crew 243*
`;

        if (fs.existsSync(menuImagePath)) {
            await sock.sendMessage(from, {
                image: { url: menuImagePath },
                caption: menu,
                footer: 'Powered by VØRΞXIA MD'
            });
        } else {
            await sock.sendMessage(from, { text: menu });
        }
    } catch (error) {
        console.error('Error:', error);
        await sock.sendMessage(from, { text: '❌ Erreur menu publications' });
    }
}