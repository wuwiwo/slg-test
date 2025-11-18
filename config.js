// config.js - 扩展配置
export const createDefaultGameConfig = () => ({
    global: {
        k_physical: 100,
        k_magical: 100,
        damageScaleFactor: 5000,
        squadSplitThreshold: 6000
    },
    balance: {
        fatigueStartRound: 15,
        fatigueInterval: 5,
        fatigueBonusPerRound: 10,
        hhiThreshold: 5000,
        balanceDebuffDamageDealt: 20,
        balanceDebuffDamageTaken: 20
    },
    bearHunt: {
        count: 1000,
        def: 1,
        atk: 1,
        rounds: 10,
        simulations: 5
    },
    talents: { 
        shield: { denseFormation: 10, steelGuard: 10 }, 
        spear: { charge: 10, sneakAttack: 10 }, 
        archer: { 
            remoteStrike: 10, 
            doubleShot: 10,
            doubleShotRate: 50 // 新增：连射概率调整系数，默认50%
        },
        mage: { 
            arcaneAmpChance: 20, 
            arcaneAmpMelee: 3, 
            arcaneAmpArcher: 1.5, 
            arcaneAmpMage: 6 
        } 
    },
    skills: { 
        shield: { 
            steelShieldChance: 30, 
            steelShieldValue: 36, 
            strongBodyChance: 40, 
            strongBodyValue: 4 
        }, 
        spear: { 
            swiftSpearChance: 10, 
            swiftSpearValue: 175, 
            protectionFieldChance: 10, 
            protectionFieldValue: 50,
            vsMageMultiplier: 200 // 新增：对魔兵伤害倍率，默认200%
        }, 
        archer: { 
            flameCannonChance: 15, 
            flameCannonValue: 50, 
            flameImpactValue: 4,
            withMagePenalty: 10 // 新增：与魔兵同队时伤害降低，默认10%
        }, 
        mage: {
            arcaneMarkChance: 40,
            arcaneMarkValue: 5,
            arcaneMarkExtraDamageFactor: 10,
            arcaneMarkExtraDamageRate: 50, // 新增：印记额外伤害调整系数，默认50%
            arcaneDisruptionBaseChance: 20,
            arcaneDisruptionStackBonus: 5,
            magicBombardChance: 50,
            magicBombardInterval: 3,
            magicBombardBaseDamage: 50, // 新增：魔法轰炸基础伤害值，默认50%
            magicBombardStackMultiplier: 15,
            magicBombardTotalMultiplier: 10,
            passiveArcaneMarkChance: 25,
            withArcherPenalty: 10, // 新增：与弓兵同队时伤害降低，默认10%
            bombardArcherPriority: 30 // 新增：轰炸优先选择弓兵的概率加成
        } 
    },
    synergies: { // 新增：兵种协同效果
        archerMagePenalty: { // 弓兵魔兵同队削弱
            active: true,
            damageReduction: 10, // 伤害降低百分比
            doubleShotReduction: 50 // 连射概率降低百分比
        }
    },
    unitBaseStats: { 
        shield: [ { hp: 6, patk: 1, matk: 1, pdef: 7, mdef: 7 }, { hp: 8, patk: 3, matk: 2, pdef: 9, mdef: 9 }, { hp: 10, patk: 5, matk: 3, pdef: 11, mdef: 11 }, { hp: 12, patk: 7, matk: 4, pdef: 13, mdef: 13 }, { hp: 14, patk: 9, matk: 5, pdef: 15, mdef: 15 }, { hp: 16, patk: 11, matk: 6, pdef: 17, mdef: 17 }, { hp: 18, patk: 12, matk: 7, pdef: 19, mdef: 19 }, { hp: 20, patk: 13, matk: 8, pdef: 21, mdef: 21 }, { hp: 21, patk: 14, matk: 8.5, pdef: 22, mdef: 22 }, { hp: 23, patk: 15, matk: 9, pdef: 23, mdef: 23 } ], 
        spear: [ { hp: 2, patk: 7, matk: 1, pdef: 2, mdef: 2 }, { hp: 4, patk: 9, matk: 2, pdef: 4, mdef: 4 }, { hp: 6, patk: 11, matk: 3, pdef: 6, mdef: 6 }, { hp: 8, patk: 13, matk: 4, pdef: 8, mdef: 8 }, { hp: 10, patk: 15, matk: 5, pdef: 10, mdef: 10 }, { hp: 11, patk: 17, matk: 6, pdef: 12, mdef: 12 }, { hp: 12, patk: 19, matk: 7, pdef: 13, mdef: 13 }, { hp: 13, patk: 21, matk: 8, pdef: 15, mdef: 15 }, { hp: 14, patk: 22, matk: 9, pdef: 16, mdef: 16 }, { hp: 15, patk: 23, matk: 10, pdef: 17, mdef: 17 } ], 
        archer: [ { hp: 1, patk: 7, matk: 0, pdef: 1, mdef: 1 }, { hp: 3, patk: 9, matk: 1, pdef: 3, mdef: 3 }, { hp: 5, patk: 11, matk: 2, pdef: 5, mdef: 5 }, { hp: 7, patk: 13, matk: 3, pdef: 7, mdef: 7 }, { hp: 9, patk: 15, matk: 4, pdef: 9, mdef: 9 }, { hp: 11, patk: 17, matk: 5, pdef: 11, mdef: 11 }, { hp: 12, patk: 19, matk: 6, pdef: 12, mdef: 12 }, { hp: 13, patk: 21, matk: 7, pdef: 13, mdef: 13 }, { hp: 14, patk: 22, matk: 8, pdef: 14, mdef: 14 }, { hp: 15, patk: 23, matk: 9, pdef: 15, mdef: 15 } ], 
        mage: [ { hp: 1, patk: 3, matk: 6, pdef: 1, mdef: 2 }, { hp: 3, patk: 4, matk: 8, pdef: 3, mdef: 4 }, { hp: 5, patk: 5, matk: 10, pdef: 5, mdef: 6 }, { hp: 7, patk: 6, matk: 12, pdef: 7, mdef: 8 }, { hp: 9, patk: 7, matk: 14, pdef: 9, mdef: 10 }, { hp: 11, patk: 8, matk: 16, pdef: 11, mdef: 12 }, { hp: 12, patk: 9, matk: 17, pdef: 12, mdef: 14 }, { hp: 13, patk: 10, matk: 18, pdef: 13, mdef: 16 }, { hp: 14, patk: 11, matk: 19, pdef: 14, mdef: 18 }, { hp: 15, patk: 12, matk: 20, pdef: 15, mdef: 20 } ] 
    }
});

export const LABELS = {
    global: {
        k_physical: '物理伤害常数K',
        k_magical: '魔法伤害常数K', 
        damageScaleFactor: '伤害缩放因子',
        squadSplitThreshold: '小队分割阈值'
    },
    balance: {
        fatigueStartRound: '后期疲劳起始回合',
        fatigueInterval: '疲劳伤害加深间隔',
        fatigueBonusPerRound: '每阶段伤害加成(%)',
        hhiThreshold: '阵容集中度削弱阈值(HHI)',
        balanceDebuffDamageDealt: '造成伤害削弱(%)',
        balanceDebuffDamageTaken: '承受伤害增加(%)'
    },
    talents: { 
        shield: { 
            denseFormation: '密集战阵 (对矛兵增伤%)', 
            steelGuard: '钢铁守护 (对矛兵减伤%)' 
        }, 
        spear: { 
            charge: '冲锋 (对后排增伤%)', 
            sneakAttack: '奇袭 (攻击后排概率%)' 
        }, 
        archer: { 
            remoteStrike: '远程打击 (对盾兵增伤%)', 
            doubleShot: '连射 (基础概率%)',
            doubleShotRate: '连射概率调整系数(%)' // 新增标签
        }, 
        mage: { 
            arcaneAmpChance: '奥术增幅 (触发概率%)', 
            arcaneAmpMelee: '增幅-近战(%)', 
            arcaneAmpArcher: '增幅-弓兵(%)', 
            arcaneAmpMage: '增幅-魔兵(%)'
        } 
    },
    skills: { 
        shield: { 
            steelShieldChance: '钢铁盾牌 (触发概率%)', 
            steelShieldValue: '钢铁盾牌 (减伤%)', 
            strongBodyChance: '强健身躯 (触发概率%)', 
            strongBodyValue: '强健身躯 (防御加成%)' 
        }, 
        spear: { 
            swiftSpearChance: '迅猛战矛 (触发概率%)', 
            swiftSpearValue: '迅猛战矛 (伤害加成%)', 
            protectionFieldChance: '防护力场 (触发概率%)', 
            protectionFieldValue: '防护力场 (减伤%)',
            vsMageMultiplier: '对魔兵伤害倍率(%)' // 新增标签
        }, 
        archer: { 
            flameCannonChance: '烈焰火炮 (触发概率%)', 
            flameCannonValue: '烈焰火炮 (额外伤害%)', 
            flameImpactValue: '火焰冲击 (攻击加成%)',
            withMagePenalty: '与魔兵同队伤害降低(%)' // 新增标签
        }, 
        mage: { 
            arcaneMarkChance: '奥术印记 (主动触发率%)',
            passiveArcaneMarkChance: '奥术印记 (被动触发率%)',
            arcaneMarkValue: '奥术印记 (魔防削弱%)', 
            arcaneMarkExtraDamageFactor: '印记额外伤害系数', 
            arcaneMarkExtraDamageRate: '印记额外伤害调整系数(%)', // 新增标签
            arcaneDisruptionBaseChance: '奥术瓦解 (基础概率%)', 
            arcaneDisruptionStackBonus: '奥术瓦解 (叠加加成%)', 
            magicBombardChance: '魔法轰炸 (触发概率%)', 
            magicBombardInterval: '魔法轰炸 (触发间隔)', 
            magicBombardBaseDamage: '魔法轰炸基础伤害(%)', // 新增标签
            magicBombardStackMultiplier: '大轰炸伤害系数(%)',
            magicBombardTotalMultiplier: '小轰炸伤害系数(%)',
            withArcherPenalty: '与弓兵同队伤害降低(%)', // 新增标签
            bombardArcherPriority: '轰炸优先弓兵概率加成(%)' // 新增标签
        } 
    },
    synergies: { // 新增标签
        archerMagePenalty: {
            active: '弓兵魔兵同队削弱',
            damageReduction: '协同伤害降低(%)',
            doubleShotReduction: '连射概率降低(%)'
        }
    }
};