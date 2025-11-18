// battle-core/damage-calculator.js (完整修复版)
import { applyAttackerTalents, applyAttackerSkills, applyDefenderTalentsAndSkills } from '../abilities.js';

export class DamageCalculator {
    constructor(battleCore) {
        this.core = battleCore;
    }

// battle-core/damage-calculator.js - 修复日志数据问题

// battle-core/damage-calculator.js - 完整修复版本

calculateDamage(action, isSilent) {
    const { attacker, target, isBombardExecute } = action;
    
    // 修复：确保获取正确的当前数量
    const attackerCurrentCount = Math.max(0, Number(attacker.count) || 0);
    const targetCurrentCount = Math.max(0, Number(target.count) || 0);
    
    if (attackerCurrentCount <= 0) {
        return { finalDamage: 0, physDmg: 0, magicDmg: 0, logData: null };
    }

    console.log(`[DamageCalculator] ${attacker.id} (${attackerCurrentCount}) -> ${target.id} (${targetCurrentCount})`);

    const cfg = this.core.cfg;
    let pdef = target.pdef;
    let mdef = target.mdef;
    let mods = [];
    let bonusDmg = 0, mitigatedDmg = 0;
    const isAttackerSilenced = attacker.debuffs.some(d => d.type === 'silenced');

    let patk = attacker.patk;
    let matk = attacker.matk;
    
    // --- 修复伤害计算逻辑 ---
    let theoreticalDamage;
    const isPhysicalAttack = attacker.type !== 'mage';

    if (isPhysicalAttack) {
        matk = 0;
        // 修复：移除过早的缩放因子，确保理论伤害不为0
        const baseDamage = attacker.base.patk * attackerCurrentCount;
        const defenseReduction = target.base.pdef / (target.base.pdef + cfg.global.k_physical);
        const effectiveDamage = baseDamage * (1 - defenseReduction);
        theoreticalDamage = effectiveDamage; // 先不除以缩放因子
    } else {
        patk = 0;
        const baseDamage = attacker.base.matk * attackerCurrentCount;
        const defenseReduction = target.base.mdef / (target.base.mdef + cfg.global.k_magical);
        const effectiveDamage = baseDamage * (1 - defenseReduction);
        theoreticalDamage = effectiveDamage; // 先不除以缩放因子
    }
    
    // 确保 theoreticalDamage 是有效数字
    theoreticalDamage = isNaN(theoreticalDamage) ? 0 : Math.max(0, theoreticalDamage);
    
    let damageMultiplier = 1;
    let extraPhysDamage = 0, extraMagicDamage = 0;

    // --- 这里需要保留原有的技能和天赋逻辑 ---
    if (isBombardExecute) {
        patk = 0; 
        matk = attacker.matk;
        const stacks = target.debuffs.find(d => d.type === 'arcaneMark')?.stacks || 0;
        const baseDamage = cfg.skills.mage.magicBombardBaseDamage;

        if (isBombardExecute === 'big') {
            const multiplierValue = baseDamage + (stacks * cfg.skills.mage.magicBombardStackMultiplier);
            damageMultiplier = multiplierValue / 100;
            mods.push(`[大轰炸]: 伤害x${multiplierValue.toFixed(0)}%`);
        } else { // 'small'
            const multiplierValue = baseDamage + (stacks * cfg.skills.mage.magicBombardTotalMultiplier);
            damageMultiplier = multiplierValue / 100;
            mods.push(`[小轰炸]: 伤害x${multiplierValue.toFixed(0)}%`);
        }
    } else {
        if (!isPhysicalAttack) mods.push('天赋[魔法转化]: 纯魔法伤害');
        if (!isAttackerSilenced) {
            const talentsResult = applyAttackerTalents(this.core, attacker, target, patk, matk, mods, this.core.armyFlags, cfg);
            patk = talentsResult.patk;
            matk = talentsResult.matk;
            const skillsResult = applyAttackerSkills(this.core, attacker, target, patk, matk, mods, isSilent, cfg);
            if (skillsResult) {
                damageMultiplier *= skillsResult.damageMultiplier;
                extraPhysDamage += skillsResult.extraPhysDamage;
                extraMagicDamage += skillsResult.extraMagicDamage;
            }
        } else {
            mods.push('[沉默]状态: 无法触发天赋和技能');
        }
    }
    
    const arcaneMark = target.debuffs.find(d => d.type === 'arcaneMark');
    if (arcaneMark && arcaneMark.stacks > 0) {
        const mdefReduction = arcaneMark.stacks * arcaneMark.value;
        mdef *= (1 - mdefReduction / 100);
        mods.push(`Debuff[奥术印记]: 魔防-${mdefReduction}%`);
    }

    const pRed = pdef / (pdef + cfg.global.k_physical);
    const mRed = mdef / (mdef + cfg.global.k_magical);
    
    let basePhysDmg = patk * attackerCurrentCount * (1 - pRed) + extraPhysDamage * attackerCurrentCount;
    let baseMagicDmg = matk * attackerCurrentCount * (1 - mRed) + extraMagicDamage * attackerCurrentCount;
    
    let totalRaw = (basePhysDmg + baseMagicDmg) * damageMultiplier;

    totalRaw = applyDefenderTalentsAndSkills(this.core, attacker, target, totalRaw, mods, isSilent, cfg);
    
    // 修复：在最终阶段应用缩放因子
    let finalDamage = totalRaw / cfg.global.damageScaleFactor;
    
    // --- 这里需要保留原有的平衡性修正逻辑 ---
    if (this.core.armyFlags[attacker.aid].balanceDebuff) finalDamage *= (1 - this.core.cfg.balance.balanceDebuffDamageDealt / 100);
    if (this.core.armyFlags[target.aid].balanceDebuff) finalDamage *= (1 + this.core.cfg.balance.balanceDebuffDamageTaken / 100);

    const { fatigueStartRound, fatigueInterval, fatigueBonusPerRound } = this.core.cfg.balance;
    if (this.core.round >= fatigueStartRound) {
        const intervals = Math.floor((this.core.round - fatigueStartRound) / fatigueInterval) + 1;
        const bonus = intervals * (fatigueBonusPerRound / 100);
        if (bonus > 0) {
            finalDamage *= (1 + bonus);
            mods.push(`后期疲劳: 伤害+${(bonus*100).toFixed(0)}%`);
        }
    }

    // 最终验证，确保所有数值都是有效数字
    finalDamage = isNaN(finalDamage) ? 0 : Math.max(0, finalDamage);
    basePhysDmg = isNaN(basePhysDmg) ? 0 : basePhysDmg;
    baseMagicDmg = isNaN(baseMagicDmg) ? 0 : baseMagicDmg;

    const physRatio = (basePhysDmg + baseMagicDmg) > 0 ? (basePhysDmg / (basePhysDmg + baseMagicDmg)) : 1;
    
    // 修复日志数据中的理论伤害显示
    const logData = {
        attacker: {
            id: attacker.id,
            type: attacker.type,
            count: attackerCurrentCount, // 修复：显示实际数量
            base_patk: attacker.base.patk,
            base_matk: attacker.base.matk
        },
        defender: {
            id: target.id,
            type: target.type,
            count: targetCurrentCount, // 修复：显示实际数量
            base_pdef: target.base.pdef,
            base_mdef: target.base.mdef
        },
        mods: mods, 
        theoreticalDamage: theoreticalDamage / cfg.global.damageScaleFactor, // 修复：显示缩放后的理论伤害
        finalDamage: finalDamage,
        calc: { pRed, mRed }
    };

    return { 
        finalDamage, 
        physDmg: finalDamage * physRatio, 
        magicDmg: finalDamage * (1 - physRatio),
        logData: isSilent ? null : logData
    };
}
}