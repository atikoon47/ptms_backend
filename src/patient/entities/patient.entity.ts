import {
  Column,
  Entity,
  JoinColumn,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { gender_type } from '../enums/gender_type.enum';
import { user } from 'src/users/entities/user.entity';
import { planing } from 'src/planing/entities/planing.entity';

@Entity('patient')
export class patient {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  user_id: number;

  @Column({ name: 'full_name', length: 100 })
  full_name: string;

  @Column({ type: 'date', nullable: true })
  birth_date: Date;

  @Column({
    type: 'enum',
    enum: gender_type,
    nullable: true,
  })
  gender: gender_type;

  @Column({ length: 255, nullable: true })
  id_card_image_url: string;

  @Column({ length: 20, nullable: true })
  phone_number: string;

  @Column({ length: 100, nullable: true })
  caregiver_name: string;

  @Column({ length: 20, nullable: true })
  caregiver_contact: string;

  @Column({ type: 'varchar', length: 50, nullable: true, unique: true })
  line_user_id: string | null;

  @OneToOne(() => user, (user) => user.patient)
  @JoinColumn({ name: 'user_id' })
  user: user;

  @OneToMany(() => planing, (plan) => plan.patient)
  planings: planing[];
}
