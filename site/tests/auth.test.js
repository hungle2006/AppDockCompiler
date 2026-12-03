import test from 'node:test';
import assert from 'node:assert/strict';
import {cookies,session,requireAdmin,sameOrigin,uuid} from '../lib/core.js';
import google from '../api/google.js';
test('missing or malformed owner cookies cannot authenticate',async()=>{for(const cookie of ['', 'appdock_owner=admin','appdock_owner='+('g'.repeat(64))]){const req={headers:{cookie}};assert.deepEqual(await session(req),{admin:false});await assert.rejects(requireAdmin(req),e=>e.status===403)}});
test('cross-origin and missing-origin mutations are rejected',()=>{for(const origin of [undefined,'https://evil.example','http://anh-app-hub.vercel.app'])assert.throws(()=>sameOrigin({headers:{host:'anh-app-hub.vercel.app',origin}}));assert.doesNotThrow(()=>sameOrigin({headers:{host:'anh-app-hub.vercel.app',origin:'https://anh-app-hub.vercel.app'}}))});
test('invalid IDs cannot reach SQL lookups',()=>{for(const id of ['',"' OR 1=1",'123','../secret'])assert.throws(()=>uuid(id));assert.equal(uuid('d3ae309b-7fd8-4d87-8c92-42d14488412a'),'d3ae309b-7fd8-4d87-8c92-42d14488412a')});
test('OAuth callback without matching state never exchanges authorization code',async()=>{let redirect;const res={setHeader(){},redirect(v){redirect=v}};await google({headers:{},query:{code:'untrusted',state:'unknown'}},res);assert.equal(redirect,'/?auth=invalid')});
test('cookie parser retains separate cookies',()=>assert.deepEqual(cookies({headers:{cookie:'a=one; b=two'}}),{a:'one',b:'two'}));
