// battle-core/squad-manager.js (完整修复版)
export class SquadManager {
    constructor(battleCore) {
        this.core = battleCore;
    }

    initSquads(armies) {
        console.group('[SquadManager] 初始化小队 - 数据验证');
        
        // 验证传入的 armies 数据
        if (!armies || !armies[1] || !armies[2]) {
            console.error('[SquadManager] 无效的 armies 数据:', armies);
            console.groupEnd();
            return;
        }

        // Player Army (always aid 1)
        const playerArmyData = armies[1];
        const playerPresentTypes = this.core.unitTypes.filter(t => {
            const unit = playerArmyData[t];
            return unit && this.isValidCount(unit.count);
        });
        
        console.log('军队1有效兵种:', playerPresentTypes);
        this.core.armyFlags[1].initialTotalCount = playerPresentTypes.reduce((sum, type) => {
            const count = this.getValidCount(playerArmyData[type].count);
            return sum + count;
        }, 0);

        if (playerPresentTypes.length > 0) {
            const hhi = playerPresentTypes.reduce((sum, type) => {
                const count = this.getValidCount(playerArmyData[type].count);
                const percentage = (count / (this.core.armyFlags[1].initialTotalCount || 1)) * 100;
                return sum + Math.pow(percentage, 2);
            }, 0);
            if (hhi > this.core.cfg.balance.hhiThreshold) {
                this.core.armyFlags[1].balanceDebuff = true;
            }
        }
        
        playerPresentTypes.forEach(type => {
            const unitData = playerArmyData[type];
            console.log(`军队1 ${type}: count=${unitData.count}, validCount=${this.getValidCount(unitData.count)}`);
            this.createSquadsForType(1, type, unitData);
        });

        // Opponent Army (aid 2)
        if (this.core.gameMode === 'bearHunt') {
            const bearConfig = { 
                level: 10, 
                count: this.core.cfg.bearHunt.count 
            };
            this.core.armyFlags[2].initialTotalCount = bearConfig.count;
            this.createSquadsForType(2, this.core.cfg.bearHunt.unitType, bearConfig, true);
        } else {
            const opponentArmyData = armies[2];
            const opponentPresentTypes = this.core.unitTypes.filter(t => {
                const unit = opponentArmyData[t];
                return unit && this.isValidCount(unit.count);
            });
            
            console.log('军队2有效兵种:', opponentPresentTypes);
            this.core.armyFlags[2].initialTotalCount = opponentPresentTypes.reduce((sum, type) => {
                const count = this.getValidCount(opponentArmyData[type].count);
                return sum + count;
            }, 0);

            if (opponentPresentTypes.length > 0) {
                const hhi = opponentPresentTypes.reduce((sum, type) => {
                    const count = this.getValidCount(opponentArmyData[type].count);
                    const percentage = (count / (this.core.armyFlags[2].initialTotalCount || 1)) * 100;
                    return sum + Math.pow(percentage, 2);
                }, 0);
                if (hhi > this.core.cfg.balance.hhiThreshold) {
                    this.core.armyFlags[2].balanceDebuff = true;
                }
            }
            opponentPresentTypes.forEach(type => {
                const unitData = opponentArmyData[type];
                console.log(`军队2 ${type}: count=${unitData.count}, validCount=${this.getValidCount(unitData.count)}`);
                this.createSquadsForType(2, type, unitData);
            });
        }
        
        console.log('最终创建的小队:', this.core.squads);
        console.groupEnd();
    }

    createSquadsForType(aid, type, army, isBear = false) {
        console.log(`[SquadManager] 创建小队: 军队${aid} ${type}, 原始数量=${army.count}`);
        
        if (!type || !this.isValidCount(army.count)) {
            console.log(`[SquadManager] 跳过创建: 军队${aid} ${type} 数量无效: ${army.count}`);
            return;
        }

        // 确保数量是有效数字
        const validCount = this.getValidCount(army.count);
        if (validCount <= 0) {
            console.log(`[SquadManager] 跳过创建: 军队${aid} ${type} 数量为0`);
            return;
        }
        
        let numSquads = Math.ceil(validCount / this.core.cfg.global.squadSplitThreshold);
        let countPerSquad = Math.floor(validCount / numSquads);
        
        console.log(`[SquadManager] 军队${aid} ${type}: 总数量=${validCount}, 小队数=${numSquads}, 每队数量=${countPerSquad}`);
        
        for (let i = 0; i < numSquads; i++) {
            let currentCount = (i === numSquads - 1) ? validCount - (countPerSquad * (numSquads - 1)) : countPerSquad;
            if (currentCount <= 0) continue;
            
            let base;
            if (isBear) {
                const bearBaseStats = this.core.cfg.unitBaseStats[type][9]; // Use level 10 stats of the selected unit type
                base = { 
                    hp: Infinity, 
                    patk: bearBaseStats.patk * (1 + (this.core.cfg.bearHunt.atkBonus / 100)), 
                    matk: bearBaseStats.matk * (1 + (this.core.cfg.bearHunt.atkBonus / 100)), 
                    pdef: bearBaseStats.pdef * (1 + (this.core.cfg.bearHunt.defBonus / 100)), 
                    mdef: bearBaseStats.mdef * (1 + (this.core.cfg.bearHunt.defBonus / 100))
                };
            } else {
                base = this.core.cfg.unitBaseStats[type][army.level - 1];
            }
            
            let squad = {
                id: isBear ? `巨熊` : `${aid}-${this.core.getUnitName(type)}${i + 1}`, 
                type, 
                aid, 
                isBear,
                count: currentCount, 
                initialCount: currentCount,
                maxHp: isBear ? Infinity : base.hp, 
                hp: isBear ? Infinity : currentCount * base.hp,
                base: { ...base },
                patk: base.patk, 
                matk: base.matk, 
                pdef: base.pdef, 
                mdef: base.mdef,
                buffs: [], 
                debuffs: []
            };
            
            console.log(`[SquadManager] 创建小队: ${squad.id}, 数量=${squad.count}`);
            
            this.core.squads.push(squad);
            this.core.stats[squad.id] = { 
                id: squad.id, 
                aid, 
                type, 
                dmgDealtPhys: 0, 
                dmgDealtMagic: 0, 
                dmgTakenPhys: 0, 
                dmgTakenMagic: 0, 
                skills: {}, 
                bonusSkillDamage: 0, 
                mitigatedDamage: 0 
            };
        }
    }

    // 辅助方法：验证数量是否有效
    isValidCount(count) {
        if (count === null || count === undefined) return false;
        if (isNaN(count)) return false;
        if (typeof count !== 'number') return false;
        return count > 0;
    }

    // 辅助方法：获取有效的数量值
    getValidCount(count) {
        if (!this.isValidCount(count)) return 0;
        return Math.max(0, Math.round(Number(count)));
    }

    getSquad(id) { 
        return this.core.squads.find(s => s.id === id); 
    }
}