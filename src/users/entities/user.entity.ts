import { Column, CreateDateColumn, Entity, OneToOne, PrimaryGeneratedColumn } from "typeorm";
import { RoleEnum } from "../enums/role.enum";
import { pt } from "src/pt/entities/pt.entity";
import { patient } from "src/patient/entities/patient.entity";
import { staff } from "src/staff/entities/staff.entity";

@Entity('users')
export class user {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ unique: true })
    username: string;

    @Column({ unique: true })
    email: string;

    @Column({ name: 'password_hash' })
    password_hash: string;

    @Column({
        type: 'enum',
        enum: RoleEnum,
    })
    user_role: RoleEnum;

    @CreateDateColumn({ name: 'created_at' })
    created_at: Date;

    @OneToOne(() => pt, (pt) => pt.user)
    pt: pt;

    @OneToOne(() => patient,(patient) => patient.user)
    patient:patient

    @OneToOne(() => staff,(staff) => staff.user)
    staff:staff
}
