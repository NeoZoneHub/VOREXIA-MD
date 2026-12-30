import tls from 'tls';
import net from 'net';
import dns from 'dns/promises';

export const meta = {
    name: 'sni',
    description: 'Teste un ou plusieurs SNI (domaines) sur un serveur TLS',
    usage: '.sni <domaine> [ip] | .sni <domaine1> <domaine2> ...',
    category: 'Réseaux'
};

function testTlsHandshake(host, servername) {
    return new Promise((resolve) => {
        const start = Date.now();
        const options = {
            host: host,
            port: 443,
            servername: servername,
            rejectUnauthorized: false,
            timeout: 10000
        };

        const socket = tls.connect(options, () => {
            const cert = socket.getPeerCertificate();
            const cipher = socket.getCipher();
            const protocol = socket.getProtocol();
            const authorized = socket.authorized;
            const authError = socket.authorizationError ? String(socket.authorizationError) : null;
            const latency = Date.now() - start;

            const validFrom = cert.valid_from ? new Date(cert.valid_from) : null;
            const validTo = cert.valid_to ? new Date(cert.valid_to) : null;
            const daysLeft = validTo ? Math.ceil((validTo - Date.now()) / 86400000) : null;

            socket.end();
            resolve({
                success: true,
                protocol,
                cipher: cipher?.name || 'Inconnu',
                authorized,
                authError,
                latency,
                subject: cert.subject?.CN || 'Inconnu',
                issuer: cert.issuer?.O || cert.issuer?.CN || 'Inconnu',
                issuerCN: cert.issuer?.CN || 'Inconnu',
                validFrom,
                validTo,
                daysLeft,
                san: cert.subjectaltname || 'Aucun',
                serial: cert.serialNumber || 'Inconnu',
                fingerprint: cert.fingerprint || 'Inconnu'
            });
        });

        socket.on('error', (err) => {
            resolve({ success: false, error: err.message, latency: Date.now() - start });
        });

        socket.on('timeout', () => {
            socket.destroy();
            resolve({ success: false, error: 'Timeout (10s)', latency: Date.now() - start });
        });
    });
}

async function resolveIps(domain) {
    try {
        const res = await dns.lookup(domain, { all: true });
        return res.map(r => r.address);
    } catch {
        return [];
    }
}

function formatDate(d) {
    if (!d) return 'Inconnue';
    return d.toISOString().replace('T', ' ').substring(0, 19) + ' UTC';
}

function formatResult(domain, targetIp, result, resolvedIps) {
    if (result.success) {
        const validIcon = result.authorized ? '✅' : '⚠️';
        const expiryIcon = result.daysLeft !== null && result.daysLeft < 0 ? '❌' : result.daysLeft < 30 ? '⚠️' : '✅';
        const lines = [
            `✅ *SNI FONCTIONNEL*`,
            ``,
            `🌐 *Domaine* : ${domain}`,
            `📡 *Cible testée* : ${targetIp}`,
            resolvedIps.length ? `🔎 *IP résolue(s)* : ${resolvedIps.join(', ')}` : `🔎 *IP résolue(s)* : aucune`,
            `🔒 *Protocole* : ${result.protocol}`,
            `🔐 *Chiffrement* : ${result.cipher}`,
            `⏱️ *Latence* : ${result.latency} ms`,
            ``,
            `${validIcon} *Certificat valide* : ${result.authorized ? 'Oui' : 'Non' + (result.authError ? ' (' + result.authError + ')' : '')}`,
            `📜 *Sujet (CN)* : ${result.subject}`,
            `🏢 *Émetteur* : ${result.issuer}`,
            `🏷️ *Émetteur CN* : ${result.issuerCN}`,
            `📅 *Valide depuis* : ${formatDate(result.validFrom)}`,
            `📅 *Expire le* : ${formatDate(result.validTo)}`,
            `${expiryIcon} *Jours restants* : ${result.daysLeft !== null ? result.daysLeft + ' jours' : 'Inconnu'}`,
            `🧩 *SAN* : ${result.san}`,
            `#️⃣ *Numéro de série* : ${result.serial}`,
            `🧬 *Empreinte* : ${result.fingerprint.substring(0, 40)}...`
        ];
        return lines.join('\n');
    } else {
        return [
            `❌ *SNI ÉCHOUÉ*`,
            ``,
            `🌐 *Domaine* : ${domain}`,
            `📡 *Cible testée* : ${targetIp}`,
            resolvedIps.length ? `🔎 *IP résolue(s)* : ${resolvedIps.join(', ')}` : `🔎 *IP résolue(s)* : aucune`,
            `⏱️ *Latence* : ${result.latency} ms`,
            `📝 *Erreur* : ${result.error}`
        ].join('\n');
    }
}

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (args.length === 0) {
            await sock.sendMessage(from, {
                text: [
                    `❌ *Utilisation de .sni*`,
                    ``,
                    `*.sni <domaine>* — teste un SNI sur son IP résolue`,
                    `*.sni <domaine> <ip>* — teste un SNI sur une IP précise`,
                    `*.sni <domaine1> <domaine2> ...* — teste plusieurs SNI`,
                    ``,
                    `💡 *Exemples* :`,
                    `.sni www.cloudflare.com`,
                    `.sni google.com 142.250.72.14`,
                    `.sni github.com cloudflare.com`
                ].join('\n')
            });
            return;
        }

        const targets = [];

        for (let i = 0; i < args.length; i++) {
            const raw = args[i];
            const cleaned = raw.replace(/^https?:\/\//, '').split('/')[0].trim();
            if (!cleaned) continue;

            const isIp = net.isIP(cleaned) !== 0;
            const next = args[i + 1];
            const nextIsIp = next && net.isIP(next) !== 0;

            if (isIp) {
                continue;
            }

            if (nextIsIp) {
                targets.push({ domain: cleaned, ip: next });
                i++;
            } else {
                targets.push({ domain: cleaned, ip: cleaned });
            }
        }

        if (targets.length === 0) {
            await sock.sendMessage(from, { text: '❌ Aucun domaine valide fourni.' });
            return;
        }

        if (targets.length > 5) {
            await sock.sendMessage(from, { text: '❌ Maximum 5 SNI par commande.' });
            return;
        }

        await sock.sendMessage(from, {
            text: `🔍 Test de ${targets.length} SNI en cours...`
        });

        const outputs = [];

        for (const { domain, ip } of targets) {
            const resolvedIps = ip === domain ? await resolveIps(domain) : [];
            const result = await testTlsHandshake(ip, domain);
            outputs.push(formatResult(domain, ip, result, resolvedIps));
        }

        const header = `🛰️ *RAPPORT SNI* — ${new Date().toISOString().replace('T', ' ').substring(0, 19)} UTC\n\n`;
        await sock.sendMessage(from, { text: header + outputs.join('\n\n━━━━━━━━━━━━━━━━━━\n\n') });

    } catch (error) {
        console.error('Erreur sni:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}