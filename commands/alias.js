import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { checkSender } from '../lib/owner.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const aliasesFile = path.join(__dirname, '..', 'data', 'aliases.json');

function loadAliases() {
    try {
        return JSON.parse(fs.readFileSync(aliasesFile, 'utf8'));
    } catch {
        return {};
    }
}

function saveAliases(data) {
    fs.writeFileSync(aliasesFile, JSON.stringify(data, null, 2));
}

export const meta = {
    name: 'alias',
    description: 'Ajoute ou supprime un alias pour une commande',
    usage: '.alias add <alias> <commande> | .alias del <alias> | .alias list',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const { isOwner, isSudoer } = await checkSender(sock, sender, from, isGroup);

        if (!isOwner && !isSudoer) {
            await sock.sendMessage(from, { text: '❌ Commande réservée au propriétaire ou aux sudoers.' });
            return;
        }

        const action = args[0]?.toLowerCase();
        const aliases = loadAliases();

        if (action === 'add') {
            const aliasName = args[1]?.toLowerCase();
            const targetCommand = args[2]?.toLowerCase();

            if (!aliasName || !targetCommand) {
                await sock.sendMessage(from, { text: '❌ Utilisation: *.alias add <alias> <commande>*' });
                return;
            }

            if (!commands[targetCommand]) {
                await sock.sendMessage(from, { text: `❌ La commande *${targetCommand}* n'existe pas.` });
                return;
            }

            if (commands[aliasName]) {
                await sock.sendMessage(from, { text: `❌ L'alias *${aliasName}* est déjà une commande existante.` });
                return;
            }

            aliases[aliasName] = targetCommand;
            saveAliases(aliases);

            await sock.sendMessage(from, { 
                text: `✅ *Alias créé !*\n\n📌 Alias: *${aliasName}*\n🎯 Commande: *${targetCommand}*\n\n💡 Exemple: .${aliasName}` 
            });

        } else if (action === 'del' || action === 'remove') {
            const aliasName = args[1]?.toLowerCase();

            if (!aliasName) {
                await sock.sendMessage(from, { text: '❌ Utilisation: *.alias del <alias>*' });
                return;
            }

            if (!aliases[aliasName]) {
                await sock.sendMessage(from, { text: `❌ L'alias *${aliasName}* n'existe pas.` });
                return;
            }

            delete aliases[aliasName];
            saveAliases(aliases);

            await sock.sendMessage(from, { text: `✅ Alias *${aliasName}* supprimé.` });

        } else if (action === 'list') {
            const entries = Object.entries(aliases);
            if (entries.length === 0) {
                await sock.sendMessage(from, { text: '📭 Aucun alias configuré.' });
                return;
            }

            let list = '╔══════════════════════╗\n   📋 *LISTE DES ALIAS*\n╚══════════════════════╝\n\n';
            entries.forEach(([alias, cmd]) => {
                list += `▪️ *${alias}* → *${cmd}*\n`;
            });

            await sock.sendMessage(from, { text: list });

        } else {
            await sock.sendMessage(from, {
                text: `⚙️ *GESTIONNAIRE D'ALIAS*\n\n*.alias add <alias> <commande>*\n*.alias del <alias>*\n*.alias list*`
            });
        }
    } catch (error) {
        console.error('Erreur alias:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}