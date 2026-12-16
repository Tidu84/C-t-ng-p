import assert from 'node:assert/strict';
import { test } from 'node:test';
import {generateKeyPairSync,verify} from 'node:crypto';
import {subscriptionDetails,subscriptionExpiry,signEntitlement,tierFromBasePlanId} from './playSubscription';
const now=1700000000000,expiry=now+86400000*40;
const purchase=(state:string,product='ai_premium',end=expiry,basePlanId?:string)=>({subscriptionState:state,lineItems:[{productId:product,expiryTime:new Date(end).toISOString(),...(basePlanId?{offerDetails:{basePlanId}}:{})}]});
test('only currently paid or grace-period subscriptions grant access',()=>{
  for(const state of ['ACTIVE','IN_GRACE_PERIOD','CANCELED'])assert.equal(subscriptionExpiry(purchase('SUBSCRIPTION_STATE_'+state),'ai_premium',now),expiry);
  for(const state of ['PENDING','ON_HOLD','PAUSED','EXPIRED','PENDING_PURCHASE_CANCELED'])assert.equal(subscriptionExpiry(purchase('SUBSCRIPTION_STATE_'+state),'ai_premium',now),null);
  assert.equal(subscriptionExpiry(purchase('SUBSCRIPTION_STATE_ACTIVE','other'),'ai_premium',now),null);
  assert.equal(subscriptionExpiry(purchase('SUBSCRIPTION_STATE_ACTIVE','ai_premium',now),'ai_premium',now),null);
});
test('entitlement is signed, bound to package/product and bounded to 24 hours or paid expiry',()=>{
  const {privateKey,publicKey}=generateKeyPairSync('rsa',{modulusLength:2048});
  const pem=privateKey.export({type:'pkcs8',format:'pem'}).toString();
  const jwt=signEntitlement(pem,'com.cotuongup.game','ai_premium','private-purchase-token',expiry,now);
  const [header,body,signature]=jwt.split('.');const claims=JSON.parse(Buffer.from(body,'base64url').toString());
  assert.equal(claims.aud,'com.cotuongup.game');assert.equal(claims.productId,'ai_premium');assert.equal(claims.exp-claims.iat,86400);
  assert.ok(verify('RSA-SHA256',Buffer.from(`${header}.${body}`),publicKey,Buffer.from(signature,'base64url')));
  assert.ok(!jwt.includes('private-purchase-token'));
  const short=signEntitlement(pem,'com.cotuongup.game','ai_premium','token',now+60000,now);
  assert.equal(JSON.parse(Buffer.from(short.split('.')[1],'base64url').toString()).exp,Math.floor((now+60000)/1000));
  assert.ok(!verify('RSA-SHA256',Buffer.from(`${header}.${body}x`),publicKey,Buffer.from(signature,'base64url')));
});
test('resolves standard vs king subscription tiers from basePlanId and signs tier claim',()=>{
  assert.equal(tierFromBasePlanId('tieu-chuan-thang'),'standard');
  assert.equal(tierFromBasePlanId('tieu-chuan-nam'),'standard');
  assert.equal(tierFromBasePlanId('ky-vuong-thang'),'king');
  assert.equal(tierFromBasePlanId('ky-vuong-nam'),'king');
  assert.deepEqual(subscriptionDetails(purchase('SUBSCRIPTION_STATE_ACTIVE','ai_premium',expiry,'tieu-chuan-thang'),'ai_premium',now),{expiry,tier:'standard'});
  assert.deepEqual(subscriptionDetails(purchase('SUBSCRIPTION_STATE_ACTIVE','ai_premium',expiry,'ky-vuong-nam'),'ai_premium',now),{expiry,tier:'king'});
  const {privateKey}=generateKeyPairSync('rsa',{modulusLength:2048});
  const pem=privateKey.export({type:'pkcs8',format:'pem'}).toString();
  const stdJwt=signEntitlement(pem,'com.cotuongup.game','ai_premium','tok',expiry,now,'standard');
  assert.equal(JSON.parse(Buffer.from(stdJwt.split('.')[1],'base64url').toString()).tier,'standard');
  const kingJwt=signEntitlement(pem,'com.cotuongup.game','ai_premium','tok',expiry,now,'king');
  assert.equal(JSON.parse(Buffer.from(kingJwt.split('.')[1],'base64url').toString()).tier,'king');
});
