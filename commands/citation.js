import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import ffmpeg from 'fluent-ffmpeg';
import ffmpegPath from 'ffmpeg-static';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const audiosDir = path.join(__dirname, '..', 'assets', 'audios');
const tempDir = path.join(__dirname, '..', 'temp');

if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
}

if (ffmpegPath) {
    ffmpeg.setFfmpegPath(ffmpegPath);
}

const CITATIONS = [
    "Le plus fort n'est pas celui qui crie le plus fort, mais celui qui se bat en silence.",
    "J'ai grandi dans la technologie et je mourrai en la créant.",
    "Le succès appartient à ceux qui osent commencer, pas à ceux qui attendent.",
    "Chaque ligne de code est une victoire silencieuse sur l'impossible.",
    "La discipline bat le talent quand le talent ne travaille pas.",
    "Ceux qui rêvent la nuit vivent des rêves que les autres ignorent.",
    "Le futur appartient à ceux qui croient en la beauté de leurs rêves.",
    "Ne laisse personne te dire que tu ne peux pas. Même pas toi.",
    "La meilleure revanche, c'est le succès.",
    "Tomber sept fois, se relever huit.",
    "Le travail silencieux parle plus fort que les mots.",
    "Crois en toi et tout devient possible.",
    "La patience est une arme que peu savent manier.",
    "Chaque échec est une leçon déguisée.",
    "Le courage n'est pas l'absence de peur, mais la volonté d'avancer.",
    "On ne devient pas fort par hasard, on le devient par choix.",
    "La vision sans action n'est qu'un rêve.",
    "Le vrai leader crée des leaders, pas des suiveurs.",
    "Ta seule limite, c'est celle que tu acceptes.",
    "L'excellence n'est pas un acte, mais une habitude.",
    "Ce que tu construis dans l'ombre brillera dans la lumière.",
    "Le respect se gagne, il ne se demande pas.",
    "Reste humble, travaille dur, garde la foi.",
    "Les grandes choses prennent du temps.",
    "La créativité est l'intelligence qui s'amuse.",
    "Le digital n'a pas de frontières, ton esprit non plus.",
    "Innovate, Automate, Simplify.",
    "Sois la version du monde que tu veux voir.",
    "L'avenir appartient aux bâtisseurs.",
    "Un esprit calme construit des empires.",
    "Le succès laisse des traces, pas des excuses.",
    "Chaque jour est une nouvelle chance de devenir meilleur.",
    "Ne pleure pas parce que c'est fini, souris parce que c'est arrivé.",
    "La douleur d'aujourd'hui est la force de demain.",
    "Si tu veux quelque chose que tu n'as jamais eu, fais quelque chose que tu n'as jamais fait.",
    "Le moment le plus sombre de la nuit précède le lever du soleil.",
    "Personne ne peut te faire sentir inférieur sans ton consentement.",
    "La vie est un mystère qu'il faut vivre, et non un problème à résoudre.",
    "Ne baisse jamais la tête. Garde toujours les yeux fixés sur l'horizon.",
    "Le vrai bonheur ne dépend d'aucune circonstance extérieure.",
    "Ce qui ne te tue pas te rend plus fort.",
    "Le seul moyen de faire du bon travail est d'aimer ce que tu fais.",
    "Rappelle-toi pourquoi tu as commencé quand tu as envie d'abandonner.",
    "Les cicatrices sont la preuve que tu as survécu à des choses pires.",
    "Personne ne se souviendra de tes nuits blanches, mais toi oui.",
    "Le silence est parfois la meilleure réponse.",
    "Un jour, tu raconteras cette période de ta vie avec fierté.",
    "Sois assez courageux pour recommencer à zéro si nécessaire.",
    "L'espoir est la seule chose plus forte que la peur.",
    "Ton potentiel est infini, ne te limite pas toi-même."
];

function getRandom(arr) {
    return arr[Math.floor(Math.random() * arr.length)];
}

async function convertToAac(inputPath, outputPath) {
    return new Promise((resolve, reject) => {
        ffmpeg(inputPath)
            .outputOptions(['-c:a', 'aac', '-b:a', '128k'])
            .on('end', () => resolve(outputPath))
            .on('error', (err) => reject(err))
            .save(outputPath);
    });
}

export const meta = {
    name: 'citation',
    description: 'Envoie une citation aléatoire avec un audio',
    usage: '.citation',
    category: 'Fun'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (!fs.existsSync(audiosDir)) {
            fs.mkdirSync(audiosDir, { recursive: true });
        }

        const citation = getRandom(CITATIONS);
        const audioFiles = fs.readdirSync(audiosDir).filter(f =>
            f.endsWith('.m4a') || f.endsWith('.mp3') || f.endsWith('.aac') || f.endsWith('.ogg')
        );

        const textMessage = `💭 *CITATION DU JOUR*\n\n"${citation}"\n\n━━━━━━━━━━━━━━━━━━\n> NEXORA MD | Inspire & Élève`;

        if (audioFiles.length > 0) {
            const randomAudio = getRandom(audioFiles);
            const audioPath = path.join(audiosDir, randomAudio);

            await sock.sendMessage(from, { text: textMessage });

            const isAac = randomAudio.endsWith('.aac');
            let finalPath = audioPath;
            let mimetype = 'audio/aac';

            if (!isAac) {
                const convertedPath = path.join(tempDir, `cit_${Date.now()}.aac`);
                try {
                    await convertToAac(audioPath, convertedPath);
                    finalPath = convertedPath;
                } catch (convErr) {
                    console.error('Erreur conversion AAC:', convErr.message);
                    await sock.sendMessage(from, { text: '⚠️ Impossible de préparer l\'audio.' });
                    return;
                }
            }

            const audioBuffer = fs.readFileSync(finalPath);

            if (audioBuffer && audioBuffer.length > 0) {
                await sock.sendMessage(from, {
                    audio: audioBuffer,
                    mimetype: mimetype,
                    ptt: false
                });
            }

            if (finalPath !== audioPath && fs.existsSync(finalPath)) {
                fs.unlinkSync(finalPath);
            }

        } else {
            await sock.sendMessage(from, { text: textMessage });
            await sock.sendMessage(from, {
                text: '⚠️ Aucun fichier audio trouvé dans assets/audios. Ajoutez des fichiers .m4a, .mp3 ou .aac.'
            });
        }

    } catch (error) {
        console.error('Erreur citation:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}