import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validatePost,localDateTime,formatNumber,initialAccounts,initialPosts} from './store.js';
test('requires caption and platform',()=>{assert.match(validatePost({platforms:['x']},'Draft'),/caption/);assert.match(validatePost({caption:'hello'},'Draft'),/account/)});
test('scheduling requires future date',()=>{let p={caption:'hi',platforms:['instagram'],scheduledAt:'2026-12-01T00:00:00Z'};assert.match(validatePost(p,'Scheduled',new Date('2026-12-02')),/future/);assert.equal(validatePost(p,'Scheduled',new Date('2026-11-01')),'')});
test('demo account IDs are valid and distinct',()=>{assert.equal(new Set(initialAccounts.map(a=>a.id)).size,5);assert.ok(initialPosts.every(p=>p.platforms.every(id=>initialAccounts.some(a=>a.id===id))))});
test('date and number helpers',()=>{assert.equal(localDateTime(null),'');assert.equal(formatNumber(0),'0');assert.match(formatNumber(12000),/12K/)});
