import * as dotenv from 'dotenv';
import * as fs from 'fs';

dotenv.config();

const envContent = `
// THIS FILE IS AUTO-GENERATED. DO NOT EDIT MANUALLY.
export const environment = {
  production: false,
  apiUrl: '${process.env['API_URL']}',
  auth0: {
    domain: '${process.env['AUTH0_DOMAIN']}',
    clientId: '${process.env['AUTH0_CLIENT_ID']}',
    audience: '${process.env['AUTH0_AUDIENCE']}'
  }
};
`.trim();

fs.writeFileSync('./src/environments/environment.ts', envContent, 'utf8');
console.log('environment.ts generated from .env');