import dns from 'dns';
import axios from 'axios';

export const meta = {
    name: 'scan',
    description: 'Scanne un site web et renvoie ses informations réseau',
    usage: '.scan <domaine_ou_url>',
    category: 'Réseaux'
};

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (args.length === 0) {
            await sock.sendMessage(from, { 
                text: '❌ Utilisation: *.scan <domaine>*\n\n💡 Exemple: .scan google.com' 
            });
            return;
        }

        let target = args[0].replace(/^https?:\/\//, '').split('/')[0];
        
        await sock.sendMessage(from, { text: `🛰️ Analyse réseau de *${target}*...` });

        let ipAddress = 'Introuvable';
        let ipData = null;
        let dnsRecords = {};
        let serverHeader = 'Inconnu';
        let technologies = [];
        let statusCode = 'Inconnu';

        try {
            ipAddress = await dns.promises.lookup(target).then(res => res.address);
            
            const ipApiRes = await axios.get(`http://ip-api.com/json/${ipAddress}?fields=status,country,regionName,city,isp,org,as,query&lang=fr`, { timeout: 10000 });
            if (ipApiRes.data && ipApiRes.data.status === 'success') {
                ipData = ipApiRes.data;
            }

            try {
                const mx = await dns.promises.resolveMx(target);
                if (mx && mx.length > 0) dnsRecords.mx = mx.map(r => r.exchange).join(', ');
            } catch (e) {}

            try {
                const ns = await dns.promises.resolveNs(target);
                if (ns && ns.length > 0) dnsRecords.ns = ns.join(', ');
            } catch (e) {}

            try {
                const txt = await dns.promises.resolveTxt(target);
                if (txt && txt.length > 0) {
                    dnsRecords.txt = txt.map(r => r.join('')).join(' | ').substring(0, 100) + '...';
                }
            } catch (e) {}

        } catch (e) {
            console.error('Erreur DNS:', e.message);
        }

        try {
            const webRes = await axios.get(`https://${target}`, {
                timeout: 15000,
                validateStatus: () => true,
                headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
            });

            statusCode = webRes.status;
            serverHeader = webRes.headers['server'] || 'Inconnu';

            const poweredBy = webRes.headers['x-powered-by'];
            if (poweredBy) technologies.push(poweredBy);

            if (serverHeader !== 'Inconnu') technologies.push(serverHeader);

            const securityHeaders = [];
            if (webRes.headers['strict-transport-security']) securityHeaders.push('HSTS');
            if (webRes.headers['content-security-policy']) securityHeaders.push('CSP');
            if (webRes.headers['x-frame-options']) securityHeaders.push('X-Frame-Options');
            if (webRes.headers['x-content-type-options']) securityHeaders.push('X-Content-Type-Options');
            
            if (securityHeaders.length > 0) {
                technologies.push(...securityHeaders.map(h => `Header: ${h}`));
            }

        } catch (e) {
            console.error('Erreur Web:', e.message);
        }

        let report = `╔═════════════════════════════╗\n   🛰️ *SCAN RÉSEAU*\n╚═════════════════════════════╝\n\n`;
        report += `🎯 *Cible:* ${target}\n`;
        report += `🟢 *Statut HTTP:* ${statusCode}\n\n`;

        report += `📍 *LOCALISATION & IP*\n`;
        report += `🆔 IP: ${ipAddress}\n`;
        if (ipData) {
            report += `🌍 Pays: ${ipData.country}\n`;
            report += `🏙️ Ville: ${ipData.city} (${ipData.regionName})\n`;
            report += `📡 FAI: ${ipData.isp}\n`;
            report += `🏢 Organisation: ${ipData.org}\n`;
            report += `🔗 AS: ${ipData.as}\n\n`;
        } else {
            report += `⚠️ Géolocalisation indisponible.\n\n`;
        }

        report += `🌐 *DNS*\n`;
        if (dnsRecords.mx) report += `📧 MX: ${dnsRecords.mx.substring(0, 50)}...\n`;
        if (dnsRecords.ns) report += `📡 NS: ${dnsRecords.ns.substring(0, 50)}...\n`;
        if (dnsRecords.txt) report += `📝 TXT: ${dnsRecords.txt}\n`;
        if (!dnsRecords.mx && !dnsRecords.ns && !dnsRecords.txt) report += `Aucun enregistrement DNS majeur trouvé.\n`;
        report += `\n`;

        report += `⚙️ *SERVEUR & TECH*\n`;
        report += `🖥️ Serveur Web: ${serverHeader}\n`;
        if (technologies.length > 0) {
            report += `🛠️ Techs détectées:\n${technologies.map(t => `  - ${t}`).join('\n')}\n`;
        } else {
            report += `🛠️ Aucune technologie spécifique détectée.\n`;
        }
        report += `\n💡 _VØRΞXIA MD | Réseaux_`;

        await sock.sendMessage(from, { text: report });

    } catch (error) {
        console.error('Erreur scan:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}