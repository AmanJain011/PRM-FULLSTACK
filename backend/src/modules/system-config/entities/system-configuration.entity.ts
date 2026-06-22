import { Entity, PrimaryColumn, Column } from 'typeorm';

@Entity('system_configurations')
export class SystemConfiguration {
  @PrimaryColumn()
  key: string;

  @Column()
  value: string;
}
