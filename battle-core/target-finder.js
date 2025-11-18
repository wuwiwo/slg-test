// battle-core/target-finder.js
export class TargetFinder {
    constructor(battleCore) {
        this.core = battleCore;
    }

    findAndQueueTargets(attacker, queue, isSilent) {
        let enemySquads = this.core.squads.filter(s => s.aid !== attacker.aid && s.count > 0);
        if (enemySquads.length === 0) return;

        if (!attacker.debuffs.some(d => d.type === 'silenced') && attacker.type === 'mage' && this.core.armyFlags[attacker.aid].magicBombardActive) {
            if (!isSilent) this.core.addLog('action', attacker.aid, `[${attacker.id}] 发动[魔法轰炸]!`);
            this.core.addBuff(attacker, 'arcaneEcho', 2);
            const totalMarks = enemySquads.reduce((sum, s) => sum + (s.debuffs.find(d=>d.type === 'arcaneMark')?.stacks || 0), 0);
            
            if (totalMarks >= 5) { // Big Bombard
                const markedEnemies = enemySquads.filter(e => e.debuffs.some(d => d.type === 'arcaneMark' && d.stacks > 0));
                if (!isSilent) this.core.addLog('action', attacker.aid, `印记总数(${totalMarks})>=5, 触发[大轰炸], 攻击${markedEnemies.length}个目标!`);
                markedEnemies.forEach(target => {
                    if (target) queue.push({ attacker, target, isBombardExecute: 'big' });
                });
            } else { // Small Bombard
                const bombardMainTarget = this.findStandardTarget(attacker, enemySquads, isSilent, true);
                let logText = `印记总数(${totalMarks})<5, 触发[小轰炸]`;
                if(bombardMainTarget) {
                    logText += `, 攻击 [${bombardMainTarget.id}]`;
                    queue.push({ attacker, target: bombardMainTarget, isBombardExecute: 'small' });
                    const otherEnemies = enemySquads.filter(e => e.id !== bombardMainTarget.id);
                    if (otherEnemies.length > 0) {
                        const subTarget = otherEnemies[Math.floor(Math.random() * otherEnemies.length)];
                        if (subTarget) {
                            queue.push({ attacker, target: subTarget, isBombardExecute: 'small' });
                            logText += `, 并溅射 [${subTarget.id}]`;
                        }
                    }
                } else {
                    logText += `, 但已无目标!`;
                }
                if (!isSilent) this.core.addLog('action', attacker.aid, logText);
            }
            return;
        }
        
        const mainTarget = this.findStandardTarget(attacker, enemySquads, isSilent);
        if (!mainTarget) return;
        
        let logText = `[${attacker.id}]`;
        let targets = [mainTarget];

        if (!attacker.debuffs.some(d => d.type === 'silenced') && attacker.type === 'archer' && Math.random() < this.core.cfg.talents.archer.doubleShot / 100) {
            if (!isSilent) this.core.recordSkill(attacker, 'doubleShot');
            const secondTarget = this.findStandardTarget(attacker, enemySquads, isSilent, true);
            if (secondTarget) {
                targets.push(secondTarget);
                logText += ` (触发[连射]!) 锁定了 2 个目标: [${mainTarget.id}], [${secondTarget.id}]`;
            } else {
                logText += ` 锁定了目标 [${mainTarget.id}]`;
            }
        } else {
            logText += ` 锁定了目标 [${mainTarget.id}]`;
        }
        
        if (!isSilent) this.core.addLog('action', attacker.aid, logText);
        targets.forEach(t => {
            if (t) queue.push({ attacker, target: t });
        });
    }

    findStandardTarget(attacker, enemySquads, isSilent, suppressLog = false) {
        if (!attacker.debuffs.some(d => d.type === 'silenced') && attacker.type === 'spear' && Math.random() < this.core.cfg.talents.spear.sneakAttack / 100) {
            let backline = enemySquads.filter(s => ['archer', 'mage'].includes(s.type));
            if (backline.length > 0) {
                const target = backline[Math.floor(Math.random() * backline.length)];
                if (!isSilent && !suppressLog) {
                    this.core.recordSkill(attacker, 'sneakAttack');
                    this.core.addLog('action', attacker.aid, `[${attacker.id}] (触发[奇袭]!) 锁定了后排目标 [${target.id}]`);
                }
                return target;
            }
        }
        const targetPrio = ['shield', 'spear', 'archer', 'mage'];
        for (const type of targetPrio) {
            let availableTargets = enemySquads.filter(s => s.type === type);
            if (availableTargets.length > 0) {
                return availableTargets[Math.floor(Math.random() * availableTargets.length)];
            }
        }
        return enemySquads[0] || null;
    }
}
// === TARGET_FINDER_END ===