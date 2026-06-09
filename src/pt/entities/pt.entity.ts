import { planing } from 'src/planing/entities/planing.entity';
import { PtVideo } from 'src/pt_video/entities/pt_video.entity';
import { user } from 'src/users/entities/user.entity';
import {
  Column,
  Entity,
  JoinColumn,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('pt')
export class pt {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  user_id: number;

  @Column({ name: 'full_name', length: 100 })
  full_name: string;

  @Column({ length: 20, nullable: true })
  phone_number: string;

  @Column({ type: 'varchar', length: 50, nullable: true, unique: true })
  line_user_id: string | null;

  @OneToOne(() => user, (user) => user.pt)
  @JoinColumn({ name: 'user_id' })
  user: user;

  @OneToMany(() => PtVideo, (pt_video) => pt_video.pt)
  pt_videos: PtVideo[];

  @OneToMany(() => planing, (plan) => plan.pt)
  planings: planing[];
}
