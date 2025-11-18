// battle-core/status-manager.js
export class StatusManager {
    constructor(battleCore) {
        this.core = battleCore;
    }

    updateStatus(squad) {
        squad.buffs = squad.buffs.filter(b => {
            if(b.independent) {
                b.duration--;
                return b.duration > 0;
            }
            return true;
        });
        
        const uniqueBuffs = {};
        squad.buffs.forEach(b => {
            if(!b.independent) {
                if (!uniqueBuffs[b.type] || b.duration > uniqueBuffs[b.type].duration) {
                    uniqueBuffs[b.type] = b;
                }
            }
        });
        squad.buffs = [...squad.buffs.filter(b => b.independent), ...Object.values(uniqueBuffs)];
        squad.buffs.forEach(b => { if(!b.independent) b.duration--; });
        squad.buffs = squad.buffs.filter(b => b.duration > 0);

        squad.debuffs = squad.debuffs.filter(d => {
            if (d.type === 'arcaneMark') return d.stacks > 0;
            return --d.duration > 0;
        });
        
        squad.patk = squad.base.patk;
        squad.matk = squad.base.matk;
        squad.pdef = squad.base.pdef;
        squad.mdef = squad.base.mdef;
        
        const strongBodyBuffs = squad.buffs.filter(b => b.type === 'strongBody');
        if (strongBodyBuffs.length > 0) {
            const totalBonus = strongBodyBuffs.length * this.core.cfg.skills.shield.strongBodyValue;
            squad.pdef *= (1 + totalBonus / 100);
            squad.mdef *= (1 + totalBonus / 100);
        }

        squad.buffs.forEach(b => {
            if (b.type === 'arcaneAmp') {
                squad.patk *= (1 + b.value / 100);
                squad.matk *= (1 + b.value / 100);
            } else if (b.type === 'flameImpact') {
                const val = b.stacks * b.value;
                squad.patk *= (1 + val / 100);
            }
        });
    }

    addBuff(squad, type, duration, value = 0, maxStacks = 1, isStackable = true, independent = false) {
        if (independent) {
            squad.buffs.push({ type, duration, value, stacks: 1, independent: true });
            return squad.buffs.filter(b => b.type === type).length;
        }
        let buff = squad.buffs.find(b => b.type === type && !b.independent);
        if (buff) {
            buff.duration = duration;
            if (isStackable && buff.stacks < maxStacks) buff.stacks++;
        } else {
            squad.buffs.push({ type, duration, value, stacks: 1, independent: false });
        }
        return buff ? buff.stacks : 1;
    }

    addDebuff(squad, type, duration, value = 0, maxStacks = 1) {
        let debuff = squad.debuffs.find(d => d.type === type);
        if (debuff) {
            if(duration > 0) debuff.duration = duration;
            if (debuff.stacks < maxStacks) debuff.stacks++;
        } else {
            squad.debuffs.push({ type, duration, value, stacks: 1 });
        }
        return debuff ? debuff.stacks : 1;
    }
}
// === STATUS_MANAGER_END ===