import type {Attribute} from './protocol';
export type Profile={lag_id:string;first_name:string;middle_name:string|null;last_name:string;date_of_birth:string;phone_number:string;email:string;verification_status:boolean};
export type Session={profile:Profile;token:string;device_id:string;online_key:string;offline_key:string};
export type Request={id:string;reference:string;client:string;purpose:string;attributes:Attribute[];status:'PENDING'|'APPROVED'|'DENIED'|'COMPLETED'|'EXPIRED';expires_at:string;scope:'login'|'profile'};
export type Event={id:string;reference:string;client:string;purpose:string;status:'APPROVED'|'DENIED';attributes:Attribute[];at:string};
export const labels:Record<Attribute,string>={full_name:'Full name',date_of_birth:'Date of birth',phone_number:'Phone number',email:'Email address'};
export const fullName=(p:Profile)=>[p.first_name,p.middle_name,p.last_name].filter(Boolean).join(' ');
