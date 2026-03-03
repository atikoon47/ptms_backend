import { user } from "src/users/entities/user.entity";
import { Column, Entity, JoinColumn, OneToOne, PrimaryGeneratedColumn } from "typeorm";

@Entity()
export class staff {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ unique: true })
    user_id: number;

    @Column({ name: 'full_name', length: 100 })
    full_name: string;

    @Column({ length: 20, nullable: true })
    phone_number: string;

    @OneToOne(() => user, (user) => user.staff)
    @JoinColumn({ name: 'user_id' })
    user: user;
}
