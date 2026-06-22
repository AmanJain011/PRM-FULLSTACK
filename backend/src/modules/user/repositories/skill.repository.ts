import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SkillCategory } from '@modules/user/entities/skill-category.entity';
import { Skill } from '@modules/user/entities/skill.entity';
import { UserSkill } from '@modules/user/entities/user-skill.entity';

/**
 * Custom Repository managing corporate skill taxonomies and employee proficiency mappings.
 */
@Injectable()
export class SkillRepository {
  constructor(
    @InjectRepository(SkillCategory)
    private readonly categoryRepository: Repository<SkillCategory>,
    @InjectRepository(Skill)
    private readonly skillRepository: Repository<Skill>,
    @InjectRepository(UserSkill)
    private readonly userSkillRepository: Repository<UserSkill>,
  ) {}

  /**
   * Resolves or creates a skill category by name.
   */
  async getOrCreateCategory(name: string): Promise<SkillCategory> {
    const trimmed = name.trim();
    let category = await this.categoryRepository.findOne({ where: { name: trimmed } });
    if (!category) {
      category = new SkillCategory();
      category.name = trimmed;
      category = await this.categoryRepository.save(category);
    }
    return category;
  }

  /**
   * Resolves or creates a specific skill within a category.
   */
  async getOrCreateSkill(name: string, categoryId: number): Promise<Skill> {
    const cleanName = name.trim().toLowerCase();
    let skill = await this.skillRepository.findOne({
      where: { name: cleanName, category_id: categoryId },
    });
    if (!skill) {
      skill = new Skill();
      skill.name = cleanName;
      skill.category_id = categoryId;
      skill = await this.skillRepository.save(skill);
    }
    return skill;
  }

  /**
   * Links a user to a skill with a proficiency level.
   */
  async saveUserSkill(user_id: number, skill_id: number, proficiency_level: string): Promise<UserSkill> {
    let us = await this.userSkillRepository.findOne({
      where: { user_id: user_id, skill_id: skill_id },
    });

    if (us) {
      us.proficiency_level = proficiency_level;
    } else {
      us = new UserSkill();
      us.user_id = user_id;
      us.skill_id = skill_id;
      us.proficiency_level = proficiency_level;
    }

    return this.userSkillRepository.save(us);
  }

  /**
   * Deletes a user skill record if it exists.
   */
  async removeUserSkill(user_id: number, skill_id: number): Promise<UserSkill | null> {
    const us = await this.userSkillRepository.findOne({
      where: { user_id: user_id, skill_id: skill_id },
    });
    if (us) {
      return this.userSkillRepository.remove(us);
    }
    return null;
  }
}
