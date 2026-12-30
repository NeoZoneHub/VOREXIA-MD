import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const pointsFile = path.join(__dirname, '..', 'data', 'points.json');

if (!fs.existsSync(pointsFile)) {
    fs.writeFileSync(pointsFile, JSON.stringify({}, null, 2));
}

function loadPoints() {
    try {
        return JSON.parse(fs.readFileSync(pointsFile, 'utf8'));
    } catch {
        return {};
    }
}

function savePoints(data) {
    fs.writeFileSync(pointsFile, JSON.stringify(data, null, 2));
}

function getRandomWinPoints() {
    const rareChance = Math.random();
    if (rareChance < 0.03) {
        return 1500;
    }
    return Math.floor(Math.random() * (500 - 100 + 1)) + 100;
}

function getRandomLosePoints() {
    return Math.floor(Math.random() * (200 - 50 + 1)) + 50;
}

const QUESTIONS = [
    { a: 'un chat', b: 'un chien' },
    { a: 'le soleil', b: 'la lune' },
    { a: 'le café', b: 'le thé' },
    { a: 'l\'été', b: 'l\'hiver' },
    { a: 'une pomme', b: 'une orange' },
    { a: 'le football', b: 'le basketball' },
    { a: 'la mer', b: 'la montagne' },
    { a: 'le rouge', b: 'le bleu' },
    { a: 'la nuit', b: 'le jour' },
    { a: 'une pizza', b: 'un burger' },
    { a: 'le cinéma', b: 'la télévision' },
    { a: 'les maths', b: 'les sciences' },
    { a: 'la guitare', b: 'le piano' },
    { a: 'Paris', b: 'Londres' },
    { a: 'le chocolat', b: 'la vanille' }
];

const activeGames = {};

export const meta = {
    name: 'pari',
    description: 'Jeu de pari avec deux choix, gagnez des points',
    usage: '.pari | .pari a | .pari b | .pari points | .pari toplist',
    category: 'Fun'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        let realNumber = sender.split('@')[0].split(':')[0];

        if (sender.includes('@lid') || isGroup) {
            try {
                let jidToResolve = sender;
                if (isGroup) {
                    const metadata = await sock.groupMetadata(from);
                    const participant = metadata.participants.find(p => p.id === sender || p.lid === sender || p.jid === sender);
                    if (participant && participant.jid) {
                        jidToResolve = participant.jid;
                    } else if (participant && participant.id && !participant.id.endsWith('@lid')) {
                        jidToResolve = participant.id;
                    }
                }
                
                if (jidToResolve.includes('@s.whatsapp.net') || jidToResolve.includes('@c.us')) {
                    realNumber = jidToResolve.split('@')[0].split(':')[0];
                } else {
                    const onWa = await sock.onWhatsApp(jidToResolve);
                    if (onWa && onWa.length > 0 && onWa[0].jid) {
                        realNumber = onWa[0].jid.split('@')[0].split(':')[0];
                    }
                }
            } catch (e) {
                console.error('Erreur résolution numéro pari:', e.message);
            }
        }

        const userKey = realNumber;
        const points = loadPoints();
        const input = args.join(' ').toLowerCase().trim();

        if (input === 'toplist' || input === 'top' || input === 'classement') {
            const entries = Object.entries(points)
                .map(([num, data]) => ({ num, points: data.points || 0, debt: data.debt || 0 }))
                .sort((a, b) => b.points - a.points)
                .slice(0, 15);

            if (entries.length === 0) {
                await sock.sendMessage(from, { text: '📭 Aucun joueur enregistré pour le moment.' });
                return;
            }

            let list = '╔═════════════════════════════╗\n   🏆 *TOP 15 DES JOUEURS*\n╚═════════════════════════════╝\n\n';
            const medals = ['🥇', '🥈', '🥉'];
            entries.forEach((entry, i) => {
                const medal = medals[i] || `${i + 1}.`;
                const debtInfo = entry.debt > 0 ? ` (dette: ${entry.debt})` : '';
                list += `${medal} @${entry.num} — *${entry.points}* points${debtInfo}\n`;
            });

            await sock.sendMessage(from, {
                text: list,
                mentions: entries.map(e => `${e.num}@s.whatsapp.net`)
            });
            return;
        }

        if (input === 'points' || input === 'solde' || input === 'balance') {
            if (!points[userKey]) {
                points[userKey] = { points: 120, debt: 0 };
                savePoints(points);
            }
            const user = points[userKey];
            const debtInfo = user.debt > 0 ? `\n⚠️ *Dette:* ${user.debt} points` : '';
            await sock.sendMessage(from, {
                text: `💰 *VOTRE SOLDE*\n\n👤 @${userKey}\n🎯 Points: *${user.points}*${debtInfo}\n\n💡 *.pari* pour jouer`,
                mentions: [`${userKey}@s.whatsapp.net`]
            });
            return;
        }

        if (input === 'quitter') {
            delete activeGames[from];
            await sock.sendMessage(from, { text: '🏳️ Vous avez quitté le jeu. Vos points sont conservés.' });
            return;
        }

        if (!points[userKey]) {
            points[userKey] = { points: 120, debt: 0 };
            savePoints(points);
        }

        if (points[userKey].points <= 0 && points[userKey].debt <= 0) {
            points[userKey].points = 0;
            savePoints(points);
        }

        if (!activeGames[from]) {
            const question = QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)];
            const correct = Math.random() < 0.5 ? 'a' : 'b';
            activeGames[from] = {
                question,
                correct,
                sender: userKey
            };

            const user = points[userKey];
            const debtInfo = user.debt > 0 ? `\n⚠️ *Dette actuelle:* ${user.debt} points` : '';

            await sock.sendMessage(from, {
                text: `🎲 *JEU DE PARI* 🎲

📊 *Votre solde:* ${user.points} points${debtInfo}
━━━━━━━━━━━━━━━━━━

❓ *Choisissez entre:*

🅰️ *${question.a}*
🅱️ *${question.b}*

💡 Répondez *.pari a* ou *.pari b* pour parier
⚠️ Bonne réponse: +100 à +500 points
🎰 Jackpot rare (3%): +1500 points
💸 Mauvaise réponse: -50 à -200 points`
            });
            return;
        }

        const game = activeGames[from];
        const choice = input.charAt(0);

        if (choice !== 'a' && choice !== 'b') {
            await sock.sendMessage(from, {
                text: '❌ Répondez avec *.pari a* ou *.pari b*.\n💡 *.pari quitter* pour abandonner'
            });
            return;
        }

        if (game.sender !== userKey) {
            await sock.sendMessage(from, { text: '❌ Ce n\'est pas votre partie. Lancez la vôtre avec *.pari*.' });
            return;
        }

        const user = points[userKey];
        const isCorrect = choice === game.correct;

        if (isCorrect) {
            const winPoints = getRandomWinPoints();
            let totalWin = winPoints;
            let debtPaid = 0;

            if (user.debt > 0) {
                debtPaid = Math.min(user.debt, totalWin);
                user.debt -= debtPaid;
                totalWin -= debtPaid;
            }

            user.points += totalWin;
            savePoints(points);

            const rareBonus = winPoints === 1500 ? '\n\n🎰🎰🎰 *JACKPOT RARE!* 🎰🎰🎰\n🔥 +1500 points exceptionnels !' : '';
            const debtInfo = debtPaid > 0 ? `\n\n💳 *Dette remboursée:* ${debtPaid} points\n⚠️ *Dette restante:* ${user.debt} points` : '';

            await sock.sendMessage(from, {
                text: `🎉 *GAGNÉ!* 🎉

✅ Votre choix: ${game.question[choice]}
🎯 La bonne réponse: ${game.question[game.correct]}

💰 *+${winPoints} points!*${rareBonus}${debtInfo}
📊 *Nouveau solde:* ${user.points} points

💡 *.pari* pour rejouer
🏆 *.pari toplist* pour voir le top 15`
            });
        } else {
            const losePoints = getRandomLosePoints();
            user.points -= losePoints;
            if (user.points < 0) {
                user.debt += Math.abs(user.points);
                user.points = 0;
            }
            savePoints(points);

            const debtInfo = user.debt > 0 ? `\n\n⚠️ *Dette totale:* ${user.debt} points` : '';

            await sock.sendMessage(from, {
                text: `😢 *PERDU!* 😢

❌ Votre choix: ${game.question[choice]}
✅ La bonne réponse: ${game.question[game.correct]}

💸 *-${losePoints} points*
📊 *Nouveau solde:* ${user.points} points${debtInfo}

💡 *.pari* pour retenter votre chance`
            });
        }

        delete activeGames[from];

    } catch (error) {
        console.error('Erreur pari:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
        delete activeGames[from];
    }
}