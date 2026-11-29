import path from 'node:path';
import {env} from '../config/env';
import {getPool,queryOne,closePool} from './database';
import {runMigrations} from './migrate';

async function initialize() {
  if(env.NODE_ENV !== 'development')throw new Error('Development initialization is not a production deployment command.');
  await runMigrations();
  const connection=await getPool().getConnection();
  const lockName=`salesdesk_init_${env.DB_NAME}`.slice(0,64);
  try {
    const lock=await queryOne<any>(connection,'SELECT GET_LOCK(?, 60) AS acquired',[lockName]);
    if(!Number(lock?.acquired))throw new Error('Another initializer is still running.');
    const users=await queryOne<any>(connection,'SELECT COUNT(*) AS count FROM users');
    if(Number(users?.count)===0) {
      const seedPath=path.resolve(__dirname,'../../dist-seed/prisma/seed.js');
      const {seedDatabase}=require(seedPath);
      await seedDatabase({syntheticLeadsCount:10000,onlyIfEmpty:true});
    }
  } finally {await connection.query('DO RELEASE_LOCK(?)',[lockName]);connection.release();await closePool();}
}
if(require.main === module) initialize().catch(error=>{console.error(error);process.exit(1);});
