// battle-core/stats-tracker.js
export class StatsTracker {
    constructor(battleCore) {
        this.core = battleCore;
    }

    getFinalStats() {
        const statsBySquad = { 1: [], 2: [] };
        const statsByType = { 1: [], 2: [] };
        const totalDmg = { 1: 0, 2: 0 };
        const totalTaken = { 1: 0, 2: 0 };
        const typeAgg = { 1: {}, 2: {} };

        Object.values(this.core.stats).forEach(s => {
            const dmg = s.dmgDealtPhys + s.dmgDealtMagic;
            const taken = s.dmgTakenPhys + s.dmgTakenMagic;
            totalDmg[s.aid] += dmg;
            totalTaken[s.aid] += taken;
            
            if (!typeAgg[s.aid][s.type]) typeAgg[s.aid][s.type] = { dmgDealt: 0, dmgTaken: 0, bonusSkillDamage: 0, mitigatedDamage: 0 };
            typeAgg[s.aid][s.type].dmgDealt += dmg;
            typeAgg[s.aid][s.type].dmgTaken += taken;
            typeAgg[s.aid][s.type].bonusSkillDamage += s.bonusSkillDamage;
            typeAgg[s.aid][s.type].mitigatedDamage += s.mitigatedDamage;
        });

        Object.values(this.core.stats).forEach(s => {
            const dmg = s.dmgDealtPhys + s.dmgDealtMagic;
            const taken = s.dmgTakenPhys + s.dmgTakenMagic;
            statsBySquad[s.aid].push({
                ...s,
                dmgDealt: dmg,
                dmgTaken: taken,
                dmgDealtPercent: totalDmg[s.aid] > 0 ? parseFloat(((dmg / totalDmg[s.aid]) * 100).toFixed(1)) : 0,
                dmgTakenPercent: totalTaken[s.aid] > 0 ? parseFloat(((taken / totalTaken[s.aid]) * 100).toFixed(1)) : 0,
            });
        });

        [1, 2].forEach(aid => {
            statsBySquad[aid].sort((a,b) => b.dmgDealt - a.dmgDealt);
            Object.entries(typeAgg[aid]).forEach(([type, data]) => {
                statsByType[aid].push({
                    type,
                    ...data,
                    dmgDealtPercent: totalDmg[aid] > 0 ? parseFloat(((data.dmgDealt / totalDmg[aid]) * 100).toFixed(1)) : 0,
                    dmgTakenPercent: totalTaken[aid] > 0 ? parseFloat(((data.dmgTaken / totalTaken[aid]) * 100).toFixed(1)) : 0,
                });
            });
        });

        const remainingCount1 = this.core.squads.filter(s => s.aid === 1).reduce((sum, s) => sum + s.count, 0);
        const remainingCount2 = this.core.squads.filter(s => s.aid === 2 && !s.isBear).reduce((sum, s) => sum + s.count, 0);
        
        const killRate = {
            1: this.core.armyFlags[2].initialTotalCount > 0 ? parseFloat((((this.core.armyFlags[2].initialTotalCount - remainingCount2) / this.core.armyFlags[2].initialTotalCount) * 100).toFixed(1)) : 0.0,
            2: this.core.armyFlags[1].initialTotalCount > 0 ? parseFloat((((this.core.armyFlags[1].initialTotalCount - remainingCount1) / this.core.armyFlags[1].initialTotalCount) * 100).toFixed(1)) : 0.0
        };
        const survivabilityRate = {
            1: this.core.armyFlags[1].initialTotalCount > 0 ? parseFloat(((remainingCount1 / this.core.armyFlags[1].initialTotalCount) * 100).toFixed(1)) : 0.0,
            2: this.core.armyFlags[2].initialTotalCount > 0 ? parseFloat(((remainingCount2 / this.core.armyFlags[2].initialTotalCount) * 100).toFixed(1)) : 0.0
        };
        
        return { statsBySquad, statsByType, killRate, survivabilityRate };
    }

    recordSkill(s, skillName, val = 1) { 
        this.core.stats[s.id].skills[skillName] = (this.core.stats[s.id].skills[skillName] || 0) + val; 
    }
}
// === STATS_TRACKER_END ===