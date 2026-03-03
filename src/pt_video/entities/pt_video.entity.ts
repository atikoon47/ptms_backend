import { body_part_type } from "src/enum/body_part_type.enum";
import { PlanItem } from "src/plan_item/entities/plan_item.entity";
import { pt } from "src/pt/entities/pt.entity";
import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from "typeorm";

@Entity()
export class PtVideo {
    @PrimaryGeneratedColumn()
    id: number

    @Column()
    pt_id: number

    @Column()
    title: string

    @Column()
    video_url: string

    @Column({
        type: 'enum',
        enum: body_part_type
    })
    body_part: body_part_type

    @Column({type: 'jsonb',
        nullable: true
    })
    target_angle: JSON
 
    @CreateDateColumn()
    upload_date: Date

    @ManyToOne(() => pt)           
    @JoinColumn({name: 'pt_id'})
    pt: pt

    @OneToMany(()=>PlanItem,(plan_item)=>plan_item.pt_video)
    plan_items: PlanItem[]
}
