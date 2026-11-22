import {scrypt,timingSafeEqual,randomBytes,createHash} from 'node:crypto';
const options={N:32768,r:8,p:3,maxmem:64*1024*1024};
const derive=(password,salt)=>new Promise((resolve,reject)=>scrypt(password.normalize('NFKC'),salt,32,options,(error,key)=>error?reject(error):resolve(key)));
export async function hashPassword(password){
 const salt=randomBytes(16).toString('hex');
 return 'scrypt-v1:'+salt+':'+(await derive(password,salt)).toString('hex');
}
export async function verifyPassword({password,hash}){
 const [version,salt,encoded]=String(hash).split(':');
 if(version!=='scrypt-v1'||!/^[a-f0-9]{32}$/.test(salt)||!/^[a-f0-9]{64}$/.test(encoded))return false;
 return timingSafeEqual(await derive(password,salt),Buffer.from(encoded,'hex'));
}
export const tokenHash=value=>createHash('sha256').update(value).digest('hex');
export const recoveryCode=()=>randomBytes(24).toString('hex').match(/.{8}/g).join('-').toUpperCase();
export const normalizeRecovery=value=>String(value).replace(/-/g,'').trim().toLowerCase();
