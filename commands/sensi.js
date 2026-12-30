export const meta = {
    name: 'sensi',
    description: 'Génère des réglages de sensibilité Free Fire personnalisés',
    usage: '.sensi <modèle> [style] [doigts]',
    category: 'Général'
};

const DEVICE_DB = {
    'iphone': { ram: 6, hz: 60, size: 6.1, tier: 'high' },
    'iphone 15': { ram: 6, hz: 60, size: 6.1, tier: 'high' },
    'iphone 14': { ram: 6, hz: 60, size: 6.1, tier: 'high' },
    'iphone 13': { ram: 4, hz: 60, size: 6.1, tier: 'mid' },
    'samsung': { ram: 6, hz: 90, size: 6.5, tier: 'mid' },
    'galaxy s24': { ram: 8, hz: 120, size: 6.2, tier: 'high' },
    'galaxy s23': { ram: 8, hz: 120, size: 6.1, tier: 'high' },
    'galaxy a54': { ram: 6, hz: 120, size: 6.4, tier: 'mid' },
    'galaxy a15': { ram: 4, hz: 90, size: 6.5, tier: 'low' },
    'xiaomi': { ram: 6, hz: 90, size: 6.5, tier: 'mid' },
    'redmi note 13': { ram: 6, hz: 120, size: 6.67, tier: 'mid' },
    'redmi note 12': { ram: 4, hz: 120, size: 6.67, tier: 'mid' },
    'redmi 13c': { ram: 4, hz: 90, size: 6.74, tier: 'low' },
    'poco x6': { ram: 8, hz: 120, size: 6.67, tier: 'high' },
    'motorola': { ram: 4, hz: 90, size: 6.5, tier: 'mid' },
    'moto g73': { ram: 8, hz 120, size: 6.5, tier: 'mid' },
    'moto g54': { ram: 6, hz: 120, size: 6.5, tier: 'mid' },
    'moto e13': { ram: 2, hz: 60, size: 6.5, tier: 'low' }
};

const STYLES = {
    rush: { label: 'Agressif (Rush)', genMod: 1.05, dotMod: 1.05, scope2Mod: 0.95, scope4Mod: 0.90, sniperMod: 0.90 },
    balanced: { label: 'Équilibré', genMod: 1.0, dotMod: 1.0, scope2Mod: 1.0, scope4Mod: 1.0, sniperMod: 1.0 },
    sniper: { label: 'Sniper / Tactique', genMod: 0.90, dotMod: 0.95, scope2Mod: 1.05, scope4Mod: 1.10, sniperMod: 1.15 }
};

const FINGERS = {
    '2': { label: '2 doigts', genBoost: 5, dotBoost: 5, scope2Boost: 0, scope4Boost: 0, sniperBoost: 0, freeLook: 60 },
    '3': { label: '3 doigts (Claw)', genBoost: 0, dotBoost: 0, scope2Boost: 0, scope4Boost: 0, sniperBoost: 0, freeLook: 55 },
    '4': { label: '4 doigts (Claw)', genBoost: -5, dotBoost: -5, scope2Boost: -5, scope4Boost: -5, sniperBoost: -5, freeLook: 50 }
};

function clamp(v, min = 0, max = 200) {
    return Math.max(min, Math.min(max, Math.round(v)));
}

function calcSensi(device, style, fingers) {
    const base = { gen: 95, dot: 90, scope2: 85, scope4: 75, sniper: 55 };
    
    let gen = base.gen;
    let dot = base.dot;
    let scope2 = base.scope2;
    let scope4 = base.scope4;
    let sniper = base.sniper;
    
    if (device.tier === 'low') {
        gen -= 5; dot -= 5; scope2 -= 5; scope4 -= 5; sniper -= 5;
    } else if (device.tier === 'high') {
        gen += 5; dot += 5; scope2 += 5; scope4 += 5; sniper += 5;
    }
    
    if (device.hz >= 120) {
        gen -= 3; dot -= 3;
    } else if (device.hz <= 60) {
        gen += 3; dot += 3;
    }
    
    if (device.size <= 6.1) {
        gen += 5; dot += 5;
    } else if (device.size >= 6.7) {
        gen -= 5; dot -= 5;
    }
    
    gen *= style.genMod;
    dot *= style.dotMod;
    scope2 *= style.scope2Mod;
    scope4 *= style.scope4Mod;
    sniper *= style.sniperMod;
    
    gen += fingers.genBoost;
    dot += fingers.dotBoost;
    scope2 += fingers.scope2Boost;
    scope4 += fingers.scope4Boost;
    sniper += fingers.sniperBoost;
    
    return {
        general: clamp(gen),
        redDot: clamp(dot),
        scope2x: clamp(scope2),
        scope4x: clamp(scope4),
        sniper: clamp(sniper),
        freeLook: fingers.freeLook
    };
}

export default async function(sock, from, args, sender, isGroup, isNewsletter, messages, commands) {
    try {
        if (args.length === 0) {
            await sock.sendMessage(from, {
                text: `🎯 *GÉNÉRATEUR DE SENSIBILITÉ FREE FIRE*

📌 *Utilisation:*
*.sensi <modèle> [style] [doigts]*

💡 *Exemples:*
.sensi iphone 15 rush 4
.sensi redmi note 13 balanced 3
.sensi galaxy a54 sniper 2
.sensi moto g73 rush 4

🎮 *Styles:* rush, balanced, sniper
✋ *Doigts:* 2, 3, 4`
            });
            return;
        }

        const rawInput = args.join(' ').toLowerCase();
        const parts = rawInput.split(' ');
        
        let deviceKey = null;
        let styleKey = 'balanced';
        let fingersKey = '3';
        
        for (let i = parts.length; i > 0; i--) {
            const candidate = parts.slice(0, i).join(' ');
            if (DEVICE_DB[candidate]) {
                deviceKey = candidate;
                const remaining = parts.slice(i);
                for (const r of remaining) {
                    if (STYLES[r]) styleKey = r;
                    if (FINGERS[r]) fingersKey = r;
                }
                break;
            }
        }
        
        if (!deviceKey) {
            const available = Object.keys(DEVICE_DB).join(', ');
            await sock.sendMessage(from, {
                text: `❌ Modèle non reconnu.\n\n📱 *Modèles disponibles:*\n${available}\n\n💡 Exemple: .sensi iphone 15 rush 4`
            });
            return;
        }
        
        const device = DEVICE_DB[deviceKey];
        const style = STYLES[styleKey];
        const fingers = FINGERS[fingersKey];
        
        const sensi = calcSensi(device, style, fingers);
        
        const messageText = `🎯 *SENSIBILITÉ FREE FIRE CALCULÉE*
━━━━━━━━━━━━━━━━━━━━━━
📱 *Appareil:* ${deviceKey}
🎮 *Style:* ${style.label}
✋ *Doigts:* ${fingers.label}
━━━━━━━━━━━━━━━━━━━━━━

▪️ *Général:* ${sensi.general}
▪️ *Point Rouge:* ${sensi.redDot}
▪️ *Scope 2x:* ${sensi.scope2x}
▪️ *Scope 4x:* ${sensi.scope4x}
▪️ *Sniper:* ${sensi.sniper}
▪️ *Free Look:* ${sensi.freeLook}

━━━━━━━━━━━━━━━━━━━━━━
💡 *Conseil:* Ces valeurs sont calculées selon ton appareil. Teste-les en Training et ajuste de ±5 points si besoin.

> VØRΞXIA | Free Fire Sensi`;

        await sock.sendMessage(from, { text: messageText });

    } catch (error) {
        console.error('Erreur sensi:', error);
        await sock.sendMessage(from, { text: `❌ Erreur: ${error.message}` });
    }
}