import { body_part_type } from 'src/enum/body_part_type.enum';
import { patient } from 'src/patient/entities/patient.entity';
import { PlanItem } from 'src/plan_item/entities/plan_item.entity';
import { planing } from 'src/planing/entities/planing.entity';
import { pt } from 'src/pt/entities/pt.entity';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('patient_video')
export class PatientVideo {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  patient_id: number;

  @Column({ nullable: true })
  pt_id: number;

  @Column({ nullable: true })
  planing_id: number;

  @Column({ nullable: true })
  plan_item_id: number;

  @Column()
  video_url: string;

  @Column({
    type: 'enum',
    enum: body_part_type,
  })
  body_part: body_part_type;

  @Column({ nullable: true })
  pain_score: number;

  @Column({ nullable: true })
  ai_score: number;

  @Column({ type: 'jsonb', nullable: true })
  angle_landmark: JSON;

  @Column({ type: 'timestamp', nullable: true })
  analyzed_at: Date;

  @Column({ type: 'jsonb', nullable: true })
  criteria_scores: JSON; // { form_accuracy, smoothness, balance, consistency, compensatory_movement, alignment, qom_score }

  @Column({ type: 'numeric', precision: 5, scale: 2, nullable: true })
  qom_score: number; // Overall Quality of Movement Score (0-100)

  @Column({ type: 'jsonb', nullable: true })
  compensatory_movement: JSON; // { detected, type, severity, score, events }

  @Column({ type: 'jsonb', nullable: true })
  alignment: JSON; // { score, alignment, issues }

  @Column({ length: 20, nullable: true, default: 'isolated' })
  movement_type: string; // 'isolated' | 'combined'

  @Column({ nullable: true })
  pt_score: number;

  @Column({ nullable: true })
  pt_review: string;

  @Column({ type: 'timestamp', nullable: true })
  reviewed_at: Date;

  @CreateDateColumn({ nullable: true })
  upload_date: Date;

  @ManyToOne(() => patient)
  @JoinColumn({ name: 'patient_id' })
  patient: patient;

  @ManyToOne(() => pt)
  @JoinColumn({ name: 'pt_id' })
  pt: pt;

  @ManyToOne(() => planing)
  @JoinColumn({ name: 'planing_id' })
  planing: planing;

  @ManyToOne(() => PlanItem)
  @JoinColumn({ name: 'plan_item_id' })
  plan_item: PlanItem;
}
