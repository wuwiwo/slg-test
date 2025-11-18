// battle-core/index.js (完整修复版)
import { SquadManager } from './squad-manager.js';
import { StatusManager } from './status-manager.js';
import { TargetFinder } from './target-finder.js';
import { DamageCalculator } from './damage-calculator.js';
import { BattleRound } from './battle-round.js';
import { StatsTracker } from './stats-tracker.js';

export class BattleCore {
    constructor(armies, config, getUnitNameFn, gameMode = 'standard') {
        console.group('[BattleCore] 初始化开始');
        
        this.cfg = config;
        this.gameMode = gameMode;
        this.round = 0;
        this.log = [];
        this.winner = 0;
        this.squads = [];
        this.stats = {};
        this.getUnitName = getUnitNameFn;
        this.unitTypes = ['shield', 'spear', 'archer', 'mage'];
        this.armyFlags = { 
            1: { balanceDebuff: false, initialTotalCount: 0, hasArcherMage: false }, 
            2: { balanceDebuff: false, initialTotalCount: 0, hasArcherMage: false } 
        };

        // 验证传入的数据
        console.log('[BattleCore] 接收到的 armies 数据:', armies);
        
        if (!armies || typeof armies !== 'object') {
            console.error('[BattleCore] 错误: armies 数据无效');
            armies = { 1: {}, 2: {} };
        }

        // 修复 armies 数据中的 NaN 值
        this.fixArmiesData(armies);
        
        this.squadManager = new SquadManager(this);
        this.statusManager = new StatusManager(this);
        this.targetFinder = new TargetFinder(this);
        this.damageCalculator = new DamageCalculator(this);
        this.battleRound = new BattleRound(this);
        this.statsTracker = new StatsTracker(this);
        
        this.squadManager.initSquads(armies);
        this.armyFlags[1].hasArcherMage = this.checkArcherMageSynergy(1);
        this.armyFlags[2].hasArcherMage = this.checkArcherMageSynergy(2);
        
        // 验证初始化结果
        console.log('[BattleCore] 初始化后的小队:', this.squads);
        this.validateSquads();
        
        console.groupEnd();
    }

    // 修复 armies 数据中的 NaN 值
    fixArmiesData(armies) {
        [1, 2].forEach(aid => {
            if (!armies[aid]) {
                console.warn(`[BattleCore] 军队 ${aid} 数据不存在，创建空数据`);
                armies[aid] = {};
            }
            
            this.unitTypes.forEach(type => {
                if (!armies[aid][type]) {
                    console.warn(`[BattleCore] 军队 ${aid} ${type} 数据不存在，创建默认数据`);
                    armies[aid][type] = { count: 0, percentage: 0, level: 10 };
                } else {
                    const unit = armies[aid][type];
                    // 修复 count
                    if (isNaN(unit.count) || unit.count === null || unit.count === undefined) {
                        console.warn(`[BattleCore] 修复军队 ${aid} ${type} 的 count: ${unit.count} -> 0`);
                        unit.count = 0;
                    } else {
                        unit.count = Number(unit.count);
                    }
                    
                    // 修复 percentage
                    if (isNaN(unit.percentage) || unit.percentage === null || unit.percentage === undefined) {
                        console.warn(`[BattleCore] 修复军队 ${aid} ${type} 的 percentage: ${unit.percentage} -> 0`);
                        unit.percentage = 0;
                    } else {
                        unit.percentage = Number(unit.percentage);
                    }
                    
                    // 修复 level
                    if (isNaN(unit.level) || unit.level === null || unit.level === undefined) {
                        console.warn(`[BattleCore] 修复军队 ${aid} ${type} 的 level: ${unit.level} -> 10`);
                        unit.level = 10;
                    } else {
                        unit.level = Math.max(1, Math.min(10, Number(unit.level)));
                    }
                }
            });
        });
        
        console.log('[BattleCore] 修复后的 armies 数据:', armies);
    }

    // 验证小队数据
    validateSquads() {
        console.group('[BattleCore] 小队数据验证');
        let validSquads = 0;
        
        this.squads.forEach((squad, index) => {
            if (isNaN(squad.count) || squad.count === null || squad.count === undefined) {
                console.error(`[BattleCore] 小队 ${squad.id} 数量无效: ${squad.count}, 重置为 0`);
                squad.count = 0;
            } else {
                squad.count = Math.max(0, Number(squad.count));
                if (squad.count > 0) validSquads++;
            }
            
            // 确保其他数值也是有效的
            if (isNaN(squad.hp) || squad.hp < 0) squad.hp = 0;
            if (isNaN(squad.patk) || squad.patk < 0) squad.patk = 0;
            if (isNaN(squad.matk) || squad.matk < 0) squad.matk = 0;
            if (isNaN(squad.pdef) || squad.pdef < 0) squad.pdef = 0;
            if (isNaN(squad.mdef) || squad.mdef < 0) squad.mdef = 0;
        });
        
        console.log(`[BattleCore] 有效小队: ${validSquads}/${this.squads.length}`);
        console.groupEnd();
    }

    runRound(isSilent = false) { 
        console.log(`[BattleCore] 运行第 ${this.round + 1} 回合`);
        return this.battleRound.runRound(isSilent); 
    }
    
    checkWinner(isSilent = false) {
        const maxRounds = this.gameMode === 'bearHunt' ? this.cfg.bearHunt.rounds : 100;
        let a1Live = this.squads.some(s => s.aid === 1 && s.count > 0);
        let a2Live = this.squads.some(s => s.aid === 2 && s.count > 0);
        
        if (this.gameMode === 'bearHunt') {
            if (this.round >= maxRounds) { 
                this.winner = 1; 
                if (!isSilent) this.addLog('final', null, `猎熊行动结束! 猎人坚持到了最后!`); 
                return true; 
            }
            if (!a1Live) { 
                this.winner = 2; 
                if (!isSilent) this.addLog('final', null, `猎熊行动失败! 猎人全军覆没!`); 
                return true; 
            }
            return false;
        }

        if (!a1Live || !a2Live || this.round >= 100) {
            if (this.round >= 100 && a1Live && a2Live) { this.winner = 3; }
            else if (!a1Live && !a2Live) { this.winner = 3; }
            else { this.winner = a1Live ? 1 : 2; }
            
            if (!isSilent) {
                let text = '战斗结束, ' + (this.winner === 3 ? '平局!' : `军队 ${this.winner} 获胜!`);
                if (this.round >= 100) text = `战斗超过${maxRounds}回合, 判定为平局!`;
                this.addLog('final', null, text);
            }
            return true;
        }
        return false;
    }

    checkArcherMageSynergy(aid) {
        if (!this.cfg.synergies.archerMagePenalty.active) return false;
        const armySquads = this.squads.filter(s => s.aid === aid && s.count > 0);
        const hasArcher = armySquads.some(s => s.type === 'archer');
        const hasMage = armySquads.some(s => s.type === 'mage');
        return hasArcher && hasMage;
    }
    
    addLog(type, aid, text, data = null) {
        // 使用深拷贝确保数据隔离性
        const logEntry = {
            round: this.round, 
            type, 
            aid, 
            text, 
            data: data ? JSON.parse(JSON.stringify(data)) : null
        };
        
        this.log.push(logEntry);
        
        // 调试日志
        if (type === 'calculation' && data) {
            console.log('[BattleCore] 添加计算日志:', logEntry);
        }
    }

    getFinalStats() { 
        const stats = this.statsTracker.getFinalStats();
        console.log('[BattleCore] 获取最终统计:', stats);
        return stats;
    }
    
    recordSkill(s, skillName, val) { 
        console.log(`[BattleCore] 记录技能: ${s.id} 使用 ${skillName}`);
        this.statsTracker.recordSkill(s, skillName, val); 
    }
    
    getSquad(id) { 
        const squad = this.squadManager.getSquad(id);
        if (!squad) {
            console.warn(`[BattleCore] 找不到小队: ${id}`);
        }
        return squad;
    }
    
    updateStatus(squad) { 
        this.statusManager.updateStatus(squad); 
    }
    
    addBuff(squad, type, duration, value, maxStacks, isStackable, independent) { 
        console.log(`[BattleCore] 添加增益: ${squad.id} ${type}`);
        return this.statusManager.addBuff(squad, type, duration, value, maxStacks, isStackable, independent); 
    }
    
    addDebuff(squad, type, duration, value, maxStacks) { 
        console.log(`[BattleCore] 添加减益: ${squad.id} ${type}`);
        return this.statusManager.addDebuff(squad, type, duration, value, maxStacks); 
    }
    
    findAndQueueTargets(attacker, queue, isSilent) { 
        this.targetFinder.findAndQueueTargets(attacker, queue, isSilent); 
    }
    
    calculateDamage(action, isSilent) { 
        return this.damageCalculator.calculateDamage(action, isSilent); 
    }
    
    formatNum(n) { 
        const num = Number(n);
        if (isNaN(num) || !isFinite(num)) {
            console.warn(`[BattleCore] 格式化无效数字: ${n}`);
            return '0';
        }
        return Math.round(num).toLocaleString(); 
    }
}