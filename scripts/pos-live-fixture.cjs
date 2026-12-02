// Only run in a freshly migrated, disposable loopback backend database.
const path=require('node:path');
const fs=require('node:fs');
const backend=path.resolve(process.cwd());
require(path.join(backend,'tests/setup/guard')).assertTestDatabase();
const db=require(path.join(backend,'models'));
const {seedRoles,seedMerchant,seedSubscribe,seedUserWithRole}=require(path.join(backend,'tests/helpers/database'));
async function main(){
  await seedRoles();
  const merchant=await seedMerchant(),subscribe=await seedSubscribe();
  const owner=await seedUserWithRole({rolename:'Owner',merchant,subscribe});
  const staff=await seedUserWithRole({rolename:'Store Staff',merchant});
  if(!process.env.GITHUB_ENV)throw new Error('CI fixture environment is required');
  fs.appendFileSync(process.env.GITHUB_ENV,'POS_QA_USERNAME='+owner.payload.userName+'\nPOS_QA_PASSWORD='+owner.payload.password+'\nPOS_QA_STAFF_ID='+staff.result.id+'\nPOS_QA_BRANCH='+merchant.merchant_name+'\n');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;}).finally(()=>db.sequelize.close());
