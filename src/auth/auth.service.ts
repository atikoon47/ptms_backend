import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { RegisterDto } from './dto/Register.dto';
import { DataSource, Repository } from 'typeorm';
import { user } from 'src/users/entities/user.entity';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { SigninDto } from 'src/auth/dto/signin.dto';
import { JwtService } from '@nestjs/jwt';
import { pt } from 'src/pt/entities/pt.entity';
import { patient } from 'src/patient/entities/patient.entity';
import { staff } from 'src/staff/entities/staff.entity';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(user)
    private readonly authRepository: Repository<user>,
    private readonly jwtService: JwtService,
    private readonly dataSource: DataSource,
  ) {}

  async register(registerDto: RegisterDto) {
    const existEmail = await this.authRepository.findOne({
      where: { email: registerDto.email },
    });
    const existUser = await this.authRepository.findOne({
      where: { username: registerDto.username },
    });
    if (existUser || existEmail) {
      throw new ConflictException('User or Email already exists');
    }
    const hash = await bcrypt.hash(registerDto.password, 10);
    try {
      const newUser = await this.dataSource.transaction(async (manager) => {
        const saved = await manager.save(user, {
          username: registerDto.username,
          email: registerDto.email,
          password_hash: hash,
          user_role: registerDto.role,
        });
        switch (registerDto.role) {
          case 'PT':
            await manager.save(pt, {
              user_id: saved.id,
              full_name: registerDto.full_name,
              phone_number: registerDto.phone_number,
            });
            break;
          case 'Patient':
            await manager.save(patient, {
              user_id: saved.id,
              full_name: registerDto.full_name,
              phone_number: registerDto.phone_number,
            });
            break;
          case 'Admin':
          case 'Team PT':
            await manager.save(staff, {
              user_id: saved.id,
              full_name: registerDto.full_name,
              phone_number: registerDto.phone_number,
            });
            break;
        }
        return saved;
      });
      const { password_hash, ...result } = newUser;
      return result;
    } catch (error) {
      if (error?.code === '23505') {
        throw new ConflictException('User or Email already exists');
      }
      throw error;
    }
  }

  async login(signinDto: SigninDto) {
    const user = await this.authRepository.findOne({
      where: { username: signinDto.username },
      relations: ['pt', 'patient', 'staff'],
    });
    const isMatch = await bcrypt.compare(
      signinDto.password,
      user?.password_hash ?? '',
    );
    if (!user || !isMatch) {
      throw new UnauthorizedException('user or password is incorrect');
    }
    const payload = {
      sub: user.id,
      username: user.username,
      role: user.user_role,
    };
    const response: Record<string, unknown> = {
      access_token: await this.jwtService.signAsync(payload),
      token_type: 'Bearer',
      role: user.user_role,
      user_id: user.id,
    };
    if (user.patient?.id) response.patient_id = user.patient.id;
    if (user.pt?.id) response.pt_id = user.pt.id;
    if (user.staff?.id) response.staff_id = user.staff.id;
    return response;
  }
}
