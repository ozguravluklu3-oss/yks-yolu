import {DatabaseSync} from 'node:sqlite';
import {betterAuth} from 'better-auth';
import {getMigrations} from 'better-auth/db/migration';
import {mkdir,writeFile} from 'node:fs/promises';
const auth=betterAuth({database:new DatabaseSync(':memory:'),secret:'schema-generation-only-not-a-production-secret',emailAndPassword:{enabled:true},rateLimit:{enabled:false},user:{deleteUser:{enabled:true}}});
const migrations=await getMigrations(auth.options);
await mkdir(new URL('../migrations/',import.meta.url),{recursive:true});
await writeFile(new URL('../migrations/0001_auth.sql',import.meta.url),await migrations.compileMigrations());
console.log('Kimlik doğrulama şeması kurulu Better Auth sürümünden üretildi.');
