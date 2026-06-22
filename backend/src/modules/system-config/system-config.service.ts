import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SystemConfiguration } from '@modules/system-config/entities/system-configuration.entity';
import { UpdateSystemConfigDto } from './dto/update-system-config.dto';
import { SchedulerService } from '../scheduler/scheduler.service';

@Injectable()
export class SystemConfigService {
  constructor(
    @InjectRepository(SystemConfiguration)
    private readonly configRepository: Repository<SystemConfiguration>,
    @Inject(forwardRef(() => SchedulerService))
    private readonly schedulerService: SchedulerService,
  ) { }

  /**
   * Standard configuration defaults applied when values are not explicitly defined in the database.
   */
  private readonly defaults = {
    llm_provider: 'gemini',
    gemini_api_key: process.env.GEMINI_API_KEY || '',
    self_hosted_llm_url: process.env.SELF_HOSTED_LLM_URL || '',
    self_hosted_llm_key: process.env.SELF_HOSTED_LLM_KEY || '',
    self_hosted_llm_model: process.env.SELF_HOSTED_LLM_MODEL || 'gemma3:12b-it-q8_0',
    self_hosted_llm_header: process.env.SELF_HOSTED_LLM_HEADER || 'apikey',
    scheduler_interval: '0 0 * * *',
    max_weekly_hours: 40,
  };

  /**
   * Retrieves all configuration entries and aggregates them into a unified configuration object.
   */
  async getConfig(): Promise<any> {
    const dbConfigs = await this.configRepository.find();

    const configMap = new Map<string, string>();
    for (const candidate of dbConfigs) {
      configMap.set(candidate.key, candidate.value);
    }

    return {
      llm_provider: configMap.get('llm_provider') || this.defaults.llm_provider,

      gemini_api_key: configMap.get('gemini_api_key') || this.defaults.gemini_api_key,

      self_hosted_llm_url: configMap.get('self_hosted_llm_url') || this.defaults.self_hosted_llm_url,

      self_hosted_llm_key: configMap.get('self_hosted_llm_key') || this.defaults.self_hosted_llm_key,

      self_hosted_llm_model: configMap.get('self_hosted_llm_model') || this.defaults.self_hosted_llm_model,

      self_hosted_llm_header: configMap.get('self_hosted_llm_header') || this.defaults.self_hosted_llm_header,

      scheduler_interval: configMap.get('scheduler_interval') || this.defaults.scheduler_interval,

      max_weekly_hours: configMap.has('max_weekly_hours')
        ? parseInt(configMap.get('max_weekly_hours')!, 10)
        : this.defaults.max_weekly_hours,
    };
  }

  /**
   * Updates specified configurations in the database.
   */
  async updateConfig(dto: UpdateSystemConfigDto): Promise<any> {
    for (const [key, value] of Object.entries(dto)) {
      if (value !== undefined && value !== null) {
        let config = await this.configRepository.findOne({ where: { key } });
        if (!config) {
          config = new SystemConfiguration();
          config.key = key;
        }
        config.value = String(value);
        await this.configRepository.save(config);
      }
    }

    if (dto.scheduler_interval) {
      await this.schedulerService.setupScheduler();
    }

    return this.getConfig();
  }
}
