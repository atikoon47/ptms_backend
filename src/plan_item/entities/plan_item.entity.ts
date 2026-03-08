import { body_part_type } from "src/enum/body_part_type.enum";
import { PatientVideo } from "src/patient_video/entities/patient_video.entity";
import { planing } from "src/planing/entities/planing.entity";
import { PtVideo } from "src/pt_video/entities/pt_video.entity";
import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity()
export class PlanItem {
    @PrimaryGeneratedColumn()
        id: number
    
        @Column()
        planing_id: number
    
        @Column()
        pt_video_id: number
    
        @Column({
            type: 'enum',
            enum: body_part_type
        })
        body_part: body_part_type
    
        @Column({default: 10})
        reps: number
    
        @Column({default: 3})
        sets: number
    
        @Column({ nullable: true })
        schedule: string

    @ManyToOne(() => planing)
    @JoinColumn({name: 'planing_id'})
    planing: planing


    @ManyToOne(() => PtVideo)
    @JoinColumn({name: 'pt_video_id'})
    pt_video: PtVideo

    }
