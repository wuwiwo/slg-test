// abilities.js
// 新增：弓兵魔兵协同削弱、魔法轰炸基础伤害、矛兵对魔兵特攻等平衡性调整

export function applyAttackerTalents(context, attacker, target, patk, matk, mods, armyFlags, cfg) {
    let newPatk = patk;
    let newMatk = matk;

    // 检查弓兵魔兵协同削弱
    const hasArcherMageSynergy = context.checkArcherMageSynergy(attacker.aid);
    if (hasArcherMageSynergy) {
        const penalty = cfg.synergies.archerMagePenalty.damageReduction / 100;
        newPatk *= (1 - penalty);
        newMatk *= (1 - penalty);
        mods.push(`协同削弱: 弓魔同队，伤害-${cfg.synergies.archerMagePenalty.damageReduction}%`);
    }

    if (attacker.type === 'shield' && target.type === 'spear') {
        mods.push(`天赋[密集战阵]: 伤害+10%`);
        newPatk *= 1.1;
    }
    
    if (attacker.type === 'spear' && ['archer', 'mage'].includes(target.type)) {
        mods.push(`天赋[冲锋]: 对后排伤害+10%`);
        newPatk *= 1.1;
        
        // 矛兵对魔兵特攻
        if (target.type === 'mage') {
            const multiplier = cfg.skills.spear.vsMageMultiplier / 100;
            mods.push(`特攻[破魔之矛]: 对魔兵伤害x${multiplier}`);
            newPatk *= multiplier;
        }
    }
    
    if (attacker.type === 'archer' && target.type === 'shield') {
        const bonus = hasArcherMageSynergy ? 5 : 10; // 协同削弱时增益减半
        mods.push(`天赋[远程打击]: 对盾兵伤害+${bonus}%`);
        newPatk *= (1 + bonus / 100);
    }
    
    if (attacker.type === 'mage' && Math.random() < cfg.talents.mage.arcaneAmpChance / 100) {
        mods.push('天赋[奥术增幅]: 友军下回合伤害提升');
        context.recordSkill(attacker, 'arcaneAmp');
        context.squads.filter(s => s.aid === attacker.aid && s.count > 0).forEach(ally => {
            let ampVal = cfg.talents.mage.arcaneAmpArcher;
            if (['shield', 'spear'].includes(ally.type)) ampVal = cfg.talents.mage.arcaneAmpMelee;
            if (ally.type === 'mage') ampVal = cfg.talents.mage.arcaneAmpMage;
            context.addBuff(ally, 'arcaneAmp', 2, ampVal, 1, false);
        });
    }

    return { patk: newPatk, matk: newMatk };
}

export function applyAttackerSkills(context, attacker, target, patk, matk, mods, isSilent, cfg) {
    let damageMultiplier = 1;
    let extraPhysDamage = 0;
    let extraMagicDamage = 0;

    // 检查弓兵魔兵协同削弱（影响连射概率）
    const hasArcherMageSynergy = context.checkArcherMageSynergy(attacker.aid);
    
    if (attacker.type === 'spear' && Math.random() < cfg.skills.spear.swiftSpearChance / 100) {
        const multiplier = cfg.skills.spear.swiftSpearValue / 100;
        mods.push(`技能[迅猛战矛]: 伤害x${multiplier}`);
        damageMultiplier *= multiplier;
        context.addBuff(attacker, 'protectionField', 3, cfg.skills.spear.protectionFieldValue);
        if (!isSilent) context.recordSkill(attacker, 'swiftSpear');
    }

    if (attacker.type === 'archer') {
        // 连射技能在 target-finder.js 中处理，以实现锁定同一单位的逻辑
        // 这里只处理烈焰火炮

        if (Math.random() < cfg.skills.archer.flameCannonChance / 100) {
            const extra = patk * (cfg.skills.archer.flameCannonValue / 100);
            mods.push(`技能[烈焰火炮]: 附加${context.formatNum(extra * attacker.count / cfg.global.damageScaleFactor)}额外物理伤害`);
            extraPhysDamage += extra;
            context.addBuff(attacker, 'flameImpact', 3, cfg.skills.archer.flameImpactValue, 5);
            if (!isSilent) context.recordSkill(attacker, 'flameCannon');
        }
    }

    if (attacker.type === 'mage') {
        const fatigueDebuff = attacker.debuffs.find(d => d.type === 'magicBombardFatigue');
        const echoBuff = attacker.buffs.find(b => b.type === 'arcaneEcho');
        const markChance = fatigueDebuff ? fatigueDebuff.value : (echoBuff ? 100 : cfg.skills.mage.arcaneMarkChance);

        if (target.type !== 'spear' && Math.random() < markChance / 100) {
            const newStacks = context.addDebuff(target, 'arcaneMark', 0, cfg.skills.mage.arcaneMarkValue, 5);
            
            // 调整印记额外伤害
            const extraDamageRate = cfg.skills.mage.arcaneMarkExtraDamageRate / 100;
            const extra = newStacks * matk * (cfg.skills.mage.arcaneMarkExtraDamageFactor / 100) * extraDamageRate;
            
            mods.push(`技能[奥术印记]: 目标叠加至${newStacks}层, 附加${context.formatNum(extra * attacker.count / cfg.global.damageScaleFactor)}额外魔法伤害 (调整系数:${cfg.skills.mage.arcaneMarkExtraDamageRate}%)`);
            extraMagicDamage += extra;
            if (!isSilent) context.recordSkill(attacker, 'arcaneMark');
        }

        const arcaneMarkCheck = target.debuffs.find(d => d.type === 'arcaneMark');
        if (arcaneMarkCheck && arcaneMarkCheck.stacks >= 3 && target.type !== 'spear') {
            const disruptionChance = cfg.skills.mage.arcaneDisruptionBaseChance + arcaneMarkCheck.stacks * cfg.skills.mage.arcaneDisruptionStackBonus;
            if (Math.random() < disruptionChance / 100) {
                context.addDebuff(target, 'silenced', 2, 0, 1);
                arcaneMarkCheck.stacks = Math.max(0, arcaneMarkCheck.stacks - 3);
                mods.push(`技能[奥术瓦解]: 目标[沉默]! 印记-3 (剩余${arcaneMarkCheck.stacks}层)`);
                if (!isSilent) context.recordSkill(attacker, 'arcaneDisruption');
            }
        }
    }

    return { damageMultiplier, extraPhysDamage, extraMagicDamage };
}

export function applyDefenderTalentsAndSkills(context, attacker, target, totalRaw, mods, isSilent, cfg) {
    if (!target) {
        return totalRaw;
    }

    let newTotalRaw = totalRaw;
    const isDefenderSilenced = target.debuffs.some(d => d.type === 'silenced');

    if (attacker.type === 'spear' && target.type === 'shield' && !target.isBear) {
         newTotalRaw *= (1 - cfg.talents.shield.steelGuard / 100);
         mods.push(`天赋[钢铁守护]: 受到伤害-10%`);
    }

    if (!isDefenderSilenced && target.type === 'shield' && !target.isBear && Math.random() < cfg.skills.shield.steelShieldChance / 100) {
        newTotalRaw *= (1 - cfg.skills.shield.steelShieldValue / 100);
        mods.push(`技能[钢铁盾牌]: 受到伤害-${cfg.skills.shield.steelShieldValue}%`);
        if (!isSilent) context.recordSkill(target, 'steelShield');
    }
    
    const protectionField = target.buffs.find(b => b.type === 'protectionField');
    if (!isDefenderSilenced && protectionField && Math.random() < cfg.skills.spear.protectionFieldChance / 100) {
        newTotalRaw *= (1 - protectionField.value / 100);
        mods.push(`技能[防护力场]: 受到伤害-${protectionField.value}%`);
        if (!isSilent) context.recordSkill(target, 'protectionField');
    }
    
    return newTotalRaw;
}