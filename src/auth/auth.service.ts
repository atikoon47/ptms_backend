import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { RegisterDto } from './dto/Register.dto';
import { Repository } from 'typeorm';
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
    @InjectRepository(pt)
    private readonly ptRepo: Repository<pt>,
    @InjectRepository(patient)
    private readonly patientRepo: Repository<patient>,
    @InjectRepository(staff)
    private readonly staffRepo: Repository<staff>,
    private readonly jwtService: JwtService,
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
    const newUser = await this.authRepository.save({
      username: registerDto.username,
      email: registerDto.email,
      password_hash: hash,
      user_role: registerDto.role,
    });
    switch (registerDto.role) {
      case 'PT':
        await this.ptRepo.save({
          user_id: newUser.id,
          full_name: registerDto.full_name,
          phone_number: registerDto.phone_number,
        });
        break;
      case 'Patient':
        await this.patientRepo.save({
          user_id: newUser.id,
          full_name: registerDto.full_name,
          phone_number: registerDto.phone_number,
        });
        break;
      case 'Admin':
      case 'Team PT':
        await this.staffRepo.save({
          user_id: newUser.id,
          full_name: registerDto.full_name,
          phone_number: registerDto.phone_number,
        });
        break;
    }
    return newUser;
  }

  async login(signinDto: SigninDto) {
    const user = await this.authRepository.findOne({
      where: { username: signinDto.username },
      relations: ['pt', 'patient'],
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
    return response;
  }
}
