export const meta = {
    name: 'jeu',
    description: 'Joue à des mini-jeux (morpion, pendu, juste prix, pierre-feuille-ciseaux)',
    usage: '.jeu | .jeu abandon | .jeu quitter',
    category: 'Fun'
};

const games = {};

const WORDS = [
    { word: 'ordinateur', hint: 'Objet électronique pour travailler' },
    { word: 'whatsapp', hint: 'Application de messagerie' },
    { word: 'telephone', hint: 'Appareil pour appeler' },
    { word: 'musique', hint: 'Art des sons' },
    { word: 'cuisine', hint: 'Endroit pour cuisiner' },
    { word: 'voyage', hint: 'Action de se déplacer loin' },
    { word: 'voiture', hint: 'Moyen de transport à 4 roues' },
    { word: 'montagne', hint: 'Élévation naturelle du terrain' },
    { word: 'bouteille', hint: 'Contenant pour liquide' },
    { word: 'jardin', hint: 'Espace vert avec des plantes' }
];

function getRandomItem(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

function checkWin(board) {
    const lines = [
        [0,1,2],[3,4,5],[6,7,8],
        [0,3,6],[1,4,7],[2,5,8],
        [0,4,8],[2,4,6]
    ];
    for (const [a,b,c] of lines) {
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            return board[a];
        }
    }
    if (board.every(c => c !== '')) return 'draw';
    return null;
}

function displayBoard(board) {
    let result = '';
    for (let i = 0; i < 3; i++) {
        const row = [];
        for (let j = 0; j < 3; j++) {
            const val = board[i * 3 + j];
            row.push(val === 'X' ? '❌' : val === 'O' ? '⭕' : '⬜');
        }
        result += row.join(' ') + '\n';
    }
    return result;
}

async function showMenu(sock, from) {
    await sock.sendMessage(from, {
        text: `╔═════════════════════════════╗
      🎮 *NEXORA GAMES* 🎮
╚═════════════════════════════╝

📌 *Choisissez un jeu en répondant avec le numéro:*

*1️⃣* Morpion
*2️⃣* Le Pendu
*3️⃣* Le Juste Prix
*4️⃣* Pierre-Feuille-Ciseaux

💡 *.jeu quitter* pour revenir au menu
💡 *.jeu abandon* pour abandonner la partie en cours`
    });
    games[from] = { step: 'select_game' };
}

async function startMorpion(sock, from) {
    games[from] = {
        step: 'morpion',
        board: ['', '', '', '', '', '', '', '', '']
    };
    await sock.sendMessage(from, {
        text: `❌ *MORPION* ❌

📖 *Règles:*
Vous êtes les ❌ et le bot est les ⭕.
Placez 3 symboles alignés (horizontal, vertical ou diagonal) pour gagner.

🎯 *Comment jouer:*
Envoyez un numéro de 1 à 9 pour placer votre ❌ :
1️⃣2️⃣3️⃣
4️⃣5️⃣6️⃣
7️⃣8️⃣9️⃣

💡 *.jeu abandon* pour abandonner
💡 *.jeu quitter* pour revenir au menu

${displayBoard(games[from].board)}`
    });
}

async function startPendu(sock, from) {
    const wordObj = getRandomItem(WORDS);
    games[from] = {
        step: 'pendu',
        word: wordObj.word,
        hint: wordObj.hint,
        guessed: [],
        lives: 6
    };
    const display = wordObj.word.split('').map(() => '_').join(' ');
    await sock.sendMessage(from, {
        text: `🔤 *LE PENDU* 🔤

📖 *Règles:*
Devinez le mot caché lettre par lettre. Vous avez 6 vies.
Chaque mauvaise lettre vous fait perdre une vie.

🎯 *Comment jouer:*
Envoyez une lettre (a-z) pour la proposer.

📖 *Indice:* ${wordObj.hint}
🔤 *Mot:* ${display}
❤️ *Vies:* 6

💡 *.jeu abandon* pour abandonner
💡 *.jeu quitter* pour revenir au menu`
    });
}

async function startJustePrix(sock, from) {
    const target = Math.floor(Math.random() * 100) + 1;
    games[from] = {
        step: 'juste_prix',
        target,
        attempts: 0
    };
    await sock.sendMessage(from, {
        text: `🎯 *LE JUSTE PRIX* 🎯

📖 *Règles:*
J'ai choisi un nombre secret entre 1 et 100.
Devinez-le en un minimum de tentatives.
Je vous dirai si c'est plus grand 📈 ou plus petit 📉

🎯 *Comment jouer:*
Envoyez un nombre entre 1 et 100.

💡 *.jeu abandon* pour abandonner
💡 *.jeu quitter* pour revenir au menu`
    });
}

async function startPFC(sock, from) {
    games[from] = { step: 'pfc' };
    await sock.sendMessage(from, {
        text: `✊ *PIERRE-FEUILLE-CISEAUX* ✋

📖 *Règles:*
Pierre bat Ciseaux, Ciseaux bat Feuille, Feuille bat Pierre.

🎯 *Comment jouer:*
Envoyez:
1️⃣ Pierre
2️⃣ Feuille
3️⃣ Ciseaux

💡 *.jeu abandon* pour abandonner
💡 *.jeu quitter* pour revenir au menu`
    });
}

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const input = args.join(' ').toLowerCase().trim();
        const state = games[from];

        if (input === 'quitter' || input === 'menu') {
            if (!state) {
                await showMenu(sock, from);
                return;
            }
            delete games[from];
            await showMenu(sock, from);
            return;
        }

        if (input === 'abandon' || input === 'abandonner') {
            if (!state || state.step === 'select_game') {
                await sock.sendMessage(from, { text: '❌ Aucune partie en cours à abandonner.' });
                return;
            }
            delete games[from];
            await sock.sendMessage(from, {
                text: '🏳️ *Vous avez abandonné!*\n\n🤖 Le bot gagne cette manche.\n\n💡 *.jeu* pour recommencer'
            });
            return;
        }

        if (!state || input === '') {
            await showMenu(sock, from);
            return;
        }

        if (state.step === 'select_game') {
            const choice = parseInt(input);
            if (choice === 1) { await startMorpion(sock, from); return; }
            if (choice === 2) { await startPendu(sock, from); return; }
            if (choice === 3) { await startJustePrix(sock, from); return; }
            if (choice === 4) { await startPFC(sock, from); return; }
            await sock.sendMessage(from, { text: '❌ Choix invalide. Répondez avec 1, 2, 3 ou 4.\n💡 *.jeu quitter* pour revenir au menu' });
            return;
        }

        if (state.step === 'morpion') {
            const pos = parseInt(input) - 1;
            if (isNaN(pos) || pos < 0 || pos > 8) {
                await sock.sendMessage(from, { text: '❌ Envoyez un numéro entre 1 et 9.\n💡 *.jeu abandon* pour abandonner' });
                return;
            }
            if (state.board[pos] !== '') {
                await sock.sendMessage(from, { text: '❌ Cette case est déjà prise. Choisissez une autre case.' });
                return;
            }

            state.board[pos] = 'X';
            let winner = checkWin(state.board);
            if (winner) {
                if (winner === 'X') {
                    await sock.sendMessage(from, { text: `🎉 *VOUS AVEZ GAGNÉ!*\n\n${displayBoard(state.board)}\n\n💡 *.jeu* pour rejouer` });
                } else {
                    await sock.sendMessage(from, { text: `🤝 *MATCH NUL!*\n\n${displayBoard(state.board)}\n\n💡 *.jeu* pour rejouer` });
                }
                delete games[from];
                return;
            }

            const empty = state.board.map((v, i) => v === '' ? i : -1).filter(i => i >= 0);
            if (empty.length > 0) {
                const botMove = empty[Math.floor(Math.random() * empty.length)];
                state.board[botMove] = 'O';
                winner = checkWin(state.board);
                if (winner) {
                    if (winner === 'O') {
                        await sock.sendMessage(from, { text: `😢 *L'IA A GAGNÉ!*\n\n${displayBoard(state.board)}\n\n💡 *.jeu* pour rejouer` });
                    } else {
                        await sock.sendMessage(from, { text: `🤝 *MATCH NUL!*\n\n${displayBoard(state.board)}\n\n💡 *.jeu* pour rejouer` });
                    }
                    delete games[from];
                    return;
                }
            }

            await sock.sendMessage(from, {
                text: `❌ *MORPION*\n\n${displayBoard(state.board)}\nVotre tour (1-9):`
            });
            return;
        }

        if (state.step === 'pendu') {
            const letter = input.charAt(0);
            if (!/^[a-z]$/.test(letter)) {
                await sock.sendMessage(from, { text: '❌ Envoyez une seule lettre de A à Z.\n💡 *.jeu abandon* pour abandonner' });
                return;
            }
            if (state.guessed.includes(letter)) {
                await sock.sendMessage(from, { text: '❌ Vous avez déjà deviné cette lettre.' });
                return;
            }
            state.guessed.push(letter);

            if (!state.word.includes(letter)) {
                state.lives--;
                if (state.lives <= 0) {
                    await sock.sendMessage(from, {
                        text: `💀 *PERDU!*\n\nLe mot était: *${state.word.toUpperCase()}*\n\n💡 *.jeu* pour rejouer`
                    });
                    delete games[from];
                    return;
                }
            }

            const display = state.word.split('').map(l => state.guessed.includes(l) ? l.toUpperCase() : '_').join(' ');
            const won = state.word.split('').every(l => state.guessed.includes(l));

            if (won) {
                await sock.sendMessage(from, {
                    text: `🎉 *GAGNÉ!*\n\nLe mot était: *${state.word.toUpperCase()}*\n\n💡 *.jeu* pour rejouer`
                });
                delete games[from];
                return;
            }

            await sock.sendMessage(from, {
                text: `🔤 *LE PENDU*\n\n📖 Indice: ${state.hint}\n🔤 Mot: ${display}\n❤️ Vies: ${state.lives}\n📝 Lettres: ${state.guessed.join(', ')}\n\nEnvoyez une lettre:`
            });
            return;
        }

        if (state.step === 'juste_prix') {
            const guess = parseInt(input);
            if (isNaN(guess) || guess < 1 || guess > 100) {
                await sock.sendMessage(from, { text: '❌ Envoyez un nombre entre 1 et 100.\n💡 *.jeu abandon* pour abandonner' });
                return;
            }
            state.attempts++;

            if (guess === state.target) {
                await sock.sendMessage(from, {
                    text: `🎉 *BRAVO!*\n\nVous avez trouvé le nombre *${state.target}* en ${state.attempts} tentative(s)!\n\n💡 *.jeu* pour rejouer`
                });
                delete games[from];
                return;
            }

            const hint = guess < state.target ? '📈 Plus grand' : '📉 Plus petit';
            await sock.sendMessage(from, {
                text: `🎯 *JUSTE PRIX*\n\nVotre essai: ${guess}\n${hint}\nTentatives: ${state.attempts}\n\nEnvoyez un autre nombre:`
            });
            return;
        }

        if (state.step === 'pfc') {
            const choice = parseInt(input);
            const choices = { 1: 'Pierre', 2: 'Feuille', 3: 'Ciseaux' };
            if (!choices[choice]) {
                await sock.sendMessage(from, { text: '❌ Répondez avec 1, 2 ou 3.\n💡 *.jeu abandon* pour abandonner' });
                return;
            }

            const botChoice = Math.floor(Math.random() * 3) + 1;
            const user = choices[choice];
            const bot = choices[botChoice];

            let result;
            if (choice === botChoice) {
                result = '🤝 Égalité!';
            } else if (
                (choice === 1 && botChoice === 3) ||
                (choice === 2 && botChoice === 1) ||
                (choice === 3 && botChoice === 2)
            ) {
                result = '🎉 Vous avez gagné!';
            } else {
                result = '😢 Vous avez perdu!';
            }

            await sock.sendMessage(from, {
                text: `✊ *PIERRE-FEUILLE-CISEAUX*\n\n👤 Vous: ${user}\n🤖 Bot: ${bot}\n\n${result}\n\n💡 *.jeu* pour rejouer`
            });
            delete games[from];
            return;
        }

    } catch (error) {
        console.error('Erreur jeu:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
        delete games[from];
    }
}