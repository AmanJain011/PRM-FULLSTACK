import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserService } from './user.service';
import { UserController } from './user.controller';
import { UserRepository } from './repositories/user.repository';
import { SecurityRepository } from './repositories/security.repository';
import { RoleRepository } from './repositories/role.repository';
import { SkillRepository } from './repositories/skill.repository';
import { DepartmentRepository } from './repositories/department.repository';
import { User } from '@modules/user/entities/user.entity';
import { UserSecurity } from '@modules/user/entities/user-security.entity';
import { PasswordHistory } from '@modules/user/entities/password-history.entity';
import { Role } from '@modules/user/entities/role.entity';
import { UserRole } from '@modules/user/entities/user-role.entity';
import { Department } from '@modules/user/entities/department.entity';
import { UserDepartment } from '@modules/user/entities/user-department.entity';
import { SkillCategory } from '@modules/user/entities/skill-category.entity';
import { Skill } from '@modules/user/entities/skill.entity';
import { UserSkill } from '@modules/user/entities/user-skill.entity';
import { Allocation } from '@modules/allocation/entities/allocation.entity';

/**
 * NestJS Module managing User accounts, profiles, skills, departments,
 * and reporting structures.
 */
@Module({
  imports: [
    TypeOrmModule.forFeature([
      User,
      UserSecurity,
      PasswordHistory,
      Role,
      UserRole,
      Department,
      UserDepartment,
      SkillCategory,
      Skill,
      UserSkill,
      Allocation,
    ]),
  ],
  controllers: [UserController],
  providers: [
    UserService,
    UserRepository,
    SecurityRepository,
    RoleRepository,
    SkillRepository,
    DepartmentRepository,
  ],
  exports: [UserService, UserRepository],
})
export class UserModule {}
