// battle-core/battle-round.js
export class BattleRound {
    constructor(battleCore) {
        this.core = battleCore;
    }

    runRound(isSilent = false) {
        if (this.core.checkWinner(isSilent)) return true;
        this.core.round++;
        if (!isSilent) this.core.addLog('round_start', null, '');
        this.core.squads.forEach(s => this.core.updateStatus(s));
        [1, 2].forEach(aid => {
            this.core.armyFlags[aid].magicBombardActive = false;
            if (this.core.round > 0 && this.core.round % this.core.cfg.skills.mage.magicBombardInterval === 0) {
                if (this.core.squads.some(s => s.aid === aid && s.type === 'mage' && s.count > 0 && !s.debuffs.some(d => d.type === 'silenced')) && Math.random() < this.core.cfg.skills.mage.magicBombardChance / 100) {
                    this.core.armyFlags[aid].magicBombardActive = true;
                }
            }
        });
        if (!isSilent) this.core.addLog('phase', null, '指令判定阶段');
        const actionQueue = [];
        ['shield', 'spear', 'archer', 'mage'].forEach(type => {
            this.core.squads.filter(s => s.type === type && s.count > 0).forEach(attacker => {
                this.core.findAndQueueTargets(attacker, actionQueue, isSilent);
            });
        });
        if (!isSilent) this.core.addLog('phase', null, '伤害计算阶段');
        const damagePool = {};
        for (const action of actionQueue) {
            const { finalDamage, physDmg, magicDmg, logData } = this.core.calculateDamage(action, isSilent);
            if (!damagePool[action.target.id]) damagePool[action.target.id] = [];
            damagePool[action.target.id].push({ sourceId: action.attacker.id, damage: finalDamage, physDmg, magicDmg });
            if (logData) {
                this.core.addLog('calculation', action.attacker.aid, '', logData);
            }
        }
        if (!isSilent) this.core.addLog('phase', null, '回合结算阶段');
        const settlementLogs = [];
        this.core.squads.forEach(s => {
            const damages = damagePool[s.id] || [];
            let totalDamage = damages.reduce((sum, d) => sum + d.damage, 0);
            if (totalDamage <= 0) return;
            const initialCount = s.count;
            s.hp = Math.max(0, s.hp - totalDamage);
            s.count = (s.maxHp === Infinity) ? initialCount : Math.ceil(s.hp / s.maxHp);
            const casualties = initialCount - s.count;
            let summary = `[${s.id}] 共受到 ${this.core.formatNum(totalDamage)} 伤害, 阵亡 ${this.core.formatNum(casualties)} (剩余 ${this.core.formatNum(s.count)})`;
            damages.forEach(d => {
                if (this.core.stats[d.sourceId]) { this.core.stats[d.sourceId].dmgDealtPhys += d.physDmg; this.core.stats[d.sourceId].dmgDealtMagic += d.magicDmg; }
                if (this.core.stats[s.id]) { this.core.stats[s.id].dmgTakenPhys += d.physDmg; this.core.stats[s.id].dmgTakenMagic += d.magicDmg; }
            });
            if (s.type === 'shield' && s.count > 0 && !s.debuffs.some(d => d.type === 'silenced')) {
                damages.forEach(() => {
                    if (Math.random() < this.core.cfg.skills.shield.strongBodyChance / 100) {
                         this.core.addBuff(s, 'strongBody', 5, this.core.cfg.skills.shield.strongBodyValue, Infinity, true, true);
                         summary += `, 触发[强健身躯]!`;
                         if (!isSilent) this.core.recordSkill(s, 'strongBody');
                    }
                });
            }
            settlementLogs.push(summary);
        });
        if (!isSilent && settlementLogs.length > 0) this.core.addLog('summary', null, settlementLogs.join('\n'));
        return this.core.checkWinner(isSilent);
    }
}