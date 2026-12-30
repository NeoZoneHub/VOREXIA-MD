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
    name: 'menu',
    description: 'Affiche le menu général avec toutes les catégories',
    usage: '.menu',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (!commands || Object.keys(commands).length === 0) {
            await sock.sendMessage(from, { text: '❌ Aucune commande chargée.' });
            return;
        }

        const prefix = getPrefix();
        const allCommands = Object.values(commands);
        const categories = {};
        
        for (const cmd of allCommands) {
            const cat = cmd.meta?.category || 'Général';
            if (!categories[cat]) categories[cat] = [];
            categories[cat].push(cmd);
        }

        const mainMenu = `
╔════════════════════════════╗
       🤖 *VØRΞXIA MD* 🤖
╠════════════════════════════╣
     📋 *MENU GÉNÉRAL*
╚════════════════════════════╝

${Object.keys(categories).map(cat => {
    const cmds = categories[cat].map(c => `  ▪️ *${prefix}${c.meta.name}*`).join('\n');
    return `┌─「 *${cat}* 」\n${cmds}\n└─────────────────`;
}).join('\n\n')}

╔════════════════════════════╗
💡 *${prefix}help <commande>* pour plus de détails
📌 *${prefix}menu post* → Menu publications
📌 *${prefix}menu group* → Menu groupe
╚════════════════════════════╝

💻 *Digital Crew 243* - "Always Forward"
`;

        if (fs.existsSync(menuImagePath)) {
            await sock.sendMessage(from, {
                image: { url: menuImagePath },
                caption: mainMenu,
                footer: 'Powered by VØRΞXIA MD'
            });
        } else {
            await sock.sendMessage(from, { text: mainMenu });
        }
    } catch (error) {
        console.error('Error in menu command:', error.message);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}