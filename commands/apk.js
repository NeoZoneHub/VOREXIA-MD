import { exec } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';

const execAsync = promisify(exec);

export const meta = {
    name: 'apk',
    description: 'Télécharge une application Android depuis Google Play (par nom ou package)',
    usage: '.apk <nom_application | package_name>',
    category: 'Outils'
};

function isValidPackageName(pkg) {
    return /^[a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+$/.test(pkg);
}

async function searchPackage(query) {
    try {
        const { stdout } = await execAsync(`gplaydl search "${query}" --limit 1`, {
            timeout: 30000
        });
        const lines = stdout.split('\n').filter(l => l.trim());
        for (const line of lines) {
            const match = line.match(/([a-zA-Z][a-zA-Z0-9_]*(\.[a-zA-Z][a-zA-Z0-9_]*)+)/);
            if (match) return match[1];
        }
        return null;
    } catch {
        return null;
    }
}

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (args.length === 0) {
            await sock.sendMessage(from, {
                text: [
                    '❌ *Utilisation de .apk*',
                    '',
                    '*.apk <nom_application>* — recherche et télécharge par nom',
                    '*.apk <package_name>* — télécharge directement par ID de package',
                    '',
                    '💡 *Exemples* :',
                    '.apk whatsapp',
                    '.apk com.whatsapp'
                ].join('\n')
            });
            return;
        }

        const input = args.join(' ').trim();
        let packageName = input;

        if (!isValidPackageName(input)) {
            await sock.sendMessage(from, {
                text: `🔍 Recherche de *${input}* sur Google Play...`
            });

            packageName = await searchPackage(input);

            if (!packageName) {
                await sock.sendMessage(from, {
                    text: `❌ Application *${input}* introuvable.\n\n💡 Essaie avec un nom plus précis, ou utilise directement l'ID de package (ex: com.whatsapp).`
                });
                return;
            }

            await sock.sendMessage(from, {
                text: `✅ Trouvé : *${packageName}*\n📦 Téléchargement en cours...`
            });
        } else {
            await sock.sendMessage(from, {
                text: `📦 Téléchargement de *${packageName}* depuis Google Play...\n⏳ Cela peut prendre quelques instants.`
            });
        }

        const tempDir = path.join(__dirname, '..', 'temp', 'apk');
        if (!fs.existsSync(tempDir)) {
            fs.mkdirSync(tempDir, { recursive: true });
        }

        try {
            await execAsync(`gplaydl download ${packageName} -o ${tempDir}`, {
                timeout: 120000
            });
        } catch (execError) {
            const errMsg = execError.message || '';

            if (errMsg.includes('not found') || errMsg.includes('404')) {
                await sock.sendMessage(from, {
                    text: `❌ Application *${packageName}* introuvable sur Google Play.`
                });
                return;
            }

            if (errMsg.includes('paid') || errMsg.includes('purchase')) {
                await sock.sendMessage(from, {
                    text: `❌ *${packageName}* est une application payante.\n\n💡 Seules les applications gratuites peuvent être téléchargées.`
                });
                return;
            }

            if (errMsg.includes('gplaydl') || errMsg.includes('command not found')) {
                await sock.sendMessage(from, {
                    text: '❌ L\'outil de téléchargement n\'est pas installé sur le serveur.'
                });
                return;
            }

            await sock.sendMessage(from, {
                text: `❌ Échec du téléchargement: ${errMsg.substring(0, 200)}`
            });
            return;
        }

        const files = fs.readdirSync(tempDir).filter(f => f.startsWith(packageName));
        const apkFile = files.find(f => f.endsWith('.apk') || f.endsWith('.apks') || f.endsWith('.xapk'));

        if (!apkFile) {
            await sock.sendMessage(from, {
                text: `❌ Aucun fichier APK trouvé pour *${packageName}*.`
            });
            return;
        }

        const filePath = path.join(tempDir, apkFile);
        const stats = fs.statSync(filePath);
        const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);

        await sock.sendMessage(from, {
            text: `✅ *Téléchargement réussi*\n\n📦 Package: ${packageName}\n📄 Fichier: ${apkFile}\n📊 Taille: ${fileSizeMB} MB\n\n📤 Envoi en cours...`
        });

        await sock.sendMessage(from, {
            document: fs.readFileSync(filePath),
            mimetype: 'application/vnd.android.package-archive',
            fileName: apkFile,
            caption: `📦 *${packageName}*\n📊 ${fileSizeMB} MB\n\n⚠️ Vérifie la source avant l'installation.`
        });

        fs.unlinkSync(filePath);

    } catch (error) {
        console.error('Erreur apk:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}