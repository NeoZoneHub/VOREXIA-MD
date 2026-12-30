import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const commandsDir = path.join(__dirname, '..', 'commands');
const restartFlag = path.join(__dirname, '..', 'restart.flag');
const restartMessageFile = path.join(__dirname, '..', 'data', 'restart-message.json');
const botConfigFile = path.join(__dirname, '..', 'data', 'bot-config.json');

const OWNER_NUMBER = '243833389567';

function getPrefix() {
    try {
        return JSON.parse(fs.readFileSync(botConfigFile, 'utf8')).prefix || '.';
    } catch {
        return '.';
    }
}

async function resolveRealNumber(sock, jid, from, isGroup) {
    let target = jid;
    if (isGroup) {
        try {
            const metadata = await sock.groupMetadata(from);
            const participant = metadata.participants.find(p => p.id === target || p.lid === target || p.jid === target);
            if (participant) {
                if (participant.jid) target = participant.jid;
                else if (participant.id && !participant.id.endsWith('@lid')) target = participant.id;
            }
        } catch (e) {}
    }
    if (target.endsWith('@lid')) {
        try {
            const onWa = await sock.onWhatsApp(target);
            if (onWa && onWa.length > 0 && onWa[0].jid) target = onWa[0].jid;
        } catch (e) {}
    }
    return target.split('@')[0].split(':')[0];
}

export const meta = {
    name: 'cmd',
    description: 'Gère les commandes du bot (réservé au propriétaire)',
    usage: '.cmd install <nom> <code> | .cmd maj <nom> <code> | .cmd delete <nom> | .cmd get <nom>',
    category: 'Général'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const senderNumber = await resolveRealNumber(sock, sender, from, isGroup);

        if (senderNumber !== OWNER_NUMBER) {
            await sock.sendMessage(from, { text: '❌ Commande réservée au propriétaire principal.' });
            return;
        }

        const prefix = getPrefix();
        const action = args[0]?.toLowerCase();

        if (!action || !['install', 'maj', 'delete', 'get'].includes(action)) {
            await sock.sendMessage(from, {
                text: `╔══════════════════════════════════╗
   🛠️ *GESTIONNAIRE DE COMMANDES*
╚══════════════════════════════════╝

*${prefix}cmd install <nom> <code>*
*${prefix}cmd maj <nom> <code>*
*${prefix}cmd delete <nom>*
*${prefix}cmd get <nom>*`
            });
            return;
        }

        let successMsg = null;
        let targetFile = null;
        let codeToWrite = null;

        if (action === 'install') {
            const name = args[1]?.toLowerCase();
            const code = args.slice(2).join(' ');
            if (!name || !code) return await sock.sendMessage(from, { text: `❌ Utilisation: *${prefix}cmd install <nom> <code>*` });
            if (!/^[a-z0-9_]+$/.test(name)) return await sock.sendMessage(from, { text: '❌ Nom invalide (minuscules, chiffres, underscores).' });
            
            targetFile = path.join(commandsDir, `${name}.js`);
            if (fs.existsSync(targetFile)) return await sock.sendMessage(from, { text: `❌ La commande *${name}* existe déjà.` });
            
            codeToWrite = code;
            successMsg = `✅ *Commande installée !*\n\n📝 *${prefix}${name}*\n\n🔄 Le bot redémarre...`;
        }

        if (action === 'maj') {
            const name = args[1]?.toLowerCase();
            const code = args.slice(2).join(' ');
            if (!name || !code) return await sock.sendMessage(from, { text: `❌ Utilisation: *${prefix}cmd maj <nom> <code>*` });
            
            targetFile = path.join(commandsDir, `${name}.js`);
            if (!fs.existsSync(targetFile)) return await sock.sendMessage(from, { text: `❌ La commande *${name}* n'existe pas.` });
            
            codeToWrite = code;
            successMsg = `✅ *Commande mise à jour !*\n\n📝 *${prefix}${name}*\n\n🔄 Le bot redémarre...`;
        }

        if (action === 'delete') {
            const name = args[1]?.toLowerCase();
            if (!name) return await sock.sendMessage(from, { text: `❌ Utilisation: *${prefix}cmd delete <nom>*` });
            if (name === 'cmd') return await sock.sendMessage(from, { text: `❌ Impossible de supprimer *${prefix}cmd*.` });
            
            targetFile = path.join(commandsDir, `${name}.js`);
            if (!fs.existsSync(targetFile)) return await sock.sendMessage(from, { text: `❌ La commande *${name}* n'existe pas.` });
            
            fs.unlinkSync(targetFile);
            successMsg = `✅ *Commande supprimée !*\n\n📝 *${prefix}${name}*\n\n🔄 Le bot redémarre...`;
        }

        if (action === 'get') {
            const name = args[1]?.toLowerCase();
            if (!name) return await sock.sendMessage(from, { text: `❌ Utilisation: *${prefix}cmd get <nom>*` });
            
            const filePath = path.join(commandsDir, `${name}.js`);
            if (!fs.existsSync(filePath)) return await sock.sendMessage(from, { text: `❌ La commande *${name}* n'existe pas.` });

            const code = fs.readFileSync(filePath, 'utf8');
            const buffer = Buffer.from(code, 'utf8');
            return await sock.sendMessage(from, {
                document: buffer,
                fileName: `${name}.js`,
                mimetype: 'application/javascript',
                caption: `📄 *Code source:* ${prefix}${name}\n📦 ${(buffer.length / 1024).toFixed(2)} KB`
            });
        }

        if (codeToWrite) {
            fs.writeFileSync(targetFile, codeToWrite, 'utf8');
        }

        if (successMsg) {
            await sock.sendMessage(from, { text: successMsg });
            
            fs.writeFileSync(restartMessageFile, JSON.stringify({
                chatId: from,
                text: `✅ *Bot redémarré avec succès !*\n\n${successMsg.split('\n')[2]}`
            }, null, 2));
            
            fs.writeFileSync(restartFlag, 'restart');
            setTimeout(() => process.exit(0), 1500);
        }

    } catch (error) {
        console.error('Erreur cmd:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}