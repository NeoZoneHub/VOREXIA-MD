import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const iaStateFile = path.join(__dirname, '..', 'data', 'ia-state.json');

function loadIaState() {
    try {
        return JSON.parse(fs.readFileSync(iaStateFile, 'utf8'));
    } catch {
        return { enabled: false };
    }
}

function saveIaState(state) {
    fs.writeFileSync(iaStateFile, JSON.stringify(state, null, 2));
}

export const meta = {
    name: 'ia',
    description: 'Active, désactive ou affiche l\'état de l\'assistant IA Azyrion',
    usage: '.ia on | .ia off | .ia',
    category: 'IA'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const iaState = loadIaState();

        if (args.length === 0) {
            const status = iaState.enabled ? '✅ Activée' : '❌ Désactivée';
            await sock.sendMessage(from, {
                text: `🤖 *État de l'IA:* ${status}\n\nUtilisation:\n.ia on → Activer\n.ia off → Désactiver`
            });
            return;
        }

        const action = args[0].toLowerCase();

        if (action === 'on') {
            iaState.enabled = true;
            saveIaState(iaState);
            await sock.sendMessage(from, {
                text: '✅ *IA activée !*\n\nJe répondrai désormais aux messages commençant par *Azyrion*.'
            });
        } else if (action === 'off') {
            iaState.enabled = false;
            saveIaState(iaState);
            await sock.sendMessage(from, {
                text: '❌ IA désactivée.'
            });
        } else {
            await sock.sendMessage(from, { text: '❌ Utilisation: .ia on | .ia off | .ia' });
        }
    } catch (error) {
        console.error('Erreur ia:', error);
        await sock.sendMessage(from, { text: '❌ Erreur' });
    }
}