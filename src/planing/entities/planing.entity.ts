import { patient } from "src/patient/entities/patient.entity";
import { PlanItem } from "src/plan_item/entities/plan_item.entity";
import { pt } from "src/pt/entities/pt.entity";
import { Column, CreateDateColumn, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryGeneratedColumn } from "typeorm";

@Entity()
export class planing {
    @PrimaryGeneratedColumn()
    id: number

    @Column()
    pt_id: number

    @Column()
    patient_id: number

    @Column()
    plan_name: string

    @Column()
    objective: string

    @CreateDateColumn()
    start_date: Date

    @Column({nullable: true})
    end_date: Date

    @Column({
        type: 'enum',
        enum: ['ACTIVE', 'COMPLETED']
    })
    status: string

    @ManyToOne(() => pt)
    @JoinColumn({name: 'pt_id'})
    pt: pt

    @ManyToOne(() => patient)
    @JoinColumn({name: 'patient_id'})
    patient: patient

    @OneToMany(() => PlanItem, (item) => item.planing)
    plan_items: PlanItem[]
}
