import os from 'os';

export const meta = {
    name: 'uptime',
    description: 'Affiche l\'uptime du bot et les statistiques système',
    usage: '.uptime',
    category: 'Général'
};

function formatUptime(ms) {
    const s = Math.floor(ms / 1000);
    const d = Math.floor(s / 86400);
    const h = Math.floor((s % 86400) / 3600);
    const m = Math.floor((s % 3600) / 60);
    const sec = s % 60;
    return `${d}j ${h}h ${m}m ${sec}s`;
}

function formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function getCpuUsage() {
    return new Promise((resolve) => {
        const startMeasure = os.cpus().map(cpu => cpu.times);
        
        setTimeout(() => {
            const endMeasure = os.cpus().map(cpu => cpu.times);
            let totalIdle = 0;
            let totalTick = 0;
            
            for (let i = 0; i < startMeasure.length; i++) {
                const start = startMeasure[i];
                const end = endMeasure[i];
                
                const idleDiff = end.idle - start.idle;
                const totalDiff = (end.user - start.user) + (end.nice - start.nice) + (end.sys - start.sys) + (end.idle - start.idle) + (end.irq - start.irq);
                
                totalIdle += idleDiff;
                totalTick += totalDiff;
            }
            
            const usage = 100 - Math.round((totalIdle / totalTick) * 100);
            resolve(usage);
        }, 200);
    });
}

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        const uptime = formatUptime(process.uptime() * 1000);
        
        const totalMem = os.totalmem();
        const freeMem = os.freemem();
        const usedMem = totalMem - freeMem;
        const memUsagePercent = Math.round((usedMem / totalMem) * 100);
        
        const cpuUsage = await getCpuUsage();
        
        const platform = os.platform();
        const arch = os.arch();
        const cpus = os.cpus().length;
        const hostname = os.hostname();
        
        const nodeVersion = process.version;
        
        const text = `╔═════════════════════════════╗
   📊 *STATISTIQUES SYSTÈME*
╚═════════════════════════════╝

⏱️ *Uptime du bot:* ${uptime}

🖥️ *Système:*
• Plateforme: ${platform} (${arch})
• Processeurs: ${cpus} cœurs
• Hôte: ${hostname}
• Node.js: ${nodeVersion}

💻 *Processeur (CPU):*
• Utilisation: ${cpuUsage}%
• Modèle: ${os.cpus()[0].model.trim()}

🧠 *Mémoire (RAM):*
• Total: ${formatBytes(totalMem)}
• Utilisée: ${formatBytes(usedMem)} (${memUsagePercent}%)
• Libre: ${formatBytes(freeMem)}

📦 *Processus Node.js:*
• RAM utilisée: ${formatBytes(process.memoryUsage().rss)}
• Heap total: ${formatBytes(process.memoryUsage().heapTotal)}
• Heap utilisé: ${formatBytes(process.memoryUsage().heapUsed)}`;

        await sock.sendMessage(from, { text });
    } catch (error) {
        console.error('Erreur uptime:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}