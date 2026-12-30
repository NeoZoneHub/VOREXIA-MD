import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const botConfigFile = path.join(__dirname, '..', 'data', 'bot-config.json');

function getPrefix() {
    try {
        return JSON.parse(fs.readFileSync(botConfigFile, 'utf8')).prefix || '.';
    } catch {
        return '.';
    }
}

export const meta = {
    name: 'help',
    description: 'Affiche l\'aide d\'une commande spécifique',
    usage: '.help <commande>',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const prefix = getPrefix();

        if (args.length === 0) {
            await sock.sendMessage(from, {
                text: `❓ *AIDE*\n\nUtilisez *${prefix}help <commande>* pour voir les détails d'une commande.\n\nExemple: *${prefix}help post*\n\nUtilisez *${prefix}menu* pour voir toutes les commandes.`
            });
            return;
        }

        const cmdName = args[0].toLowerCase();
        const cmd = commands[cmdName];

        if (!cmd) {
            await sock.sendMessage(from, { 
                text: `❌ Commande "${cmdName}" introuvable.\n💡 Utilisez *${prefix}menu* pour voir la liste des commandes.` 
            });
            return;
        }

        let usageText = cmd.meta.usage || `${prefix}${cmd.meta.name}`;
        usageText = usageText.replace(/(?<!\w)\.([a-z]+)/g, `${prefix}$1`);

        const helpText = `
╔══════════════════════════════════╗
       📖 *AIDE - ${cmd.meta.name.toUpperCase()}*
╚══════════════════════════════════╝

📌 *Description:*
${cmd.meta.description}

💡 *Utilisation:*
${usageText}

📂 *Catégorie:*
${cmd.meta.category}

╚══════════════════════════════════╝
`;

        await sock.sendMessage(from, { text: helpText });
    } catch (error) {
        console.error('Error in help command:', error);
        await sock.sendMessage(from, { text: '❌ Erreur lors de l\'affichage de l\'aide' });
    }
}